"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  BookOpen,
  FlaskConical,
  Gamepad2,
  ChartColumn,
  Settings,
  ArrowUpRight,
  ArrowRight,
  Play,
  Plus,
  Menu,
  GraduationCap,
  ChevronRight,
  LogOut,
} from "lucide-react";
import { names, type Lab } from "@/lib/simulation";
import { Brand, api } from "./common";
import { LabScreen, Lesson, Parity } from "./Lab";
import { Games, Builder, Host, SettingsPanel } from "./games";
const nav = [
  ["", "Tổng quan", LayoutDashboard],
  ["lesson", "Bài học", BookOpen],
  ["lab", "Phòng thí nghiệm", FlaskConical],
  ["games", "Tổ chức trò chơi", Gamepad2],
  ["results", "Kết quả", ChartColumn],
] as const;
function Tools() {
  return (
    <div className="tools">
      {(Object.keys(names) as Lab[]).map((l) => (
        <Link key={l} className={"tool " + l} href={"/teacher/lab/" + l}>
          <img alt="" src={"/art/" + l + ".svg"} />
          <div>
            <strong>{names[l]}</strong>
            <span>
              <ArrowUpRight size={16} />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
export function Teacher({ path, demo, showLogout }: { path: string[]; demo: boolean; showLogout:boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false),
    p = path[0] || "",
    sub = path[1],
    title =
      nav.find((x) => x[0] === p)?.[1] ||
      (p === "rooms" ? "Phòng chơi" : "Cài đặt");
  return (
    <div className="shell">
      <aside className={open ? "side open" : "side"}>
        <Brand />
        <span className="navcap">KHÔNG GIAN GIẢNG DẠY</span>
        <nav>
          {nav.map(([url, label, Icon]) => (
            <Link
              key={url}
              onClick={() => setOpen(false)}
              className={p === url ? "active" : ""}
              href={"/teacher" + (url ? "/" + url : "")}
            >
              <Icon size={19} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="sidefoot">
          <Link href="/teacher/settings">
            <Settings size={18} /> Cài đặt
          </Link>
          {showLogout && <button
            aria-label="Đăng xuất"
            onClick={async () => {
              await api("logout");
              router.replace("/teacher"); router.refresh();
            }}
          >
            <LogOut size={17} />
          </button>}
        </div>
      </aside>
      <div className="workspace">
        <header>
          <button
            className="mobile"
            aria-label="Mở điều hướng"
            onClick={() => setOpen(!open)}
          >
            <Menu />
          </button>
          <span>Không gian giáo viên</span>
          <ChevronRight size={13} />
          <strong>{title}</strong>
          {!demo && <em>Lớp học trực tuyến</em>}
          <i>
            <GraduationCap size={19} />
          </i>
        </header>
        <main key={path.join("/")}>
          <div className="section-head">
            <div>
              <small>PHÒNG THÍ NGHIỆM TOÁN HỌC</small>
              <h1>
                {!p
                  ? "Tổng quan"
                  : p === "lab" && sub
                    ? names[sub as Lab] || "Xúc xắc chẵn – lẻ"
                    : p === "games" && sub
                      ? "Thiết kế trò chơi"
                      : title}
              </h1>
            </div>
          </div>
          {!p ? (
            <>
              <section className="hero">
                <div>
                  <small>
                    <BookOpen size={15} /> TOÁN 6 &nbsp; / &nbsp; BÀI 42 & 43
                  </small>
                  <h2>Khám phá xác suất</h2>
                  <p>Kết quả có thể, sự kiện và xác suất thực nghiệm.</p>
                  <div className="actions">
                    <Link className="primary" href="/teacher/lesson">
                      <Play size={16} /> Bắt đầu giảng dạy
                    </Link>
                    <Link className="secondary" href="/teacher/games/create">
                      <Plus size={16} /> Tạo trò chơi
                    </Link>
                  </div>
                </div>
                <img src="/art/hero.svg" alt="Xúc xắc, đồng xu và vòng quay" />
              </section>
              <div className="section-head">
                <h2>Công cụ thí nghiệm</h2>
                <Link href="/teacher/lab">
                  Xem tất cả <ArrowRight size={15} />
                </Link>
              </div>
              <Tools />
            </>
          ) : p === "lesson" ? (
            <Lesson />
          ) : p === "lab" ? (
            sub ? (
              sub === "parity" ? (
                <Parity />
              ) : (
                <LabScreen lab={sub as Lab} />
              )
            ) : (
              <>
                <Tools />
                <Link className="secondary mt" href="/teacher/lab/parity">
                  Trò chơi xúc xắc chẵn – lẻ →
                </Link>
              </>
            )
          ) : p === "games" && sub ? (
            <Builder />
          ) : p === "games" || p === "results" ? (
            <Games results={p === "results"} />
          ) : p === "rooms" ? (
            <Host id={sub} />
          ) : (
            <SettingsPanel />
          )}
        </main>
      </div>
    </div>
  );
}
