"use client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  RotateCcw,
  Play,
  Settings2,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import {
  colors,
  defaults,
  frequency,
  hands,
  matches,
  names,
  outcomes,
  trial,
  type Config,
  type Lab,
  type Trial,
} from "@/lib/simulation";
import { Full } from "./common";
import { Model, Die } from "./Model";
import slides from "@/content/lesson.json";
function percent(count:number, total:number) {
  return total ? (count / total).toLocaleString("vi-VN", {style:"percent", maximumFractionDigits:1}) : "—";
}
export function LabScreen({
  lab,
  initialHide = false,
}: {
  lab: Lab;
  initialHide?: boolean;
}) {
  const [c, setC] = useState(() => defaults(lab)),
    [log, setLog] = useState<string[]>([]),
    [last, setLast] = useState<Trial>(),
    [seq, setSeq] = useState(0),
    [n, setN] = useState(1),
    [op, setOp] = useState(lab === "dice" ? "chẵn" : "="),
    [target, setTarget] = useState(outcomes(c)[0]),
    [hide, setHide] = useState(initialHide),
    [tab, setTab] = useState("Bảng"),
    [saved, setSaved] = useState("");
  const os = outcomes(c),
    hits = log.filter((v) => matches(v, op, target)).length,
    counts = frequency(log);
  function reset() {
    setLog([]);
    setLast(undefined);
    setSeq(0);
  }
  function configure(next: Config) {
    if (log.length && !confirm("Bắt đầu phiên mới với cấu hình này?")) return;
    reset();
    setC(next);
    setTarget(outcomes(next)[0]);
  }
  function run() {
    let latest = last;
    const added = Array.from({ length: n }, () => {
      latest = trial(c);
      return latest.value;
    });
    setLast(latest);
    setLog((old) => old.concat(added));
    setSeq((v) => v + 1);
  }
  return (
    <>
      <div className="toolbar">
        <label className="inline">
          <input
            type="checkbox"
            checked={hide}
            onChange={(e) => setHide(e.target.checked)}
          />{" "}
          Chế độ bài tập
        </label>
        <Full />
      </div>
      <div className="labgrid">
        <section className="panel labpanel">
          <div className="stage">
            <Model c={c} last={last} sequence={seq} />
            <strong aria-live="polite">
              {last ? "Kết quả · " + last.value : "Sẵn sàng thực nghiệm"}
            </strong>
            {last && !hide && (
              <span>
                {matches(last.value, op, target)
                  ? "Sự kiện xảy ra"
                  : "Sự kiện không xảy ra"}
              </span>
            )}
          </div>
          <div className="actions">
            <select
              aria-label="Số lượt"
              value={n}
              onChange={(e) => setN(+e.target.value)}
            >
              {[1, 10, 20, 50, 100, 1000].map((x) => (
                <option key={x} value={x}>
                  {x} lần
                </option>
              ))}
            </select>
            <button className="primary" onClick={run}>
              <Play size={16} />
              {
                {
                  dice: "Gieo xúc xắc",
                  coin: "Tung đồng xu",
                  spinner: "Quay vòng",
                  balls: "Lấy bóng",
                  rps: "Chơi một lượt",
                  doors: "Xáo và mở cửa",
                }[lab]
              }
            </button>
            {lab === "balls" && (
              <button
                onClick={() => {
                  setSeq((x) => x + 1);
                  setLast(undefined);
                }}
              >
                Trộn bóng
              </button>
            )}
            <button aria-label="Đặt lại" onClick={reset}>
              <RotateCcw size={17} />
            </button>
          </div>
          <details>
            <summary>
              <Settings2 size={16} /> Cấu hình thí nghiệm
            </summary>
            {(lab === "dice" || lab === "coin") && (
              <label className="inline">
                <input
                  type="checkbox"
                  checked={c.pair}
                  onChange={(e) => configure({ ...c, pair: e.target.checked })}
                />
                Dùng hai {names[lab].toLowerCase()}
              </label>
            )}
            {lab === "rps" && (
              <label>
                Chọn tay
                <select
                  value={c.choice}
                  onChange={(e) => setC({ ...c, choice: +e.target.value })}
                >
                  {hands.map((x, i) => (
                    <option value={i} key={x}>
                      {x}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {["spinner", "balls", "doors"].includes(lab) && (
              <form
                key={JSON.stringify(c.sectors)}
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  const rows = f
                    .getAll("label")
                    .map((label, i) => ({
                      label: String(label).trim(),
                      weight: Number(f.getAll("weight")[i]),
                      color: String(f.getAll("color")[i]),
                    }));
                  if (rows.every((s) => s.label))
                    configure({ ...c, sectors: rows });
                }}
              >
                {c.sectors.map((s, i) => (
                  <div className="row" key={i}>
                    <input
                      name="label"
                      aria-label="Nhãn"
                      maxLength={16}
                      defaultValue={s.label}
                      required
                    />
                    <input
                      name="weight"
                      aria-label="Trọng số"
                      type={lab === "doors" ? "hidden" : "number"}
                      min="1"
                      max="99"
                      defaultValue={s.weight}
                      required
                    />
                    <input
                      name="color"
                      aria-label="Màu"
                      type="color"
                      defaultValue={s.color}
                    />
                    <button
                      type="button"
                      disabled={c.sectors.length <= (lab === "doors" ? 3 : 2)}
                      onClick={() =>
                        configure({
                          ...c,
                          choice: 0,
                          sectors: c.sectors.filter((_, j) => i !== j),
                        })
                      }
                    >
                      −
                    </button>
                  </div>
                ))}
                <div className="actions">
                  <button
                    type="button"
                    disabled={c.sectors.length >= 12}
                    onClick={() =>
                      configure({
                        ...c,
                        sectors: [
                          ...c.sectors,
                          {
                            label: "Ô " + (c.sectors.length + 1),
                            weight: 1,
                            color: colors[c.sectors.length % 6],
                          },
                        ],
                      })
                    }
                  >
                    Thêm ô
                  </button>
                  <button>Lưu cấu hình</button>
                </div>
              </form>
            )}
            {lab === "doors" && (
              <label>
                Chọn cửa
                <select
                  value={c.choice}
                  onChange={(e) => {
                    setC({ ...c, choice: +e.target.value });
                    setLast(undefined);
                  }}
                >
                  {c.sectors.map((_, i) => (
                    <option value={i} key={i}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <p>Kết quả có thể xuất hiện · {os.join(", ")}</p>
            {lab === "balls" && <p>Mỗi bóng được bỏ lại túi sau khi lấy.</p>}
          </details>
        </section>
        <section className="panel results">
          <small>SỔ THỰC NGHIỆM</small>
          <h2>{log.length.toLocaleString("vi")} lượt thử</h2>
          <label>
            Sự kiện theo dõi
            <select value={op} onChange={(e) => setOp(e.target.value)}>
              {(lab === "dice"
                ? ["chẵn", "lẻ", "nguyên tố", ">", "<", "=", "thuộc"]
                : ["=", "khác", "thuộc"]
              ).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          {["=", "khác", ">", "<", "thuộc"].includes(op) && (
            <label>
              Giá trị
              {op === "=" || op === "khác" ? (
                <select
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                >
                  {os.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              ) : (
                <input
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                />
              )}
            </label>
          )}
          {!hide && (
            <p className="formula">
              {log.length
                ? hits +
                  " / " +
                  log.length +
                  " = " +
                  ((100 * hits) / log.length).toLocaleString("vi", {
                    maximumFractionDigits: 2,
                  }) +
                  "%"
                : "Chưa có lượt thử"}
            </p>
          )}
          <details open>
            <summary>Dữ liệu quan sát</summary>
            <div className="tabs">
              {["Bảng", "Biểu đồ", "Lịch sử"].map((t) => (
                <button
                  aria-pressed={tab === t} className={tab === t ? "selected" : ""}
                  key={t}
                  onClick={() => setTab(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            {tab === "Lịch sử" ? (
              <p className="history">
                {log.slice(-100).join(" · ") || "Chưa có kết quả"}
                {log.length > 100 ? " (100 lượt cuối)" : ""}
              </p>
            ) : tab === "Bảng" ? (
              <table className="observations" aria-label="Bảng dữ liệu quan sát">
                <thead><tr><th scope="col">Kết quả</th><th scope="col">Số lần</th><th scope="col">Tỉ lệ</th></tr></thead>
                <tbody>{os.map(v => <tr key={v}>
                  <th scope="row">{v}</th>
                  <td>{hide ? "?" : counts[v] || 0}</td>
                  <td>{hide ? "?" : percent(counts[v] || 0, log.length)}</td>
                </tr>)}</tbody>
                <tfoot><tr><th scope="row">Tổng</th><td>{log.length}</td><td>{percent(log.length, log.length)}</td></tr></tfoot>
              </table>
            ) : hide ? (
              <p>Mở Lịch sử để tự đếm. Tắt chế độ bài tập để xem biểu đồ.</p>
            ) : (
              <figure className="observation-chart">
                <figcaption>Tỉ lệ xuất hiện <span>{log.length} lượt thử</span></figcaption>
                {os.map(v => {
                  const count = counts[v] || 0;
                  const share = log.length ? 100 * count / log.length : 0;
                  return <div className="observation-series" key={v}>
                    <div><strong>{v}</strong><span>{count} lần · {percent(count, log.length)}</span></div>
                    <div className="observation-track" role="meter" aria-label={v} aria-valuemin={0} aria-valuemax={100} aria-valuenow={share} aria-valuetext={count+" lần trên "+log.length+" lượt"}>
                      <i style={{width:share+"%"}} />
                    </div>
                  </div>;
                })}
                <div className="observation-axis" aria-hidden="true"><span>0%</span><span>50%</span><span>100%</span></div>
              </figure>
            )}
          </details>
          {lab === "coin" && (
            <>
              <button
                disabled={!log.length}
                onClick={() =>
                  setSaved(hits + "/" + log.length + " · " + op + " " + target)
                }
              >
                Lưu mốc so sánh
              </button>
              {saved && <p>Phiên đã lưu · {saved}</p>}
            </>
          )}
        </section>
      </div>
      <div className="actions mt">
        <Link
          className="secondary"
          href="/teacher/games/create"
          onClick={() =>
            sessionStorage.setItem(
              "lab-config",
              JSON.stringify({ config: c, op, target }),
            )
          }
        >
          Tạo trò chơi từ thí nghiệm →
        </Link>
        {lab === "dice" && (
          <Link href="/teacher/lab/parity">Chẵn – lẻ E/O</Link>
        )}
      </div>
    </>
  );
}
export function Lesson() {
  const [step, setStep] = useState(0),
    [lab, setLab] = useState<Lab>("dice");
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        ["INPUT", "SELECT", "TEXTAREA"].includes(
          (e.target as HTMLElement).tagName,
        )
      )
        return;
      if (e.key === "ArrowRight") setStep((s) => Math.min(5, s + 1));
      if (e.key === "ArrowLeft") setStep((s) => Math.max(0, s - 1));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <>
      <div className="toolbar">
        <small>KHÁM PHÁ KẾT QUẢ, SỰ KIỆN VÀ XÁC SUẤT THỰC NGHIỆM</small>
        <div className="actions">
          <button
            aria-label="Trước"
            disabled={!step}
            onClick={() => setStep(step - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          {step + 1} / 6
          <button
            aria-label="Tiếp theo"
            disabled={step === 5}
            onClick={() => {
              setStep(step + 1);
              if (step === 2) setLab("spinner");
            }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      <div className="lesson">
        <h2>{slides[step].title}</h2>
        <p>{slides[step].text}</p>
        {step > 0 && (
          <select
            aria-label="Mô hình"
            value={lab}
            onChange={(e) => setLab(e.target.value as Lab)}
          >
            {Object.entries(names).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        )}
      </div>
      <LabScreen
        key={step + "-" + lab}
        lab={step === 0 ? "dice" : lab}
        initialHide={step === 5}
      />
      <Link className="primary mt" href="/teacher/games/create">
        Tổ chức cho cả lớp
      </Link>
    </>
  );
}
export function Parity() {
  const [goal, setGoal] = useState(20),
    [log, setLog] = useState<number[][]>([]),
    [games, setGames] = useState([0, 0]),
    [mode, setMode] = useState("Hai người");
  const e = log.filter(([a, b]) => (a + b) % 2 === 0).length,
    o = log.length - e,
    ended = Math.max(e, o) >= goal;
  function dice() {
    return [
      1 + Math.floor(Math.random() * 6),
      1 + Math.floor(Math.random() * 6),
    ];
  }
  const play = useCallback(() => {
    const p = dice(),
      even = (p[0] + p[1]) % 2 === 0;
    setLog([...log, p]);
    if ((even ? e : o) + 1 === goal)
      setGames((g) => [g[0] + Number(even), g[1] + Number(!even)]);
  }, [e, o, goal, log]);
  useEffect(() => {
    if (mode !== "Với máy" || ended || log.length % 2 === 0) return;
    const timer = setTimeout(play, 800);
    return () => clearTimeout(timer);
  }, [mode, ended, log.length, play]);
  function many() {
    const wins = [0, 0];
    for (let i = 0; i < 100; i++) {
      const score = [0, 0];
      while (Math.max(...score) < goal) {
        const [a, b] = dice();
        score[(a + b) % 2]++;
      }
      wins[Number(score[1] === goal)]++;
    }
    setGames((g) => [g[0] + wins[0], g[1] + wins[1]]);
  }
  return (
    <section className="panel">
      <small>LUYỆN TẬP MỞ RỘNG</small>
      <h2>
        E (chẵn) {e} – {o} {mode === "Với máy" ? "Máy O" : "O (lẻ)"}
      </h2>
      <div className="pieces">
        {(log.at(-1) || [1, 1]).map((v, i) => (
          <Die key={i} value={v} />
        ))}
      </div>
      <div className="actions">
        <select value={mode} onChange={(e) => setMode(e.target.value)}>
          <option>Hai người</option>
          <option>Với máy</option>
        </select>
        <label>
          Đích điểm
          <input
            type="number"
            min={1}
            max={100}
            value={goal}
            onChange={(e) => {
              setGoal(Math.max(1, Math.min(100, +e.target.value)));
              setLog([]);
              setGames([0, 0]);
            }}
          />
        </label>
        <button
          className="primary"
          onClick={play}
          disabled={ended || (mode === "Với máy" && log.length % 2 === 1)}
        >
          {log.length % 2 === 0
            ? "E gieo hai xúc xắc"
            : mode === "Với máy"
              ? "Máy đang gieo…"
              : "O gieo hai xúc xắc"}
        </button>
        <button onClick={() => setLog([])}>Trận mới</button>
        <button onClick={many}>Mô phỏng 100 trận</button>
      </div>
      <p>
        {ended ? (e === goal ? "E" : "O") + " thắng trận. " : ""}Số trận E thắng
        · {games[0]}　 O thắng · {games[1]}
      </p>
      {games[0] + games[1] > 0 && (
        <p>
          Xác suất thắng thực nghiệm · E {games[0]}/{games[0] + games[1]} · O{" "}
          {games[1]}/{games[0] + games[1]}
        </p>
      )}
      <details>
        <summary>Lịch sử trận</summary>
        {log.map((p, i) => (
          <span key={i}>{p.join("+")}　</span>
        ))}
      </details>
    </section>
  );
}
