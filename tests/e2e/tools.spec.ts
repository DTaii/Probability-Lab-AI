import { test, expect } from "@playwright/test";
test("Sáu mô hình, bài giảng, mẫu và giao diện mobile", async ({ page }) => {
  await page.request.post("/api/lab", { data: { op: "login", email:"ngocbich", password:process.env.LAB_TEST_PASSWORD } });
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [lab, action] of Object.entries({
    dice: "Gieo xúc xắc",
    coin: "Tung đồng xu",
    spinner: "Quay vòng",
    balls: "Lấy bóng",
    rps: "Chơi một lượt",
    doors: "Xáo và mở cửa",
  })) {
    await page.goto("/teacher/lab/" + lab);
    await page.getByLabel("Số lượt").selectOption("20");
    await page.getByRole("button", { name: action, exact: true }).click();
    await expect(page.getByText("20 lượt thử")).toBeVisible();
    await expect(page.getByRole("table", {name:"Bảng dữ liệu quan sát"}).getByRole("row", {name:/Tổng/})).toContainText("20");
    await page.getByRole("button", { name: "Biểu đồ", exact: true }).click();
    await expect(page.getByRole("meter").first()).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.goto("/teacher/lesson");
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("heading", { name: "Những kết quả nào có thể xuất hiện?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Trình chiếu" }).click();
  expect(await page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await page.evaluate(() => document.exitFullscreen());
  await page.goto("/teacher/lab/parity");
  await page.getByRole("button", { name: "Mô phỏng 100 trận" }).click();
  await expect(page.getByText(/Xác suất thắng thực nghiệm/)).toBeVisible();
  await page.goto("/teacher/settings");
  await expect(page.getByText(/Chưa cấu hình/)).toBeVisible();
  await page.goto("/teacher/games/create");
  await page.getByLabel("Thêm câu", { exact: true }).first().click();
  await page.getByRole("button", { name: "Tiếp theo" }).click();
  await page.getByLabel("Tên trò chơi").fill("Mẫu kiểm thử");
  await page.getByRole("button", { name: "Tiếp theo" }).click();
  await page.getByRole("button", { name: "Lưu mẫu" }).click();
  await expect(page.getByText("Đã lưu vào thư viện mẫu.")).toBeVisible();
  const items = await (
    await page.request.post("/api/lab", { data: { op: "templates" } })
  ).json();
  const saved = items.find(
    (x: { game: { settings: { title: string } } }) =>
      x.game.settings.title === "Mẫu kiểm thử",
  );
  expect(saved.game.questions.length).toBe(1);
  await page.request.post("/api/lab", { data: { op: "forget", id: saved.id } });
});

test("Bảng và biểu đồ trong bài giảng dùng cùng số liệu", async ({page}) => {
  await page.goto("/teacher/lesson");
  const table = page.getByRole("table", {name:"Bảng dữ liệu quan sát"});
  await expect(table.locator("tfoot")).toContainText("—");
  await page.getByRole("button",{name:"Gieo xúc xắc",exact:true}).click();
  await expect(table.locator("tfoot td").first()).toHaveText("1");
  const counts = await table.locator("tbody tr td:first-of-type").allTextContents();
  expect(counts.map(Number).reduce((sum,n)=>sum+n,0)).toBe(1);
  await page.getByRole("button",{name:"Biểu đồ",exact:true}).click();
  await expect(page.getByRole("meter")).toHaveCount(6);
  expect(await page.locator('[role="meter"][aria-valuenow="100"]').count()).toBe(1);
  await page.getByRole("button",{name:"Đặt lại"}).click();
  await expect(page.locator('[role="meter"][aria-valuenow="0"]')).toHaveCount(6);
});