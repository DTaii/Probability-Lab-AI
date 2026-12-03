import { randomUUID } from "node:crypto";
import { cloud, db, sb } from "./store";
import type { Game } from "../schema";
type Entry = { id: string; game: Game };
function local() {
  const d = db();
  d.exec(
    "CREATE TABLE IF NOT EXISTS templates(id TEXT PRIMARY KEY,owner TEXT NOT NULL,game TEXT NOT NULL)",
  );
  return d;
}
export async function saveTemplate(owner: string, game: Game) {
  const id = randomUUID();
  if (cloud()) {
    const { error } = await sb()
      .from("game_templates")
      .insert({ id, owner, game });
    if (error) throw Error("Không lưu được mẫu.");
  } else
    local()
      .prepare("INSERT INTO templates VALUES(?,?,?)")
      .run(id, owner, JSON.stringify(game));
  return id;
}
export async function templates(owner: string): Promise<Entry[]> {
  if (cloud()) {
    const { data, error } = await sb()
      .from("game_templates")
      .select("id,game")
      .eq("owner", owner)
      .order("created_at", { ascending: false });
    if (error) throw Error("Không mở được thư viện.");
    return data;
  }
  return local()
    .prepare("SELECT id,game FROM templates WHERE owner=? ORDER BY rowid DESC")
    .all(owner)
    .map((x) => ({ id: String(x.id), game: JSON.parse(String(x.game)) }));
}
export async function forgetTemplate(owner: string, id: string) {
  if (cloud()) {
    const { error } = await sb()
      .from("game_templates")
      .delete()
      .eq("id", id)
      .eq("owner", owner);
    if (error) throw Error("Không xóa được mẫu.");
  } else
    local()
      .prepare("DELETE FROM templates WHERE id=? AND owner=?")
      .run(id, owner);
}
