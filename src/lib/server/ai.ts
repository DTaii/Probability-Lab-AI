import { z } from "zod";
import { colors, defaults, outcomes, matches } from "../simulation";
import { makeQuestion, modes } from "../questions";
import { config as configSchema, question, lab } from "../schema";
import { quota } from "./store";
const base =
  "Trợ lý giáo viên Toán 6 Việt Nam. Chỉ Bài 42–43: kết quả có thể, sự kiện, xác suất thực nghiệm k/n khi n>0. Không tự bịa lượt thử. Chỉ JSON. ";
const spec = z
  .object({
    title: z.string().trim().min(1).max(80),
    questions: z
      .array(
        z
          .object({
            lab,
            mode: z.enum(modes),
            trials: z.number().int().min(1).max(100).default(1),
            variant: z.number().int().min(0).max(99).default(0),
            config: z.object({lab:lab.optional(),pair:z.boolean().optional(),choice:z.number().optional(),sectors: z.array(z.object({label:z.string(),weight:z.number(),color:z.string().optional()})).min(2).max(12).optional()}).optional(),
            event: z
              .object({
                op: z.enum([
                  "=",
                  "chẵn",
                  "lẻ",
                  "nguyên tố",
                  ">",
                  "<",
                  "thuộc",
                  "khác",
                ]),
                target: z.union([z.string().max(80), z.number().finite()]).transform(String).optional(),
              })
              .optional(),
          })
          .strict()
          .refine((s) => s.mode !== "adjust" || s.lab === "balls"),
      )
      .min(1)
      .max(30),
  })
  .strict();
const analysis = z
  .object({
    strengths: z.string().max(350),
    errors: z.array(z.string().max(180)).max(3),
    activity: z.string().max(350),
  })
  .strict();
const cache = new Map<string, { at: number; value: unknown }>();
export const configured = () =>
  process.env.AI_ENABLED !== "false" && !!process.env.AI_API_KEY;
