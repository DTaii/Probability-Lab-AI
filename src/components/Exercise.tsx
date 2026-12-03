"use client";
import { useState } from "react";
import { outcomes, frequency, trial, type Trial } from "@/lib/simulation";
import { grade, needsTrials, outside, type Question } from "@/lib/questions";
import { Die, Model } from "./Model";
export function Exercise({
  q,
  log,
  last,
  onTrial,
  onSubmit,
  busy,
}: {
  q: Question;
  log: string[];
  last?: Trial;
  onTrial: (single?: boolean) => void;
  onSubmit: (a: string[]) => void;
  busy: boolean;
}) {
  const [answers, setAnswers] = useState<string[]>([]);
  const opts = outcomes(q.config),
    ready = !needsTrials(q) || log.length === q.n;
  const update = (i: number, v: string) =>
    setAnswers((old) =>
      Array.from({ length: Math.max(old.length, i + 1) }, (_, j) =>
        j === i ? v : old[j] || "",
      ),
    );
  const multi = ["select", "possible", "impossible"].includes(q.mode),
    choices = multi
      ? q.mode === "select"
        ? opts
        : [...opts.slice(0, 1), outside(q.config), ...opts.slice(1)]
      : q.mode === "event"
        ? ["Có", "Không"]
        : q.mode === "compare"
          ? ["Nhóm 1", "Bằng nhau", "Nhóm 2"]
          : null;
  return (
    <div className="exercise">
      <h2>{q.prompt}</h2>
      {["possible", "impossible", "classify"].includes(q.mode) && (
        <div className="panel">
          <strong>{q.topic}</strong>
          <p>
            {q.config.lab === "dice"
              ? "Một xúc xắc sáu mặt, chấm từ 1 đến 6."
              : q.config.lab === "coin"
                ? "Đồng xu nằm phẳng sau mỗi lần tung."
                : q.config.lab === "rps"
                  ? "So sánh tay của bạn với tay của máy."
                  : q.config.sectors
                      .map((s) => s.label + " × " + s.weight)
                      .join(" · ")}
          </p>
        </div>
      )}
      {needsTrials(q) && (
        <>
          <div className="stage">
            <Model c={q.config} last={last} sequence={log.length} />
            <strong>
              {log.length
                ? log.length + " / " + q.n + " lượt · " + log.at(-1)
                : q.topic}
            </strong>
          </div>
          {!ready ? (
            <div className="actions">
              <button
                disabled={busy}
                className="primary"
                onClick={() => onTrial(true)}
              >
                Thực hiện một lượt
              </button>
              {q.n > 1 && (
                <button disabled={busy} onClick={() => onTrial()}>
                  Thực hiện {q.n - log.length} lượt
                </button>
              )}
            </div>
          ) : q.mode === "compare" ? (
            <div className="twocol">
              {[log.slice(0, 10), log.slice(10)].map((g, i) => (
                <div className="panel" key={i}>
                  <strong>
                    Nhóm {i + 1} · {g.length} lượt
                  </strong>
                  {Object.entries(frequency(g)).map(([v, n]) => (
                    <div className="stat" key={v}>
                      {v}
                      <b>{n}</b>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <div className="logchips">
              {log.map((v, i) => (
                <span key={i}>{v}</span>
              ))}
            </div>
          )}
        </>
      )}
      {ready && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(answers);
          }}
        >
          {choices ? (
            <div className="choices">
              {choices.map((v) => (
                <button
                  type="button"
                  key={v}
                  aria-pressed={answers.includes(v)}
                  className={answers.includes(v) ? "selected" : ""}
                  onClick={() =>
                    setAnswers(
                      multi
                        ? answers.includes(v)
                          ? answers.filter((x) => x !== v)
                          : [...answers, v]
                        : [v],
                    )
                  }
                >
                  {multi && q.config.lab === "dice" && +v >= 1 && +v <= 6 ? (
                    <Die value={+v} />
                  ) : (
                    v
                  )}
                </button>
              ))}
            </div>
          ) : q.mode === "classify" ? (
            <>
              <div className="logchips">
                {opts.map((v, i) => (
                  <span
                    key={v}
                    draggable
                    onDragStart={(e) =>
                      e.dataTransfer.setData("text/plain", String(i))
                    }
                  >
                    {v}
                  </span>
                ))}
              </div>
              <div className="twocol">
                {["Có", "Không"].map((group) => (
                  <div
                    className="panel"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const raw = e.dataTransfer.getData("text/plain");
                      if (/^\d+$/.test(raw) && +raw < opts.length)
                        update(+raw, group);
                    }}
                    key={group}
                  >
                    {group === "Có" ? "Sự kiện xảy ra" : "Sự kiện không xảy ra"}
                    <p>
                      {opts.filter((_, i) => answers[i] === group).join(", ")}
                    </p>
                  </div>
                ))}
              </div>
              {opts.map((v, i) => (
                <label key={v}>
                  {v}
                  <select
                    required
                    value={answers[i] || ""}
                    onChange={(e) => update(i, e.target.value)}
                  >
                    <option value="">Chọn nhóm</option>
                    <option>Có</option>
                    <option>Không</option>
                  </select>
                </label>
              ))}
            </>
          ) : q.mode === "table" ? (
            opts.map((v, i) => (
              <label key={v}>
                {v}
                <input
                  type="number"
                  min="0"
                  max={q.n}
                  required
                  value={answers[i] || ""}
                  onChange={(e) => update(i, e.target.value)}
                />
              </label>
            ))
          ) : q.mode === "adjust" ? (
            <>
              <div className="logchips">
                {q.config.sectors.slice(1).map((s, i) => (
                  <span key={i} style={{ borderColor: s.color }}>
                    {s.label} × {s.weight}
                  </span>
                ))}
              </div>
              <label>
                {q.config.sectors[0].label} · {answers[0] ?? "Chọn số lượng"}
                <input
                  type="range"
                  min="0"
                  max={Math.max(
                    10,
                    2 *
                      q.config.sectors
                        .slice(1)
                        .reduce((n, s) => n + s.weight, 0),
                  )}
                  value={answers[0] || 0}
                  onChange={(e) => update(0, e.target.value)}
                />
              </label>
            </>
          ) : (
            <label>
              {["error", "probability"].includes(q.mode)
                ? "Phân số, số thập phân hoặc phần trăm"
                : "Số lần xảy ra"}
              <input
                required
                maxLength={30}
                value={answers[0] || ""}
                onChange={(e) => update(0, e.target.value)}
              />
            </label>
          )}
          <button className="primary mt" disabled={busy || !answers.length}>
            Nộp bài
          </button>
        </form>
      )}
    </div>
  );
}
export function Preview({ q }: { q: Question }) {
  const [log, setLog] = useState<string[]>([]),
    [score, setScore] = useState<number>(),
    [last, setLast] = useState<Trial>();
  return (
    <section className="panel">
      <small>XEM TRƯỚC GIAO DIỆN HỌC SINH</small>
      <Exercise
        q={q}
        log={log}
        busy={false}
        last={last}
        onTrial={(single) => {
          const t = Array.from({ length: single ? 1 : q.n - log.length }, () =>
            trial(q.config),
          );
          setLast(t.at(-1));
          setLog([...log, ...t.map((x) => x.value)]);
        }}
        onSubmit={(a) => setScore(grade(q, log, a))}
      />
      {score !== undefined && (
        <p>
          {score}/100 điểm · {q.explanation}
        </p>
      )}
    </section>
  );
}
