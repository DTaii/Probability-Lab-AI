import { z } from "zod";
import { modes } from "./questions";
import { outcomes } from "./simulation";
export const lab = z.enum(["dice", "coin", "balls", "spinner", "rps", "doors"]);
export const config = z
  .object({
    lab,
    pair: z.boolean(),
    choice: z.number().int().min(0).max(11),
    sectors: z
      .array(
        z.object({
          label: z.string().trim().min(1).max(18),
          weight: z.number().int().min(1).max(99),
          color: z.string().regex(/^#[a-f\d]{6}$/i),
        }),
      )
      .min(2)
      .max(12),
  })
  .refine((c) =>
    c.lab === "doors"
      ? c.sectors.length >= 3 && c.choice < c.sectors.length
      : c.lab !== "rps" || c.choice < 3,
  );
export const question = z
  .object({
    id: z.string().max(100),
    config,
    mode: z.enum(modes),
    op: z.enum(["=", "chẵn", "lẻ", "nguyên tố", "khác", ">", "<", "thuộc"]),
    target: z.string().max(100),
    n: z.number().int().min(1).max(100),
    prompt: z.string().min(3).max(320),
    hint: z.string().max(200),
    explanation: z.string().max(300),
    level: z.string().max(40),
    topic: z.string().max(40),
  })
  .refine((q) => q.mode !== "adjust" || q.config.lab === "balls")
  .refine((q) => q.mode !== "event" || q.n === 1)
  .refine((q) => q.mode !== "compare" || q.n === 30)
  .refine((q) => q.op !== "=" || outcomes(q.config).includes(q.target));
export const settings = z.object({
  title: z.string().trim().min(1).max(80),
  seconds: z.number().int().min(10).max(600),
  pace: z.enum(["teacher", "self"]),
  reveal: z.boolean(),
  leaderboard: z.boolean(),
  speed: z.boolean(),
});
export const game = z.object({
  settings,
  questions: z.array(question).min(1).max(30),
});
export type Game = z.infer<typeof game>;
