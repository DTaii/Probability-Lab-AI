import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { saveTemplate, templates, forgetTemplate } from "@/lib/server/library";
import { game } from "@/lib/schema";
import { browserOrganizer, login, setSession, teacher } from "@/lib/server/auth";
import {
  demo,
  token,
  digest,
  usage,
  quota,
  createRoom,
  listRooms,
  readRoom,
  mutate,
  removeRoom,
} from "@/lib/server/store";
import {
  control,
  join,
  interact,
  player,
  view,
  aggregate,
} from "@/lib/server/rooms";
import { generate, configured } from "@/lib/server/ai";
export const runtime = "nodejs";
const input = z
  .object({
    op: z.string().max(20),
    id: z.string().max(64).default(""),
    link: z.string().max(64).default(""),
    name: z.string().trim().max(24).default(""),
    email: z.string().max(200).default(""),
    password: z.string().max(256).default(""),
    action: z.string().max(20).default(""),
    index: z.number().int().min(0).max(30).default(0),
    offset: z.number().int().min(0).max(100).default(0),
    who: z.string().max(40).default(""),
    answer: z.array(z.string().max(100)).max(20).default([]),
    prompt: z.string().max(800).default(""),
    game: z.unknown().optional(),
  })
  .strict();
export async function POST(req: NextRequest) {
  try {
    if (
      req.headers.get("origin") &&
      new URL(req.headers.get("origin")!).host !== req.headers.get("host")
    )
      throw Error("Nguồn yêu cầu không hợp lệ.");
    if (!req.headers.get("content-type")?.includes("application/json"))
      throw Error("Cần JSON.");
    const raw = await req.text();
    if (raw.length > 90000) throw Error("Yêu cầu quá lớn.");
    const d = input.parse(JSON.parse(raw)),
      jar = await cookies(),
      ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "local",
      cookie = "student_" + d.id,
      session = jar.get(cookie)?.value || "";
    const ok = (value: unknown) =>
      NextResponse.json(value, {
        headers: { "Cache-Control": "private, no-store" },
      });
    if (d.op === "login") {
      await quota("login" + ip, 25, 60000);
      await login(d.email, d.password);
      return ok({ ok: true });
    }
    if (d.op === "lookup" || d.op === "join") {
      await quota("join" + ip, 250, 60000);
      const room = await readRoom(
        d.link,
        /^\d{6}$/.test(d.link) ? "code" : "invite",
      );
      const existing = jar.get("student_" + room.id)?.value;
      if (d.op === "lookup")
        return ok({
          title: room.settings.title,
          id: room.id,
          resume:
            !!existing && room.players.some((p) => p.key === digest(existing)),
        });
      if (existing && room.players.some((p) => p.key === digest(existing)))
        return ok({ id: room.id });
      const key = token();
      await mutate(room.id, (r) => join(r, d.name, key));
      await setSession("student_" + room.id, key, 7 * 86400);
      return ok({ id: room.id });
    }
    if (d.op === "student" || d.op === "interact") {
      if (!session) throw Error("Phiên học sinh không hợp lệ.");
      if (d.op === "interact") {
        await quota("play" + session, 100, 60000);
        await mutate(d.id, (r) =>
          interact(r, session, d.index, d.action, d.answer, d.offset),
        );
      }
      const r = await readRoom(d.id);
      return ok({ ...view(r, player(r, session)), signal: r.invite });
    }
    if (d.op === "room_analysis" || (d.op === "ai" && d.action === "analysis")) {
      const room = await readRoom(d.id);
      const organizer = await browserOrganizer();
      // Existing account-owned rooms retain their original owner.
      if (room.owner !== organizer && room.owner !== await teacher())
        throw Error("Hãy mở phòng trong trình duyệt đã tạo phòng.");
      if (!["finished", "closed"].includes(room.status))
        throw Error("Hãy kết thúc trò chơi trước.");
      const stats = aggregate(room);
      if (!stats.some(q => q.total > 0)) throw Error("Phòng cần có ít nhất một bài nộp để phân tích.");
      return ok(await generate("analysis", JSON.stringify(stats), room.owner));
    }
    const account = await teacher();
    if (!account && d.op === "ai" && d.action !== "analysis") return NextResponse.json({error:"Chức năng gọi AI này cần tài khoản giáo viên."},{status:401});
    const owner = account || await browserOrganizer();
    if (d.op === "logout") {
      jar.delete("lab_teacher_v2");
      return ok({ ok: true });
    }
    if (d.op === "settings") {
      const u = new URL(process.env.AI_BASE_URL || "https://ai.starimg.ru/v1");
      return ok({
        demo: demo(),
        model: process.env.AI_MODEL || "gemini-3.8-flash",
        base: u.origin,
        usage: await usage(owner),
        configured: configured(),
      });
    }
    if (d.op === "templates") return ok(await templates(owner));
    if (d.op === "save") {
      await quota("save" + owner, 25, 60000);
      return ok({ id: await saveTemplate(owner, game.parse(d.game)) });
    }
    if (d.op === "forget") {
      await forgetTemplate(owner, d.id);
      return ok({ ok: true });
    }
    if (d.op === "create") {
      await quota("create" + owner, 30, 60000);
      return ok({ id: (await createRoom(owner, game.parse(d.game))).id });
    }
    if (d.op === "list")
      return ok(
        (await listRooms(owner)).map((r) => ({
          id: r.id,
          title: r.settings.title,
          status: r.status,
          count: r.questions.length,
          joined: r.players.length,
        })),
      );
    if (d.op === "ai" && d.action !== "analysis")
      return ok(
        await generate(
          z.enum(["game", "question", "check"]).parse(d.action),
          d.prompt,
          owner,
        ),
      );
    const r = await readRoom(d.id);
    if (r.owner !== owner) throw Error("Không có quyền truy cập phòng.");
    if (d.op === "delete") {
      await removeRoom(d.id, owner);
      return ok({ ok: true });
    }
    if (d.op === "control")
      await mutate(r.id, (x) => control(x, d.action, d.who, d.index));
    const current = d.op === "control" ? await readRoom(r.id) : r;
    const origin = new URL(process.env.NEXT_PUBLIC_APP_URL || req.url).origin;
    return ok({ ...view(current), url: origin + "/join/" + r.invite });
  } catch (e) {
    const msg =
      e instanceof z.ZodError
        ? "Dữ liệu không hợp lệ."
        : e instanceof Error
          ? e.message
          : "Yêu cầu thất bại.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
