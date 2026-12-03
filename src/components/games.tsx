"use client";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { Sparkles, Plus, ArrowRight } from "lucide-react";
import { names, defaults, type Lab } from "@/lib/simulation";
import { bank, makeQuestion, type Question } from "@/lib/questions";
import type { Game } from "@/lib/schema";
import { api, Alert, useAction, useRoomSync, Full, message } from "./common";
import { Library } from "./Library";
import { Preview } from "./Exercise";
const status: Record<string, string> = {
  waiting: "Đang chờ",
  playing: "Đang chơi",
  finished: "Đã kết thúc",
  closed: "Đã đóng",
};
export function Games({ results }: { results: boolean }) {
  const [rows, setRows] = useState<
      {
        id: string;
        title: string;
        status: string;
        count: number;
        joined: number;
      }[]
    >([]),
    [error, setError] = useState("");
  useEffect(() => {
    api<typeof rows>("list")
      .then(setRows)
      .catch((e) => setError(message(e)));
  }, []);
  return (
    <>
      <div className="toolbar">
        <h2>{results ? "Các phiên thực nghiệm" : "Phòng chơi của bạn"}</h2>
        <Link className="primary" href="/teacher/games/create">
          <Plus size={16} /> Tạo trò chơi
        </Link>
      </div>
      <Alert text={error} />
      <div className="panel">
        {!rows.length ? (
          <p>Chưa có phiên chơi. Tạo một trò chơi để bắt đầu hoạt động lớp.</p>
        ) : (
          rows.map((r) => (
            <Link
              key={r.id}
              className="listrow"
              href={"/teacher/rooms/" + r.id}
            >
              <div>
                <strong>{r.title}</strong>
                <p>
                  {r.count} câu · {r.joined} người tham gia
                </p>
              </div>
              <span>{status[r.status]} →</span>
            </Link>
          ))
        )}
      </div>
    </>
  );
}
export function Builder() {
  const router = useRouter();
  const [step, setStep] = useState(0),
    [pool, setPool] = useState(bank),
    [items, setItems] = useState<Question[]>([]),
    [filter, setFilter] = useState(""),
    [saved, setSaved] = useState(false),
    [peek, setPeek] = useState<Question>(),
    [prompt, setPrompt] = useState(""),
    [settings, setSettings] = useState<Game["settings"]>({
      title: "Khám phá xác suất",
      seconds: 60,
      pace: "teacher",
      speed: false,
      leaderboard: false,
      reveal: false,
    });
  const a = useAction();
  useEffect(() => {
    const review = sessionStorage.getItem("lab-review");
    if (review) {
      sessionStorage.removeItem("lab-review");
      const data = JSON.parse(review) as {
        mode: Question["mode"];
        topic: Lab;
      }[];
      setItems(
        data.map((x, i) =>
          makeQuestion(defaults(x.topic || "dice"), x.mode, 12, i),
        ),
      );
      setSettings((s) => ({ ...s, title: "Củng cố sau thực nghiệm" }));
    }
    const raw = sessionStorage.getItem("lab-config");
    if (raw) {
      sessionStorage.removeItem("lab-config");
      const seed = JSON.parse(raw),
        c = seed.config || seed;
      const q = makeQuestion(c, "probability", 20);
      if (seed.op) {
        q.op = seed.op;
        q.target = seed.target;
        q.prompt =
          "Thực hiện 20 lượt. Tính xác suất thực nghiệm của sự kiện “kết quả " +
          seed.op +
          " " +
          (["chẵn", "lẻ", "nguyên tố"].includes(seed.op) ? "" : seed.target) +
          "”.";
      }
      setItems([q]);
      setFilter(c.lab);
    }
  }, []);
  function move(i: number, d: number) {
    const x = [...items];
    [x[i], x[i + d]] = [x[i + d], x[i]];
    setItems(x);
  }
  return (
    <>
      <div className="steps">
        {["Chọn câu hỏi", "Cài đặt", "Tạo phòng"].map((s, i) => (
          <button
            disabled={i > 0 && !items.length}
            className={i === step ? "selected" : ""}
            onClick={() => setStep(i)}
            key={s}
          >
            {i + 1}. {s}
          </button>
        ))}
      </div>
      <Alert text={a.error} />
      {step === 0 ? (
        <div className="builder">
          <section className="panel">
            <div className="toolbar">
              <h2>Ngân hàng câu hỏi</h2>
              <select
                aria-label="Chủ đề"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="">Mọi chủ đề</option>
                {Object.entries(names).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <details>
              <summary>
                <Sparkles size={16} /> Tạo bằng AI
              </summary>
              <label>
                Yêu cầu của giáo viên
                <textarea
                  value={prompt}
                  maxLength={800}
                  onChange={(e) => setPrompt(e.target.value)}
                />
              </label>
              <button
                disabled={!prompt.trim() || a.busy}
                onClick={() =>
                  a.run(async () => {
                    const g = await api<{
                      title: string;
                      questions: Question[];
                    }>("ai", { action: "game", prompt });
                    setItems(g.questions);
                    setSettings({ ...settings, title: g.title });
                    setPeek(g.questions[0]);
                  })
                }
              >
                {a.busy ? "Đang tạo…" : "Tạo bản nháp"}
              </button>
            </details>
            <Library
              open={(g) => {
                setSettings(g.settings);
                setItems(g.questions);
              }}
            />
            <div className="bank">
              {pool
                .filter((q) => !filter || q.config.lab === filter)
                .map((q) => (
                  <div className="listrow" key={q.id}>
                    <button className="textbtn" onClick={() => setPeek(q)}>
                      <small>
                        {q.topic} · {q.level}
                      </small>
                      {q.prompt}
                    </button>
                    <button
                      aria-label="Thêm câu"
                      disabled={items.length >= 30}
                      onClick={() => setItems([...items, { ...q }])}
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                ))}
            </div>
            <button
              onClick={() => {
                const q = makeQuestion(
                  defaults((filter || "dice") as Lab),
                  "count",
                  10 + Math.floor(Math.random() * 40),
                  pool.length,
                );
                setPool([q, ...pool]);
              }}
            >
              Sinh thêm câu theo mẫu
            </button>
          </section>
          <section className="panel">
            <h2>Đã chọn · {items.length}</h2>
            {items.map((q, i) => (
              <div className="picked" key={i}>
                <label>
                  Câu {i + 1}
                  <textarea
                    aria-label={"Nội dung câu " + (i + 1)}
                    value={q.prompt}
                    onChange={(e) =>
                      setItems(
                        items.map((x, j) =>
                          j === i ? { ...x, prompt: e.target.value } : x,
                        ),
                      )
                    }
                  />
                </label>
                <div className="actions">
                  <button disabled={!i} onClick={() => move(i, -1)}>
                    ↑
                  </button>
                  <button
                    disabled={i === items.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    ↓
                  </button>
                  <button onClick={() => setPeek(q)}>Xem thử</button>
                  <button
                    onClick={() => setItems(items.filter((_, j) => j !== i))}
                  >
                    Bỏ
                  </button>
                </div>
              </div>
            ))}
            <button
              className="primary mt"
              disabled={!items.length}
              onClick={() => setStep(1)}
            >
              Tiếp theo <ArrowRight size={16} />
            </button>
          </section>
        </div>
      ) : step === 1 ? (
        <section className="panel narrow">
          <label>
            Tên trò chơi
            <input
              value={settings.title}
              maxLength={80}
              onChange={(e) =>
                setSettings({ ...settings, title: e.target.value })
              }
            />
          </label>
          <label>
            Thời gian mỗi câu (giây)
            <input
              type="number"
              min={10}
              max={600}
              value={settings.seconds}
              onChange={(e) =>
                setSettings({ ...settings, seconds: +e.target.value })
              }
            />
          </label>
          <label>
            Nhịp chơi
            <select
              value={settings.pace}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  pace: e.target.value as "teacher" | "self",
                })
              }
            >
              <option value="teacher">Giáo viên điều khiển</option>
              <option value="self">Học sinh tự tiến độ</option>
            </select>
          </label>
          <details>
            <summary>Cài đặt nâng cao</summary>
            {(
              [
                ["reveal", "Công bố đáp án sau khi nộp"],
                ["leaderboard", "Hiện xếp hạng giữa các câu"],
                ["speed", "Thưởng tốc độ tối đa 20%"],
              ] as const
            ).map(([k, label]) => (
              <label className="inline" key={k}>
                <input
                  type="checkbox"
                  checked={settings[k]}
                  onChange={(e) =>
                    setSettings({ ...settings, [k]: e.target.checked })
                  }
                />
                {label}
              </label>
            ))}
          </details>
          <button
            className="primary"
            disabled={
              !settings.title.trim() ||
              settings.seconds < 10 ||
              settings.seconds > 600
            }
            onClick={() => setStep(2)}
          >
            Tiếp theo →
          </button>
        </section>
      ) : (
        <section className="panel narrow">
          <small>PHÒNG CHƠI MỚI</small>
          <h2>{settings.title}</h2>
          <p>
            {items.length} câu · {settings.seconds} giây mỗi câu
          </p>
          <button
            className="primary"
            disabled={a.busy}
            onClick={() =>
              a.run(async () => {
                const r = await api<{ id: string }>("create", {
                  game: { settings, questions: items },
                });
                router.push("/teacher/rooms/" + r.id);
              })
            }
          >
            Tạo phòng và mã QR
          </button>{" "}
          <button
            disabled={a.busy}
            onClick={() =>
              a.run(async () => {
                await api("save", { game: { questions: items, settings } });
                setSaved(true);
              })
            }
          >
            Lưu mẫu
          </button>
          {saved && <p>Đã lưu vào thư viện mẫu.</p>}
        </section>
      )}
      {peek && (
        <dialog open className="overlay">
          <button onClick={() => setPeek(undefined)}>Đóng xem trước</button>
          <Preview key={peek.id} q={peek} />
        </dialog>
      )}
    </>
  );
}
export function Host({ id }: { id: string }) {
  const router = useRouter();
  const { room: r, setRoom, error } = useRoomSync(id, "room"),
    a = useAction();
  const [analysis, setAnalysis] = useState<{
      strengths: string;
      errors: string[];
      activity: string;
    }>(),
    [copied, setCopied] = useState(false);
  if (!r) return <p>{error || "Đang mở phòng…"}</p>;
  const done = r.status === "finished" || r.status === "closed";
  const act = (action: string, who = "") =>
    a.run(async () =>
      setRoom(await api("control", { id, action, who, index: r.index })),
    );
  function csv() {
    if (!r) return;
    const esc = (s: string) =>
      '"' + (/^[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
    const data = [
      "Hạng,Biệt danh,Điểm,Số câu đúng",
      ...r.board.map((x) =>
        [x.rank, esc(x.name), x.points, x.correct].join(","),
      ),
    ].join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\ufeff" + data], { type: "text/csv;charset=utf-8" }),
    );
    const el = document.createElement("a");
    el.href = url;
    el.download = "ket-qua.csv";
    el.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }
  return (
    <>
      <div className="toolbar">
        <div>
          <small>{status[r.status]}</small>
          <h2>{r.title}</h2>
        </div>
        <Full />
      </div>
      <Alert text={a.error || error} />
      <div className="twocol">
        {r.status === "waiting" ? (
          <section className="panel qr">
            <QRCodeSVG value={r.url!} size={210} marginSize={4} />
            {r.url &&
              ["localhost", "127.0.0.1"].includes(new URL(r.url).hostname) && (
                <p>
                  QR thử trên máy này. Chạy start-lan.bat để điện thoại cùng
                  Wi-Fi tham gia.
                </p>
              )}
            <p>Mã phòng</p>
            <h2>{r.code}</h2>
            <button
              onClick={() =>
                a.run(async () => {
                  if (navigator.clipboard) {
                    await navigator.clipboard.writeText(r.url!);
                    setCopied(true);
                  } else {
                    window.prompt("Sao chép liên kết tham gia", r.url!);
                  }
                })
              }
            >
              {copied ? "Đã sao chép" : "Sao chép liên kết"}
            </button>
            <a href={"/join/" + r.invite} target="_blank">
              Mở giao diện học sinh ↗
            </a>
          </section>
        ) : (
          <section className="panel">
            <small>{done ? "TỔNG KẾT" : "ĐANG DIỄN RA"}</small>
            <h2>
              {done
                ? r.joined + " học sinh"
                : "Câu " + (r.index + 1) + " / " + r.count}
            </h2>
            <p>
              {done
                ? "Điểm trung bình · " +
                  (r.joined
                    ? (
                        r.board.reduce((n, p) => n + p.points, 0) / r.joined
                      ).toFixed(1)
                    : 0) +
                  " · Hoàn thành " +
                  r.completion +
                  "/" +
                  r.joined
                : r.question?.prompt}
            </p>
            {!done && (
              <p>
                {r.submitted} đã nộp · {r.joined - r.submitted} chưa nộp
              </p>
            )}
            {r.stats?.map((x, i) => (
              <div key={i} className="stat">
                <span title={r.questions?.[i]}>
                  Câu {i + 1}
                  {done && Object.keys(x.errors).length > 0 && (
                    <small style={{ display: "block" }}>
                      {Object.entries(x.errors)
                        .map(([label, n]) => label + " (" + n + ")")
                        .join(" · ")}
                    </small>
                  )}
                </span>
                <span>
                  {x.correct}/{x.total} đúng ·{" "}
                  {x.total
                    ? Math.round((100 * x.correct) / x.total) + "%"
                    : "—"}
                </span>
              </div>
            ))}
          </section>
        )}
        <section className="panel">
          <h2>{r.status === "waiting" ? "Phòng chờ" : "Bảng xếp hạng"}</h2>
          <p>{r.joined} người tham gia</p>
          {r.board.map((x) => (
            <div className="stat" key={x.id}>
              <strong>
                {r.status === "waiting" ? "" : x.rank + ". "}
                {x.name}
              </strong>
              {r.status === "waiting" ? (
                <button onClick={() => act("kick", x.id)}>Mời ra</button>
              ) : (
                <span>
                  {x.points} điểm · {x.correct} đúng
                </span>
              )}
            </div>
          ))}
          <div className="actions mt">
            {r.status === "waiting" ? (
              <>
                <button
                  className="primary"
                  disabled={a.busy || !r.joined}
                  onClick={() => act("start")}
                >
                  Bắt đầu
                </button>
                <button onClick={() => act("lock")}>
                  {r.locked ? "Mở khóa" : "Khóa phòng"}
                </button>
              </>
            ) : !done ? (
              <>
                {r.pace === "teacher" && (
                  <button
                    className="primary"
                    disabled={a.busy}
                    onClick={() => act("next")}
                  >
                    Câu tiếp theo
                  </button>
                )}
                <button onClick={() => act("finish")}>Kết thúc</button>
                <button onClick={() => act("publish")}>
                  {r.published ? "Ẩn bảng hạng" : "Công bố bảng hạng"}
                </button>
              </>
            ) : (
              <>
                <button onClick={csv}>Xuất CSV</button>
                <button
                  disabled={a.busy}
                  onClick={() =>
                    a.run(async () =>
                      setAnalysis(await api("ai", { id, action: "analysis" })),
                    )
                  }
                >
                  <Sparkles size={15} /> Phân tích bằng AI
                </button>
                <Link
                  href="/teacher/games/create"
                  onClick={() => {
                    const stats = r.stats || [];
                    const order = stats
                      .map((s, i) => ({
                        mode: s.mode,
                        rate: s.total ? s.correct / s.total : 0,
                        i,
                      }))
                      .sort((x, y) => x.rate - y.rate);
                    sessionStorage.setItem(
                      "lab-review",
                      JSON.stringify(
                        order
                          .slice(0, 3)
                          .map((v) => ({
                            mode: v.mode,
                            topic: r.topics?.[v.i],
                          })),
                      ),
                    );
                  }}
                >
                  Tạo bài củng cố →
                </Link>
              </>
            )}
          </div>
        </section>
      </div>
      {analysis && (
        <section className="panel mt">
          <h2>Phân tích lớp học</h2>
          <p>{analysis.strengths}</p>
          {analysis.errors.map((x) => (
            <p key={x}>{x}</p>
          ))}
          <p>{analysis.activity}</p>
        </section>
      )}
      <details>
        <summary>Quản lý phiên chơi</summary>
        <button onClick={() => act("close")}>Đóng phòng</button>{" "}
        <button
          onClick={() => {
            if (confirm("Xóa vĩnh viễn phiên chơi và kết quả?"))
              void a.run(async () => {
                await api("delete", { id });
                router.push("/teacher/results");
              });
          }}
        >
          Xóa phiên chơi
        </button>
      </details>
    </>
  );
}
export function SettingsPanel() {
  const [s, setS] = useState<{
      model: string;
      base: string;
      usage: number;
      configured: boolean;
      demo: boolean;
    }>(),
    [ok, setOK] = useState(false),
    [loadError, setLoadError] = useState("");
  const a = useAction();
  useEffect(() => {
    api<NonNullable<typeof s>>("settings")
      .then(setS)
      .catch((e) => setLoadError(message(e)));
  }, []);
  return (
    <section className="panel narrow">
      <h2>Kết nối AI</h2>
      {s && (
        <>
          <p>
            {s.configured ? "Đã cấu hình" : "Chưa cấu hình"} · {s.model}
          </p>
          <p>
            {s.base} · {s.usage} lượt gọi hôm nay (UTC)
          </p>
          <p>
            Thiết lập khóa và địa chỉ gateway trong .env.local trên máy chủ.
          </p>
          <button
            disabled={a.busy || !s.configured}
            onClick={() =>
              a.run(async () => {
                await api("ai", { action: "check" });
                setOK(true);
              })
            }
          >
            Kiểm tra kết nối
          </button>
          {ok && <p>Gateway đã phản hồi hợp lệ.</p>}
        </>
      )}
      <Alert text={a.error || loadError} />
    </section>
  );
}
