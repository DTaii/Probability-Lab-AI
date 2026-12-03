import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { generate } from "../../src/lib/server/ai";
vi.mock("../../src/lib/server/store", () => ({ quota: vi.fn(async () => 1) }));
beforeEach(() => vi.stubEnv("AI_API_KEY", "mock-test"));
afterEach(() => vi.unstubAllEnvs());
it("chưa cấu hình không gọi mạng", async () => {
  vi.stubEnv("AI_API_KEY", "");
  const f = vi.fn();
  await expect(generate("game", "", "test", f)).rejects.toThrow("chưa");
  expect(f).not.toHaveBeenCalled();
});
for (const status of [401, 403, 404, 429, 500, 503])
  it("HTTP " + status, async () => {
    await expect(
      generate("game", "", "test", async () => new Response("", { status })),
    ).rejects.toThrow(String(status));
  });
it("timeout", async () => {
  await expect(
    generate("check", "", "test", async () => {
      throw Error("timeout");
    }),
  ).rejects.toThrow("thời gian");
});
for (const content of [
  "{",
  "{}",
  JSON.stringify({
    title: "Sai",
    questions: [{ lab: "dice", mode: "event", trials: -4, variant: 0 }],
  }),
  JSON.stringify({
    title: "Sai",
    questions: [{ lab: "calculus", mode: "event", trials: 1, variant: 0 }],
  }),
])
  it("từ chối hoặc sửa một lần " + content.slice(0, 12), async () => {
    const f = vi.fn(async () =>
      Response.json({ choices: [{ message: { content } }] }),
    );
    await expect(generate("game", content, "test", f)).rejects.toThrow();
    expect(f).toHaveBeenCalledTimes(2);
  });
it("dùng cấu hình hợp lệ để dựng câu hỏi", async () => {
  const content = JSON.stringify({
    title: "Khám phá",
    questions: [{ lab: "coin", mode: "probability", trials: 20, variant: 0 }],
  });
  const g = await generate("game", "xu", "test", async () =>
    Response.json({ choices: [{ message: { content } }] }),
  );
  expect(g).toMatchObject({ questions: [{ mode: "probability", n: 20 }] });
});
