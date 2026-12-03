"use client";
import { useRouter } from "next/navigation";
import { Brand, api, useAction, Alert } from "./common";
import { ArrowRight } from "lucide-react";
export function Login({
  demo,

}: {
  demo: boolean;

}) {
  const router = useRouter(),
    a = useAction();
  return (
    <main className="login">
      <section className="login-art">
        <Brand />
        <div>
          <small>TOÁN 6 · BÀI 42 & 43</small>
          <h1>
            Khám phá
            <br />
            xác suất.
          </h1>
          <img src="/art/hero.svg" alt="Các dụng cụ thí nghiệm xác suất" />
        </div>
      </section>
      <section className="login-form">
        <small>KHÔNG GIAN GIÁO VIÊN</small>
        <h2>Đăng nhập giáo viên</h2>
        <p>
          {demo
            ? "Nhập tài khoản giáo viên để bắt đầu."
            : "Dùng tài khoản giáo viên đã được cấp quyền."}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void a.run(async () => {
              await api("login", {
                email: f.get("email") || "",
                password: f.get("password") || "",
              });
              router.replace("/teacher"); router.refresh();
            });
          }}
        >
          {(
            <label>
              {demo ? "Tên đăng nhập" : "Email giáo viên"}
              <input name="email" type={demo ? "text" : "email"} autoComplete="username" required />
            </label>
          )}
          {(
            <label>
              Mật khẩu
              <input name="password" type="password" autoComplete="current-password" required />
            </label>
          )}
          <button className="primary" disabled={a.busy}>
            {a.busy ? "Đang đăng nhập…" : "Đăng nhập"} <ArrowRight size={17} />
          </button>
        </form>
        <Alert text={a.error} />
        <a href="/join">Học sinh nhập mã phòng →</a>
      </section>
    </main>
  );
}
