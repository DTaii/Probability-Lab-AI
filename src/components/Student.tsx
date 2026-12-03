"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, Alert, Brand, message, useAction, useRoomSync } from "./common";
import { Exercise } from "./Exercise";
export function Join({ code }: { code: string }) {
  const router = useRouter();
  const [link, setLink] = useState(code),
    [name, setName] = useState(""),
    [title, setTitle] = useState(""),
    [error, setError] = useState("");
  const a = useAction();
  useEffect(() => {
    if (code)
      api<{ title: string; id: string; resume: boolean }>("lookup", {
        link: code,
      })
        .then((x) => {
          if (x.resume) router.replace("/play/" + x.id);
          else setTitle(x.title);
        })
        .catch((e) => setError(message(e)));
  }, [code, router]);
  return (
    <main className="student">
      <Brand />
      <section className="panel">
        <small>THAM GIA LỚP HỌC</small>
        <h1>{title || "Vào phòng chơi"}</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void a.run(async () => {
              if (!title) {
                setTitle(
                  (await api<{ title: string }>("lookup", { link })).title,
                );
                return;
              }
              const r = await api<{ id: string }>("join", { link, name });
              router.push("/play/" + r.id);
            });
          }}
        >
          {!code && !title && (
            <label>
              Mã phòng
              <input
                value={link}
                onChange={(e) => setLink(e.target.value)}
                inputMode="numeric"
                pattern="[0-9]{6}"
                required
              />
            </label>
          )}
          {title && (
            <label>
              Biệt danh
              <input
                autoComplete="off"
                required
                minLength={2}
                maxLength={24}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}
          <button className="primary" disabled={a.busy}>
            {title ? "Tham gia" : "Tìm phòng"}
          </button>
        </form>
        <Alert text={a.error || error} />
      </section>
    </main>
  );
}
export function Play({ id }: { id: string }) {
  const { room: r, setRoom, error } = useRoomSync(id, "student"),
    a = useAction(),
    [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const action = (act: string, answer: string[] = []) =>
    a.run(async () =>
      setRoom(
        await api("interact", {
          action: act,
          answer,
          id,
          index: r!.index,
          offset: r!.log.length,
        }),
      ),
    );
  return (
    <main className="student">
      <Brand />
      <Alert text={error || a.error} />
      {r && (
        <section className="panel">
          <small>
            {r.me?.name} · {error ? "Đang kết nối lại" : "Đã kết nối"}
          </small>
          {r.status === "waiting" ? (
            <>
              <h1>{r.title}</h1>
              <p>{r.joined} người đã vào phòng. Chờ giáo viên bắt đầu.</p>
            </>
          ) : r.status === "playing" && r.question ? (
            <>
              <div className="toolbar">
                <strong>
                  Câu {r.index + 1} / {r.count}
                </strong>
                <span>
                  {Math.max(0, Math.ceil((r.deadline - now) / 1000))} giây
                </span>
              </div>
              <progress value={r.index + 1} max={r.count} />
              {r.answered || now > r.deadline ? (
                <>
                  <h2>{r.answered ? "Đã nộp bài" : "Đã hết giờ"}</h2>
                  {r.feedback && (
                    <p>
                      {r.feedback.points} điểm · Đáp án {r.feedback.key}
                    </p>
                  )}
                  {r.pace === "self" ? (
                    <button
                      className="primary"
                      onClick={() => action("advance")}
                    >
                      Tiếp tục
                    </button>
                  ) : (
                    <p>Chờ giáo viên chuyển câu.</p>
                  )}
                </>
              ) : (
                <Exercise
                  key={r.index}
                  q={r.question}
                  log={r.log}
                  busy={a.busy}
                  last={r.last}
                  onTrial={(single) => action(single ? "trialOne" : "trial")}
                  onSubmit={(ans) => action("answer", ans)}
                />
              )}
            </>
          ) : r.status === "playing" ? (
            <p>Em đã hoàn tất. Chờ lớp kết thúc.</p>
          ) : (
            <>
              <h1>Kết quả của em</h1>
              <h2>{r.me?.points} điểm</h2>
              <p>
                Hạng {r.me?.rank} · {r.me?.correct}/{r.count} câu đúng
              </p>
              {r.review && (
                <details>
                  <summary>Xem lại bài làm</summary>
                  {r.review.map((x, i) => (
                    <p key={i}>
                      {x.prompt}
                      <br />
                      Em trả lời · {x.answer}
                      <br />
                      Đáp án · {x.key}
                    </p>
                  ))}
                </details>
              )}
            </>
          )}
          {r.board.length > 0 && (
            <div className="podium">
              <h3>Top người chơi</h3>
              {r.board.map((x) => (
                <div className="stat" key={x.id}>
                  <strong>
                    {x.rank}. {x.name}
                  </strong>
                  {x.points} điểm
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
