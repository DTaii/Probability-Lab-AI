import {
  defaults,
  matches,
  names,
  outcomes,
  ratio,
  type Lab,
  type Config,
} from "./simulation";
export const modes = [
  "select",
  "event",
  "count",
  "probability",
  "table",
  "compare",
  "error",
  "adjust",
  "possible",
  "impossible",
  "classify",
] as const;
export type Mode = (typeof modes)[number];
export type Question = {
  id: string;
  config: Config;
  mode: Mode;
  op: "=" | "chẵn" | "lẻ" | "nguyên tố" | ">" | "<" | "khác" | "thuộc";
  target: string;
  n: number;
  prompt: string;
  hint: string;
  explanation: string;
  level: string;
  topic: string;
};
export type EventRule = Pick<Question, "op" | "target">;
export function makeQuestion(
  config: Config,
  mode: Mode,
  n: number,
  index = 0,
  rule?: EventRule,
): Question {
  const values = outcomes(config),
    dice = config.lab === "dice",
    op =
      rule?.op ??
      (dice ? (["chẵn", "lẻ", "nguyên tố", ">"] as const)[index % 4] : "=");
  const target = rule?.target ?? (dice ? "4" : values[index % values.length]);
  const event =
    op === "="
      ? "kết quả là " + target
      : op === ">"
        ? "số chấm lớn hơn " + target
        : op === "<"
          ? "số chấm nhỏ hơn " + target
          : op === "thuộc"
            ? "kết quả thuộc tập " + target
            : op === "khác"
              ? "kết quả khác " + target
              : "số chấm là số " + op;
  const prompts = {
    possible: "Chọn tất cả kết quả có thể xuất hiện với mô hình đã cho.",
    impossible: "Chọn kết quả không thể xuất hiện với mô hình đã cho.",
    classify: "Phân loại từng kết quả theo sự kiện “" + event + "”.",
    select: "Chọn tất cả kết quả thỏa mãn sự kiện “" + event + "”.",
    event: "Thực hiện một lượt. Sự kiện “" + event + "” có xảy ra?",
    count: "Thực hiện " + n + " lượt. Đếm số lần " + event + ".",
    probability:
      "Thực hiện " +
      n +
      " lượt. Tính xác suất thực nghiệm của sự kiện “" +
      event +
      "”.",
    table:
      "Thực hiện " +
      n +
      " lượt và điền bảng số lần xuất hiện của từng kết quả.",
    compare:
      "Hai nhóm thực hiện lần lượt 10 và 20 lượt. So sánh tỉ lệ xảy ra sự kiện “" +
      event +
      "”.",
    error:
      "Một bạn tính xác suất bằng tổng số lượt chia số lượt xảy ra sự kiện. Hãy tính lại từ nhật ký bên dưới cho sự kiện “" +
      event +
      "”.",
    adjust:
      "Điều chỉnh số bóng màu đầu tiên để màu này chiếm một nửa tổng số bóng trong túi.",
  };
  return {
    id: config.lab + "-" + mode + "-" + index,
    config,
    mode,
    op,
    target,
    n: mode === "event" ? 1 : mode === "compare" ? 30 : n,
    prompt: prompts[mode],
    hint:
      mode === "adjust"
        ? "So sánh số bóng màu đầu với tổng các màu còn lại."
        : "Đánh dấu các kết quả thỏa mãn sự kiện rồi đếm.",
    explanation:
      mode === "table"
        ? "Tổng các ô phải bằng số lượt thử."
        : mode === "adjust"
          ? "Hai nhóm cần có số bóng bằng nhau."
          : "Đếm số lượt thỏa mãn trong chính nhật ký của em. Khi tính tỉ lệ, chia cho tổng số lượt.",
    level: ["Nhận biết", "Thông hiểu", "Vận dụng"][
      ["select", "event"].includes(mode)
        ? 0
        : ["table", "count"].includes(mode)
          ? 1
          : 2
    ],
    topic: names[config.lab],
  };
}
export function bank() {
  const base = (Object.keys(names) as Lab[]).flatMap((lab, i) =>
    modes
      .filter((m) => m !== "adjust" || lab === "balls")
      .map((mode, j) =>
        makeQuestion(defaults(lab), mode, [10, 12, 15, 20][(i + j) % 4], i + j),
      ),
  );
  const pair = { ...defaults("dice"), pair: true },
    coins = { ...defaults("coin"), pair: true },
    wheel = defaults("spinner");
  wheel.sectors = ["Cá", "Chim", "Cá", "Thỏ"].map((label, i) => ({
    ...wheel.sectors[i],
    label,
    weight: i === 1 ? 2 : 1,
  }));
  return [
    ...base,
    makeQuestion(pair, "select", 1, 100, { op: ">", target: "7" }),
    makeQuestion(pair, "table", 20, 101),
    makeQuestion(pair, "probability", 50, 102, {
      op: "thuộc",
      target: "5, 7, 11",
    }),
    makeQuestion(coins, "event", 1, 103, { op: "=", target: "Ngửa · Ngửa" }),
    makeQuestion(coins, "compare", 30, 104, { op: "=", target: "Sấp · Sấp" }),
    makeQuestion(wheel, "count", 20, 105, { op: "khác", target: "Cá" }),
    makeQuestion(wheel, "classify", 10, 106, {
      op: "thuộc",
      target: "Chim, Thỏ",
    }),
  ];
}
export function expected(q: Question, log: string[]): string[] {
  const hit = (v: string) => matches(v, q.op, q.target),
    h = log.filter(hit).length;
  switch (q.mode) {
    case "possible":
      return outcomes(q.config);
    case "impossible":
      return [outside(q.config)];
    case "classify":
      return outcomes(q.config).map((v) => (hit(v) ? "Có" : "Không"));
    case "select":
      return outcomes(q.config).filter(hit);
    case "event":
      return [h ? "Có" : "Không"];
    case "count":
      return [String(h)];
    case "table":
      return outcomes(q.config).map((x) =>
        String(log.filter((v) => v === x).length),
      );
    case "adjust":
      return [
        String(q.config.sectors.slice(1).reduce((s, x) => s + x.weight, 0)),
      ];
    case "compare": {
      const a = log.slice(0, 10).filter(hit).length * 2,
        b = log.slice(10).filter(hit).length;
      return [a === b ? "Bằng nhau" : a > b ? "Nhóm 1" : "Nhóm 2"];
    }
    default:
      return [String(h / log.length)];
  }
}
export function outside(c: Config) {
  let value =
    c.lab === "dice" ? "0" : c.lab === "coin" ? "Cạnh đồng xu" : "Kết quả khác";
  while (outcomes(c).includes(value)) value += "?";
  return value;
}
export const needsTrials = (q: Question) =>
  !["select", "adjust", "possible", "impossible", "classify"].includes(q.mode);
export function grade(q: Question, log: string[], answer: string[]) {
  if (needsTrials(q) && log.length !== q.n)
    throw Error("Cần hoàn tất thí nghiệm.");
  const key = expected(q, log);
  if (["select", "possible", "impossible"].includes(q.mode)) {
    const set = new Set(answer);
    return Math.round(
      (100 *
        Math.max(
          0,
          key.filter((k) => set.has(k)).length -
            [...set].filter((k) => !key.includes(k)).length,
        )) /
        key.length,
    );
  }
  if (q.mode === "table" || q.mode === "classify")
    return Math.round(
      (100 * key.filter((v, i) => answer[i]?.trim() === v).length) / key.length,
    );
  if (["probability", "error"].includes(q.mode)) {
    const value = ratio(answer[0] ?? "");
    return value >= 0 &&
      value <= 1 &&
      Math.abs(value - Number(key[0])) <= 0.000051
      ? 100
      : 0;
  }
  return answer.length === 1 && answer[0].trim() === key[0] ? 100 : 0;
}
