import { scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db, demo, digest, sb, token, cloud } from "./store";
export async function setSession(name: string, value: string, age: number) {
  (await cookies()).set(name, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: age,
  });
}
export const desktop = () => demo() && process.env.LAB_DESKTOP === "1";
export async function teacher() {
  if (desktop()) return "demo";
  const k = (await cookies()).get("lab_teacher_v2")?.value;
  if (!k) return null;
  if (demo())
    return db()
      .prepare("SELECT k FROM sessions WHERE k=? AND expires>?")
      .get(digest(k), Date.now())
      ? "demo"
      : null;
  if (!cloud()) return null;
  const { data } = await sb().auth.getUser(k);
  if (!data.user) return null;
  const profile = await sb()
    .from("teacher_profiles")
    .select("id")
    .eq("id", data.user.id)
    .maybeSingle();
  return (profile.data?.id as string) || null;
}
export async function login(email: string, password: string) {
  if (demo()) {
    if (
      email !== (process.env.LAB_TEACHER_USERNAME || "ngocbich") ||
      (process.env.LAB_DEMO_PASSWORD ? password !== process.env.LAB_DEMO_PASSWORD : !timingSafeEqual(scryptSync(password, "ngocbic-local-v1", 64), Buffer.from("88c70dd92e021bc2a90aa30638c98bd97ea1c2562e4e24e3bc136c5c0e23d88aef12f35837c3a2beca436e6f4a8382c90152529c9751d3edf5d6b51e32e74edb", "hex")))
    )
      throw Error("Tên đăng nhập hoặc mật khẩu chưa đúng.");
    const k = token();
    db()
      .prepare("INSERT INTO sessions VALUES(?,?)")
      .run(digest(k), Date.now() + 8 * 3600000);
    await setSession("lab_teacher_v2", k, 28800);
    return;
  }
  if (!cloud()) throw Error("Cần cấu hình Supabase để đăng nhập production.");
  const { data, error } = await sb().auth.signInWithPassword({
    email,
    password,
  });
  if (error || !data.session) throw Error("Thông tin đăng nhập chưa đúng.");
  const profile = await sb()
    .from("teacher_profiles")
    .select("id")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!profile.data) throw Error("Tài khoản chưa được cấp quyền giáo viên.");
  await setSession(
    "lab_teacher_v2",
    data.session.access_token,
    data.session.expires_in,
  );
}
