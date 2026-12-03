import jsQR from "jsqr";
import { PNG } from "pngjs";
import { test, expect } from "@playwright/test";
import { bank } from "../../src/lib/questions";
test("Giáo viên, hai học sinh, QR và đồng bộ thật trong Demo Local", async ({
  browser,
  page,
  baseURL,
}) => {
  const teacher = page;
  await teacher.goto("/login");
  await teacher.getByLabel("Tên đăng nhập").fill("ngocbich"); await teacher.getByLabel("Mật khẩu").fill(process.env.LAB_TEST_PASSWORD!); await teacher.getByRole("button", {name:"Đăng nhập",exact:true}).click();
  await expect(teacher.getByText("Công cụ thí nghiệm")).toBeVisible();
  for (const [w, h] of [
    [1440, 900],
    [1024, 768],
    [768, 1024],
    [390, 844],
  ]) {
    await teacher.setViewportSize({ width: w, height: h });
    expect(
      await teacher.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await teacher.screenshot({ path: "docs/screens/dashboard-" + w + ".png" });
  }
  await teacher.setViewportSize({ width: 1366, height: 900 });
  await teacher.goto("/teacher/lab/dice");
  await teacher.getByRole("button", { name: "Gieo xúc xắc" }).click();
  await expect(teacher.getByText("1 lượt thử")).toBeVisible();
  await teacher.screenshot({ path: "docs/screens/lab.png" });
  await teacher.goto("/teacher/games/create");
  await teacher.getByLabel("Thêm câu", { exact: true }).first().click();
  await teacher.getByRole("button", { name: "Tiếp theo" }).click();
  await teacher.getByRole("button", { name: "Tiếp theo" }).click();
  await teacher.getByRole("button", { name: "Tạo phòng và mã QR" }).click();
  await expect(teacher.getByText("Mã phòng", { exact: true })).toBeVisible();
  const host = teacher.url(),
    id = host.split("/").pop()!;
  const href = await teacher
    .getByRole("link", { name: "Mở giao diện học sinh" })
    .getAttribute("href");
  expect(href).toContain("/join/");
  await expect(teacher.locator(".qr svg")).toBeVisible();
  const png = PNG.sync.read(await teacher.locator(".qr svg").screenshot());
  const qr = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
  expect(new URL(qr!.data).pathname).toBe(href); expect((await teacher.request.get(qr!.data)).ok()).toBe(true);
  const contexts = await Promise.all([
    browser.newContext({ baseURL, viewport: { width: 390, height: 844 } }),
    browser.newContext({ baseURL }),
  ]);
  const students = await Promise.all(contexts.map((c) => c.newPage()));
  await Promise.all(
    students.map(async (s, i) => {
      await s.goto(href!);
      await s.getByLabel("Biệt danh").fill("Bạn " + i);
      await s.getByRole("button", { name: "Tham gia" }).click();
      await expect(s.getByText(/Chờ giáo viên bắt đầu/)).toBeVisible();
      expect(
        await (await s.request.post("/api/lab", { data: { op: "list" } })).json(),
      ).toEqual([]);
      expect((await s.request.post("/api/lab", {data:{op:"control",id,action:"start"}})).ok()).toBe(false);
    }),
  );
  await teacher.getByRole("button", { name: "Bắt đầu", exact: true }).click();
  await Promise.all(
    students.map(async (s) => {
      await s.reload();
      for (const n of [2, 4, 6])
        await s.getByRole("button", { name: n + " chấm" }).click();
      await s.getByRole("button", { name: "Nộp bài" }).click();
      await expect(s.getByText("Đã nộp bài")).toBeVisible();
      await s.request.post("/api/lab", {
        data: {
          op: "interact",
          action: "answer",
          id,
          index: 0,
          answer: ["2", "4", "6"],
        },
      });
    }),
  );
  await contexts[0].setOffline(true);
  await page.waitForTimeout(2200);
  await contexts[0].setOffline(false);
  await teacher.getByRole("button", { name: "Kết thúc", exact: true }).click();
  await expect(
    students[0].getByText("100 điểm", { exact: true }).first(),
  ).toBeVisible();
  await expect(students[0].getByText(/Hạng 1/)).toBeVisible();
  await students[0].screenshot({ path: "docs/screens/student-result.png" });
  await teacher.screenshot({ path: "docs/screens/results.png" });
  for (const c of contexts) await c.close();
  expect(await students[0].isClosed()).toBe(true);
  const denied = await teacher.request.post("/api/lab", {
    data: { op: "join", link: href!.split("/").pop(), name: "Đến muộn" },
  });
  expect(denied.ok()).toBe(false);
  await teacher.request.post("/api/lab", { data: { op: "delete", id } });
});
test("40 học sinh HTTP cùng nộp dữ liệu thực nghiệm", async ({
  page,
  playwright,
  baseURL,
}) => {
  const call = (op: string, data: object = {}) =>
    page.request.post("/api/lab", { data: { op, ...data } });

  const q = bank().find(
    (q) => q.config.lab === "coin" && q.mode === "probability",
  )!;
  const created = await (
    await call("create", {
      game: {
        questions: [q],
        settings: {
          title: "Kiểm tải",
          seconds: 120,
          pace: "teacher",
          speed: false,
          reveal: false,
          leaderboard: false,
        },
      },
    })
  ).json();
  const host = await (await call("room", { id: created.id })).json();
  const clients = await Promise.all(
    Array.from({ length: 40 }, () =>
      playwright.request.newContext({ baseURL }),
    ),
  );
  try {
    await Promise.all(
      clients.map(async (c, i) =>
        expect(
          (
            await c.post("/api/lab", {
              data: { op: "join", link: host.invite, name: "Nhóm " + i },
            })
          ).ok(),
        ).toBe(true),
      ),
    );
    await call("control", { id: host.id, action: "start" });
    await Promise.all(
      clients.map(async (c) => {
        const act = (action: string, answer: string[] = []) =>
          c.post("/api/lab", {
            data: { op: "interact", id: host.id, index: 0, action, answer },
          });
        const state = await (await act("trial")).json();
        expect(state.log.length).toBe(q.n);
        const ans =
          state.log.filter((v: string) => v === q.target).length + "/" + q.n;
        const responses = await Promise.all([
          act("answer", [ans]),
          act("answer", [ans]),
        ]);
        expect(responses.every((r) => r.ok())).toBe(true);
      }),
    );
    const r = await (await call("room", { id: host.id })).json();
    expect(r.submitted).toBe(40);
    expect(r.board.every((x: { points: number }) => x.points === 100)).toBe(
      true,
    );
    await call("control", {id:host.id, action:"finish"});
    await page.goto("/teacher/rooms/" + host.id);
    await page.getByRole("button",{name:"Phân tích bằng AI"}).click();
    await expect(page.locator("p[role=alert]")).toContainText("AI chưa được cấu hình");
    const denied = await clients[0].post("/api/lab",{data:{op:"room_analysis",id:host.id}});
    expect((await denied.json()).error).toContain("trình duyệt đã tạo phòng");
  } finally {
    await call("delete", { id: host.id });
    await Promise.all(clients.map((c) => c.dispose()));
  }
});
