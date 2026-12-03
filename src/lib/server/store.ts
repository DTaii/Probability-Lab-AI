import { createClient } from "@supabase/supabase-js";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { randomBytes, randomUUID, randomInt, createHash } from "node:crypto";
import type { Trial } from "../simulation";
import type { Game } from "../schema";
export const token = () => randomBytes(24).toString("hex");
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
export const cloud = () =>
  Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
export const demo = () =>
  !cloud() && process.env.NODE_ENV !== "production" && !process.env.VERCEL;
export function sb() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
let local: DatabaseSync | undefined;
export function db() {
  if (!demo()) throw Error("Cần cấu hình Supabase.");
  if (!local) {
    mkdirSync(".lab", { recursive: true });
    local = new DatabaseSync(join(".lab", "classroom.sqlite"));
    local.exec(
      "PRAGMA journal_mode=WAL;PRAGMA busy_timeout=5000;CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY,owner TEXT,code TEXT UNIQUE,invite TEXT UNIQUE,expires INTEGER,revision INTEGER,body TEXT);CREATE TABLE IF NOT EXISTS quota(k TEXT PRIMARY KEY,n INTEGER,expires INTEGER);CREATE TABLE IF NOT EXISTS sessions(k TEXT PRIMARY KEY,expires INTEGER)",
    );
  }
  const time = Date.now();
  local.prepare("DELETE FROM rooms WHERE expires<?").run(time);
  local.prepare("DELETE FROM sessions WHERE expires<?").run(time);
  local.prepare("DELETE FROM quota WHERE expires<?").run(time);
  return local;
}
export type Answer = {
  data: string[];
  points: number;
  correct: boolean;
  at: number;
};
export type Player = {
  id: string;
  key: string;
  name: string;
  index: number;
  start: number;
  logs: Record<string, string[]>;
  last?: Record<string, Trial>;
  answers: Record<string, Answer>;
};
export type Room = Game & {
  id: string;
  owner: string;
  code: string;
  invite: string;
  expires: number;
  revision: number;
  status: "waiting" | "playing" | "finished" | "closed";
  index: number;
  start: number;
  locked: boolean;
  players: Player[];
};
type Row = { body: Room };
export async function createRoom(owner: string, g: Game) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const r: Room = {
      ...g,
      id: randomUUID(),
      owner,
      code: String(randomInt(100000, 1000000)),
      invite: token(),
      expires: Date.now() + 7 * 86400000,
      revision: 0,
      status: "waiting",
      index: 0,
      start: 0,
      locked: false,
      players: [],
    };
    const { id, code, invite, expires, revision } = r;
    if (cloud()) {
      const { error } = await sb()
        .from("rooms")
        .insert({ id, owner, code, invite, expires, revision, body: r });
      if (error?.code === "23505") continue;
      if (error) {
        if (error.code === "23503" && error.message.includes("rooms_owner_fkey"))
          throw Error("Supabase vẫn yêu cầu tài khoản cho chủ phòng. Chạy migration 003_browser_organizers.sql trên project đang nối với Vercel, rồi tạo lại phòng.");
        if (error.code === "42501")
          throw Error("Supabase từ chối ghi bảng rooms (42501). Kiểm tra quyền service_role và khóa server trên Vercel.");
        if (["42P01", "PGRST205"].includes(error.code))
          throw Error("Supabase chưa tìm thấy bảng rooms. Kiểm tra project và chạy các migration theo thứ tự 001, 002, 003.");
        const code = /^[a-z0-9]{3,12}$/i.test(error.code) ? error.code : "kết nối";
        throw Error("Không lưu được phòng trên Supabase (mã " + code + ").");
      }
    } else {
      try {
        db()
          .prepare("INSERT INTO rooms VALUES(?,?,?,?,?,?,?)")
          .run(id, owner, code, invite, expires, revision, JSON.stringify(r));
      } catch (e) {
        if (String(e).includes("UNIQUE")) continue;
        throw e;
      }
    }
    return r;
  }
  throw Error("Hãy thử tạo phòng lại.");
}
export async function readRoom(
  value: string,
  field: "id" | "invite" | "code" = "id",
): Promise<Room> {
  let r: Room | undefined;
  if (cloud()) {
    const { data, error } = await sb()
      .from("rooms")
      .select("body")
      .eq(field, value)
      .gt("expires", Date.now())
      .maybeSingle();
    if (error) throw Error("Không đọc được phòng.");
    r = (data as Row | null)?.body;
  } else {
    const row = db()
      .prepare("SELECT body FROM rooms WHERE " + field + "=?")
      .get(value);
    if (row) r = JSON.parse(String(row.body));
  }
  if (!r) throw Error("Phòng không tồn tại hoặc đã hết hạn.");
  return r;
}
export async function listRooms(owner: string): Promise<Room[]> {
  if (cloud()) {
    const { data, error } = await sb()
      .from("rooms")
      .select("body")
      .eq("owner", owner)
      .gt("expires", Date.now())
      .order("expires", { ascending: false });
    if (error) throw Error("Không lấy được danh sách phòng.");
    return (data as Row[]).map((x) => x.body);
  }
  return db()
    .prepare("SELECT body FROM rooms WHERE owner=? ORDER BY expires DESC")
    .all(owner)
    .map((x) => JSON.parse(String(x.body)));
}
export async function mutate<T>(id: string, fn: (r: Room) => T): Promise<T> {
  for (let i = 0; i < 64; i++) {
    const r = await readRoom(id),
      old = r.revision,
      result = fn(r);
    r.revision++;
    if (cloud()) {
      const { data, error } = await sb()
        .from("rooms")
        .update({ body: r, revision: r.revision })
        .eq("id", id)
        .eq("revision", old)
        .select("id");
      if (error) throw Error("Không lưu được thay đổi.");
      if (data.length) return result;
      await new Promise((x) => setTimeout(x, Math.random() * 80));
    } else if (
      db()
        .prepare("UPDATE rooms SET body=?,revision=? WHERE id=? AND revision=?")
        .run(JSON.stringify(r), r.revision, id, old).changes
    )
      return result;
  }
  throw Error("Phòng đang bận. Vui lòng thử lại.");
}
export async function removeRoom(id: string, owner: string) {
  if (cloud()) {
    const { error } = await sb()
      .from("rooms")
      .delete()
      .eq("id", id)
      .eq("owner", owner);
    if (error) throw Error("Không xóa được phòng.");
  } else
    db().prepare("DELETE FROM rooms WHERE id=? AND owner=?").run(id, owner);
}
export async function usage(owner: string) {
  const k = digest("ai-day" + owner) + ":" + Math.floor(Date.now() / 86400000);
  if (cloud()) {
    const { data, error } = await sb()
      .from("ai_usage")
      .select("n")
      .eq("k", k)
      .maybeSingle();
    if (error) throw Error("Không đọc được hạn mức.");
    return data?.n ?? 0;
  }
  return Number(db().prepare("SELECT n FROM quota WHERE k=?").get(k)?.n ?? 0);
}
export async function quota(key: string, limit: number, ms: number) {
  const window = Math.floor(Date.now() / ms),
    k = digest(key) + ":" + window,
    expires = (window + 1) * ms;
  let n;
  if (cloud()) {
    const { data, error } = await sb().rpc("lab_take_quota", {
      bucket: k,
      until_ms: expires,
    });
    if (error) throw Error("Không kiểm tra được hạn mức.");
    n = data;
  } else
    n = db()
      .prepare(
        "INSERT INTO quota VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n",
      )
      .get(k, expires)?.n;
  if (Number(n) > limit)
    throw Error("Đã đạt giới hạn lượt yêu cầu. Hãy thử lại sau.");
  return Number(n);
}