export async function generate(
  kind: "game" | "question" | "analysis" | "check",
  input: string,
  owner: string,
  transport = fetch,
) {
  if (!configured())
    throw Error("AI chưa được cấu hình. Có thể chọn câu từ ngân hàng.");
  const model = process.env.AI_MODEL || "gemini-3.8-flash",
    url = new URL(process.env.AI_BASE_URL || "https://ai.starimg.ru/v1");
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw Error("Base URL cần dùng HTTPS hợp lệ.");
  const key = JSON.stringify([owner, kind, model, input]);
  const saved = cache.get(key);
  if (kind !== "check" && saved && saved.at > Date.now() - 300000)
    return saved.value;
  const instruct =
    kind === "check"
      ? 'Trả {"ok":true}.'
      : kind === "analysis"
        ? "Phân tích số liệu tổng hợp, tránh suy đoán nguyên nhân. Schema {strengths:string,errors:string[] tối đa 3,activity:string}."
        : (kind === "question" ? "Tạo một câu. " : "Tạo trò chơi. ") +
          "Chọn cấu hình theo yêu cầu. Schema {title:string,questions:[{lab:dice|coin|spinner|balls|rps|doors,mode:select|event|count|probability|table|compare|error|adjust|possible|impossible|classify,trials:1..100,variant:0..99}]}. adjust chỉ dùng balls. Có thể thêm config {lab,pair:boolean,sectors:[{label,weight:1..99,color:hex}],choice:0} và event {op: =|chẵn|lẻ|nguyên tố|>|<|thuộc|khác,target:string}. Hai xúc xắc theo tổng 2..12. Túi rút có hoàn lại; vùng quay có trọng số. Nội dung ngoài phạm vi trả {}.";
  const examples = JSON.stringify({title:"Thám tử xác suất",questions:[
    {lab:"dice",mode:"select",event:{op:"nguyên tố"}},
    {lab:"dice",mode:"event",event:{op:">",target:4}},
    {lab:"balls",mode:"count",trials:10,config:{sectors:[{label:"Đỏ",weight:3},{label:"Xanh",weight:2}]},event:{op:"=",target:"Đỏ"}},
    {lab:"spinner",mode:"table",trials:20,config:{sectors:[{label:"A",weight:1},{label:"B",weight:2},{label:"C",weight:1}]}},
    {lab:"coin",mode:"probability",trials:20,event:{op:"=",target:"Ngửa"}},
    {lab:"dice",mode:"probability",trials:15,config:{pair:true},event:{op:">",target:7}}
  ]});
  let correction = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    await quota(
      "ai-min" + owner,
      Number(process.env.AI_MAX_REQUESTS_PER_MINUTE || 10),
      60000,
    );
    await quota(
      "ai-day" + owner,
      Number(process.env.AI_MAX_REQUESTS_PER_DAY || 100),
      86400000,
    );
    await quota("ai-global-min", Number(process.env.AI_MAX_REQUESTS_PER_MINUTE || 10), 60000);
    await quota("ai-global-day", Number(process.env.AI_MAX_REQUESTS_PER_DAY || 100), 86400000);
    let res;
    try {
      res = await transport(url.href.replace(/\/$/, "") + "/chat/completions", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + process.env.AI_API_KEY,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(Number(process.env.AI_TIMEOUT_MS || 60000)),
        body: JSON.stringify({
          model,
          max_tokens: Number(process.env.AI_MAX_OUTPUT_TOKENS || 4096),
          messages: [
            {
              role: "system",
              content:
                base +
                instruct + ((kind === "game" || kind === "question") ? " Ví dụ JSON hợp lệ. Điều chỉnh theo đề người dùng: " + examples : "") +
                (attempt
                  ? " Tạo lại JSON theo schema. Lỗi lần trước: " + correction
                  : ""),
            },
            { role: "user", content: input.slice(0, 5000) },
          ],
        }),
      });
    } catch {
      throw Error("Gateway hết thời gian chờ hoặc mất kết nối.");
    }
    if (!res.ok)
      throw Error(
        "Gateway trả HTTP " +
          res.status +
          ". Kiểm tra cấu hình hoặc thử lại sau.",
      );
    try {
      const body = await res.json();
      const raw = JSON.parse(
        body.choices[0].message.content.replace(
          /^\s*```(?:json)?\s*|\s*```\s*$/g,
          "",
        ),
      );
      let value: unknown;
      if (kind === "check")
        value = z.object({ ok: z.literal(true) }).parse(raw);
      else if (kind === "analysis") value = analysis.parse(raw);
      else {
        const g = spec.parse(raw);
        value = {
          title: g.title,
          questions: g.questions.map((s, i) => {
            const initial = defaults(s.lab);
            const c = configSchema.parse({...initial,...s.config,sectors:s.config?.sectors?.map((v,j)=>({...v,color:v.color ?? initial.sectors.find(x=>x.label===v.label)?.color ?? colors[j%colors.length]})) ?? initial.sectors});
            const event = s.event ? {...s.event,target:s.event.target ?? ""} : undefined;
            if (c.lab !== s.lab) throw Error("config.lab khác lab ở câu " + (i+1));
            if (event) {
              const { op, target } = event;
              if (!target.trim() && !["nguyên tố","chẵn","lẻ"].includes(op)) throw Error("Thiếu event.target ở câu " + (i+1));
              if (c.lab !== "dice" && !["=", "thuộc", "khác"].includes(op))
                throw Error("Sự kiện không phù hợp với mô hình ở câu " + (i+1));
              if (!outcomes(c).some((v) => matches(v, op, target)))
                throw Error("Sự kiện không phù hợp với mô hình ở câu " + (i+1));
            }
            return question.parse({
              ...makeQuestion(c, s.mode, s.trials, s.variant, event),
              id: "ai-" + i,
            });
          }),
        };
      }
      if (cache.size > 100) cache.clear();
      cache.set(key, { at: Date.now(), value });
      return value;
    } catch (e) {
      correction = e instanceof z.ZodError ? e.issues.slice(0,3).map(x=>x.path.join(".")+" ("+x.code+")").join(", ") : e instanceof SyntaxError ? "JSON chưa hợp lệ" : e instanceof Error ? e.message.slice(0,160) : "Sai cấu hình";
      if (attempt)
        throw Error("AI trả cấu hình chưa hợp lệ: " + correction);
    }
  }
}
