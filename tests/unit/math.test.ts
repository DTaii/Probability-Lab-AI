import { describe, it, expect } from "vitest";
import {
  defaults,
  trial,
  outcomes,
  matches,
  frequency,
  probability,
  ratio,
  sectorAngle,
  sectorAt,
  names,
  type Lab,
} from "../../src/lib/simulation";
import {
  bank,
  makeQuestion,
  grade,
  expected,
  needsTrials,
} from "../../src/lib/questions";
describe("Mô phỏng", () => {
  for (const lab of Object.keys(names) as Lab[])
    it(lab + " giữ miền kết quả", () => {
      for (const pair of [false, true]) {
        const c = { ...defaults(lab), pair };
        const log = Array.from({ length: 1000 }, () => trial(c));
        expect(log.every((t) => outcomes(c).includes(t.value))).toBe(true);
        expect(
          Object.values(frequency(log.map((x) => x.value))).reduce(
            (a, b) => a + b,
            0,
          ),
        ).toBe(1000);
        if (lab === "dice")
          expect(
            log.every((t) => t.faces.every((v) => +v >= 1 && +v <= 6)),
          ).toBe(true);
      }
    });
  it("trọng số, vị trí dừng và lấy có hoàn lại", () => {
    const c = defaults("balls");
    c.sectors[0].weight = 8;
    const before = JSON.stringify(c);
    const values = Array.from(
      { length: 100 },
      (_, i) => trial(c, () => i / 100).value,
    );
    expect(frequency(values)).toEqual({ Đỏ: 80, Xanh: 10, Vàng: 10 });
    expect(JSON.stringify(c)).toBe(before);
    c.sectors.forEach((_, i) =>
      expect(sectorAt(c.sectors, sectorAngle(c.sectors, i) / 360)).toBe(i),
    );
  });
  it("không điều chỉnh chuỗi ngẫu nhiên theo tỉ lệ đích", () =>
    expect(
      Array.from(
        { length: 1000 },
        () => trial(defaults("coin"), () => 0).value,
      ),
    ).toEqual(Array(1000).fill("Ngửa")));
  it("sự kiện và xác suất", () => {
    expect(
      ["1", "2", "3", "4", "5", "6"].filter((x) => matches(x, "nguyên tố", "")),
    ).toEqual(["2", "3", "5"]);
    expect(matches("3", "thuộc", "1, 3")).toBe(true);
    expect(probability(0, 0)).toBeNull();
    for (let k = 0; k <= 100; k++)
      expect(probability(k, 100)).toBeCloseTo(k / 100);
  });
  it("chấp nhận giá trị phân số và phần trăm tương đương", () => {
    const q = makeQuestion(defaults("coin"), "probability", 3),
      log = ["Ngửa", "Sấp", "Sấp"];
    for (const answer of ["1/3", "2/6", "33,33%", "0.3333"])
      expect(grade(q, log, [answer])).toBe(100);
    expect(grade(q, log, ["50%"])).toBe(0);
    expect(grade(q, ["Ngửa", "Ngửa", "Sấp"], ["2/3"])).toBe(100);
    expect(() => grade(q, log.slice(1), ["1/2"])).toThrow();
    expect(ratio("abc")).toBeNaN();
  });
  it("điểm từng phần", () => {
    const q = makeQuestion(defaults("coin"), "table", 2);
    expect(grade(q, ["Ngửa", "Sấp"], ["1", "0"])).toBe(50);
  });
  it("mọi bài có đáp án khả dụng", () => {
    const qs = bank();
    expect(qs.length).toBeGreaterThanOrEqual(40);
    expect(new Set(qs.map((q) => q.id)).size).toBe(qs.length);
    for (const q of qs) {
      const log = needsTrials(q)
        ? Array.from({ length: q.n }, () => trial(q.config).value)
        : [];
      expect(grade(q, log, expected(q, log))).toBe(100);
    }
  });
});
