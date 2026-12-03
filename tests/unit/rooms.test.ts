import { expect, it } from "vitest";
import {
  join,
  control,
  interact,
  view,
  player,
  ranks,
} from "../../src/lib/server/rooms";
import type { Room } from "../../src/lib/server/store";
import { defaults } from "../../src/lib/simulation";
import { makeQuestion, expected } from "../../src/lib/questions";
function room(): Room {
  return {
    id: "r",
    code: "123456",
    owner: "t",
    invite: "i",
    expires: Date.now() + 60000,
    revision: 0,
    status: "waiting",
    start: 0,
    index: 0,
    locked: false,
    players: [],
    settings: {
      title: "A",
      seconds: 60,
      pace: "teacher",
      speed: false,
      reveal: false,
      leaderboard: false,
    },
    questions: [makeQuestion(defaults("coin"), "probability", 20)],
  };
}
it("40 phiên riêng, chấm theo nhật ký, đồng hạng và nộp lại", () => {
  const r = room();
  for (let i = 0; i < 40; i++) join(r, "Bạn " + i, "token" + i);
  control(r, "start", "", 0);
  for (let i = 0; i < 40; i++) {
    const k = "token" + i,
      p = player(r, k);
    interact(r, k, 0, "trial", []);
    const log = p.logs[0];
    interact(r, k, 0, "trial", []);
    expect(p.logs[0]).toEqual(log);
    interact(r, k, 0, "answer", expected(r.questions[0], log));
    interact(r, k, 0, "answer", ["0"]);
    expect(view(r, p).feedback).toBeUndefined();
    expect(view(r, p).board).toEqual([]);
  }
  expect(ranks(r).every((p) => p.rank === 1 && p.points === 100)).toBe(true);
  control(r, "finish", "", 0);
  expect(view(r, r.players[0]).board.length).toBe(3);
  expect(() => join(r, "Muộn", "k")).toThrow();
});
it("đóng phòng, khóa, deadline, quyền phiên và tự tiến độ", () => {
  const r = room();
  control(r, "lock", "", 0);
  expect(() => join(r, "Lan", "k")).toThrow();
  control(r, "lock", "", 0);
  join(r, "Lan", "k");
  expect(() => player(r, "khác")).toThrow();
  r.settings.pace = "self";
  control(r, "start", "", 0);
  r.players[0].start = 0;
  expect(() => interact(r, "k", 0, "answer", ["0"])).toThrow("hết giờ");
  interact(r, "k", 0, "advance", []);
  expect(r.status).toBe("finished");
  control(r, "close", "", 0);
  expect(() => join(r, "An", "t")).toThrow();
});
