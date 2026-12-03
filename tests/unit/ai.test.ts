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

it("dựng đủ sáu câu Thám tử xác suất từ cấu hình rút gọn", async () => {
  const questions = [
    {lab:"dice",mode:"select",event:{op:"nguyên tố"}},
    {lab:"dice",mode:"event",event:{op:">",target:4}},
    {lab:"balls",mode:"count",trials:10,config:{sectors:[{label:"Đỏ",weight:3},{label:"Xanh",weight:2}]},event:{op:"=",target:"Đỏ"}},
    {lab:"spinner",mode:"table",trials:20,config:{sectors:[{label:"A",weight:1},{label:"B",weight:2},{label:"C",weight:1}]}},
    {lab:"coin",mode:"probability",trials:20,event:{op:"=",target:"Ngửa"}},
    {lab:"dice",mode:"probability",trials:15,config:{pair:true},event:{op:">",target:7}}
  ];
  const content = JSON.stringify({title:"Thám tử xác suất",questions});
  const f = vi.fn(async()=>Response.json({choices:[{message:{content}}]}));
  const result = await generate("game","Thám tử xác suất","six",f);
  expect(f).toHaveBeenCalledTimes(1);
  expect(result).toMatchObject({questions:[
    {op:"nguyên tố",mode:"select"},{op:">",target:"4",n:1},
    {n:10,config:{sectors:[{weight:3},{weight:2}]}},
    {n:20,config:{sectors:[{weight:1},{weight:2},{weight:1}]}},
    {n:20,target:"Ngửa"},{n:15,op:">",target:"7",config:{pair:true}}
  ]});
});