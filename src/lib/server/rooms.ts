import { randomUUID } from "node:crypto";
import { digest, type Room, type Player } from "./store";
import { matches, ratio, trial } from "../simulation";
import { expected, grade, needsTrials } from "../questions";
export function join(r: Room, name: string, session: string) {
  if (r.status !== "waiting" || r.locked) throw Error("Phòng đã khóa.");
  if (r.players.length >= 80) throw Error("Phòng đã đủ người.");
  if (
    !/^[\p{L}\p{N} _.-]{2,24}$/u.test(name) ||
    /địt|đụ má|fuck|cặc/iu.test(name)
  )
    throw Error("Hãy chọn biệt danh khác (2–24 ký tự).");
  if (r.players.some((p) => p.name.toLowerCase() === name.toLowerCase()))
    throw Error("Biệt danh đã được sử dụng.");
  r.players.push({
    name,
    id: randomUUID(),
    key: digest(session),
    index: 0,
    start: 0,
    logs: {},
    answers: {},
  });
}
export function player(r: Room, key: string) {
  const p = r.players.find((p) => p.key === digest(key));
  if (!p) throw Error("Phiên học sinh không hợp lệ.");
  return p;
}
export function indexOf(r: Room, p: Player) {
  return r.settings.pace === "self" ? p.index : r.index;
}
export function deadline(r: Room, p: Player) {
  return (
    (r.settings.pace === "self" ? p.start : r.start) + 1000 * r.settings.seconds
  );
}
export function control(r: Room, action: string, id: string, revision: number) {
  if (action === "publish") {
    r.settings.leaderboard = !r.settings.leaderboard;
    return;
  }
  if (action === "kick") {
    if (r.status !== "waiting") throw Error("Đã bắt đầu.");
    r.players = r.players.filter((x) => x.id !== id);
    return;
  }
  if (action === "lock") {
    r.locked = !r.locked;
    return;
  }
  if (revision !== r.index) throw Error("Câu hỏi đã thay đổi.");
  if (action === "start" && r.status === "waiting") {
    r.status = "playing";
    r.start = Date.now();
    r.players.forEach((p) => (p.start = r.start));
    return;
  }
  if (action === "finish" && r.status === "playing") {
    r.status = "finished";
    return;
  }
  if (action === "close") {
    r.status = "closed";
    return;
  }
  if (
    action === "next" &&
    r.status === "playing" &&
    r.settings.pace === "teacher"
  ) {
    if (r.index + 1 === r.questions.length) {
      r.status = "finished";
      return;
    }
    r.index++;
    r.start = Date.now();
    return;
  }
  throw Error("Thao tác không phù hợp với trạng thái phòng.");
}
export function interact(
  r: Room,
  key: string,
  index: number,
  action: string,
  answer: string[],
  offset = 0,
) {
  const p = player(r, key),
    i = indexOf(r, p),
    q = r.questions[i];
  if (r.status !== "playing" || index !== i || !q)
    throw Error("Câu hỏi đã thay đổi.");
  if (
    action === "advance" &&
    r.settings.pace === "self" &&
    (p.answers[i] || Date.now() > deadline(r, p))
  ) {
    p.index++;
    p.start = Date.now();
    if (r.players.every((x) => x.index >= r.questions.length))
      r.status = "finished";
    return;
  }
  if (p.answers[i]) return;
  if (Date.now() > deadline(r, p)) throw Error("Đã hết giờ.");
  if (action === "trial" || action === "trialOne") {
    const log = (p.logs[i] ??= []);
    if (
      !needsTrials(q) ||
      log.length >= q.n ||
      (action === "trialOne" && offset !== log.length)
    )
      return;
    const count = action === "trialOne" ? 1 : q.n - log.length;
    for (let j = 0; j < count; j++) {
      const t = trial(q.config);
      (p.last ??= {})[i] = t;
      log.push(t.value);
    }
    return;
  }
  if (action !== "answer") throw Error("Thao tác không hợp lệ.");
  const score = grade(q, p.logs[i] ?? [], answer),
    bonus =
      r.settings.speed && score === 100
        ? Math.min(
            20,
            Math.max(
              0,
              Math.round(
                (20 * (deadline(r, p) - Date.now())) /
                  (1000 * r.settings.seconds),
              ),
            ),
          )
        : 0;
  p.answers[i] = {
    data: answer,
    points: score + bonus,
    correct: score === 100,
    at: Date.now(),
  };
}
export function ranks(r: Room) {
  const rows = r.players
    .map((p) => ({
      id: p.id,
      name: p.name,
      points: Object.values(p.answers).reduce((v, a) => v + a.points, 0),
      correct: Object.values(p.answers).filter((a) => a.correct).length,
      rank: 0,
    }))
    .sort((a, b) => b.points - a.points || b.correct - a.correct);
  rows.forEach(
    (x, i) =>
      (x.rank =
        i &&
        x.points === rows[i - 1].points &&
        x.correct === rows[i - 1].correct
          ? rows[i - 1].rank
          : i + 1),
  );
  return rows;
}
function mistake(r: Room, p: Player, i: number) {
  const q = r.questions[i],
    answer = p.answers[i],
    log = p.logs[i] ?? [];
  if (!answer || answer.correct) return null;
  if (q.mode === "event" || q.mode === "classify")
    return "Nhận biết sai sự kiện";
  if (q.mode === "possible" || q.mode === "impossible")
    return "Nhận biết sai miền kết quả";
  if (
    q.mode === "select" &&
    expected(q, log).some((v) => !answer.data.includes(v))
  )
    return "Liệt kê thiếu kết quả";
  if (q.mode === "count" || q.mode === "table") return "Đếm sai số lần xảy ra";
  if (q.mode === "probability" || q.mode === "error") {
    const h = log.filter((v) => matches(v, q.op, q.target)).length,
      raw = answer.data[0] || "",
      v = ratio(raw);
    if (h > 0 && Math.abs(v - log.length / h) < 0.000051)
      return "Đảo tử số và mẫu số";
    if (
      h > 0 &&
      raw.endsWith("%") &&
      Math.abs(v * 100 - h / log.length) < 0.000051
    )
      return "Chuyển sang phần trăm sai";
  }
  return null;
}
export function aggregate(r: Room) {
  return r.questions.map((q, i) => {
    const answers = r.players.flatMap((p) =>
      p.answers[i] ? [p.answers[i]] : [],
    );
    const errors: Record<string, number> = {};
    for (const p of r.players) {
      const label = mistake(r, p, i);
      if (label) errors[label] = (errors[label] || 0) + 1;
    }
    return {
      mode: q.mode,
      errors,
      total: answers.length,
      correct: answers.filter((a) => a.correct).length,
      partial: answers.filter((a) => !a.correct && a.points > 0).length,
      unanswered: r.players.length - answers.length,
      distribution: {
        full: answers.filter((a) => a.correct).length,
        zero: answers.filter((a) => a.points === 0).length,
      },
      skill:
        q.mode === "table"
          ? "Lập bảng"
          : q.mode === "select"
            ? "Liệt kê kết quả"
            : q.mode === "event"
              ? "Nhận biết sự kiện"
              : q.mode === "compare"
                ? "So sánh hai phiên"
                : "Đọc số liệu thực nghiệm",
    };
  });
}
export function view(r: Room, p?: Player) {
  const rows = ranks(r),
    i = p ? indexOf(r, p) : r.index,
    done = r.status === "finished" || r.status === "closed",
    q = r.questions[i],
    a = p?.answers[i];
  return {
    revision: r.revision,
    id: r.id,
    title: r.settings.title,
    status: r.status,
    index: i,
    count: r.questions.length,
    joined: r.players.length,
    submitted: r.players.filter((x) => x.answers[r.index]).length,
    pace: r.settings.pace,
    published: r.settings.leaderboard,
    deadline: p ? deadline(r, p) : r.start + r.settings.seconds * 1000,
    locked: r.locked,
    board:
      !p || done || r.settings.leaderboard ? rows.slice(0, p ? 3 : 80) : [],
    me: p
      ? done || r.settings.leaderboard
        ? rows.find((x) => x.id === p.id)
        : { id: p.id, name: p.name, rank: 0, points: 0, correct: 0 }
      : undefined,
    question:
      r.status === "playing" && q
        ? p
          ? { ...q, hint: "", explanation: "" }
          : q
        : undefined,
    last: p?.last?.[i],
    log: p?.logs[i] ?? [],
    answered: !!a,
    feedback:
      p && a && r.settings.reveal
        ? { points: a.points, key: expected(q, p.logs[i] ?? []).join(", ") }
        : undefined,
    review:
      p && done && r.settings.reveal
        ? r.questions.map((q, j) => ({
            prompt: q.prompt,
            answer: p.answers[j]?.data.join(", ") ?? "Chưa nộp",
            key: p.answers[j] ? expected(q, p.logs[j] ?? []).join(", ") : "—",
          }))
        : undefined,
    ...(!p
      ? {
          invite: r.invite,
          code: r.code,
          stats: aggregate(r),
          questions: r.questions.map((q) => q.prompt),
          topics: r.questions.map((q) => q.config.lab),
          completion: r.players.filter(
            (p) => Object.keys(p.answers).length === r.questions.length,
          ).length,
        }
      : {}),
  };
}
export type RoomView = ReturnType<typeof view>;
