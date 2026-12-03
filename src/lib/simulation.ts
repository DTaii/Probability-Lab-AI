export const names = {
  dice: "Xúc xắc",
  coin: "Đồng xu",
  spinner: "Vòng quay",
  balls: "Túi bóng",
  rps: "Oẳn tù tì",
  doors: "Ô cửa bí mật",
} as const;
export type Lab = keyof typeof names;
export type Sector = { label: string; weight: number; color: string };
export type Config = {
  lab: Lab;
  pair: boolean;
  sectors: Sector[];
  choice: number;
};
export const colors = [
  "#4474db",
  "#edac43",
  "#42a18d",
  "#b0a0dc",
  "#e7877f",
  "#7d9cca",
];
export function defaults(lab: Lab): Config {
  const labels =
    lab === "balls"
      ? ["Đỏ", "Xanh", "Vàng"]
      : lab === "doors"
        ? ["Ô tô", "Dê", "Dê"]
        : ["A", "B", "C", "D"];
  return {
    lab,
    pair: false,
    choice: 0,
    sectors: labels.map((label, i) => ({
      label,
      weight: 1,
      color: lab === "balls" ? ["#e77469", "#4474db", "#edac43"][i] : colors[i],
    })),
  };
}
export const hands = ["Búa", "Giấy", "Kéo"];
export function outcomes(c: Config): string[] {
  switch (c.lab) {
    case "dice":
      return Array.from({ length: c.pair ? 11 : 6 }, (_, i) =>
        String(i + (c.pair ? 2 : 1)),
      );
    case "coin":
      return c.pair
        ? ["Ngửa · Ngửa", "Ngửa · Sấp", "Sấp · Ngửa", "Sấp · Sấp"]
        : ["Ngửa", "Sấp"];
    case "rps":
      return ["Thắng", "Hòa", "Thua"];
    default:
      return [...new Set(c.sectors.map((s) => s.label))];
  }
}
export function sectorAt(s: Sector[], unit: number) {
  const total = s.reduce((n, x) => n + x.weight, 0);
  let cursor = 0;
  return Math.max(
    0,
    s.findIndex((x) => (cursor += x.weight) > unit * total),
  );
}
export function sectorAngle(s: Sector[], idx: number) {
  return (
    (360 *
      (s.slice(0, idx).reduce((n, x) => n + x.weight, 0) + s[idx].weight / 2)) /
    s.reduce((n, x) => n + x.weight, 0)
  );
}
export type Trial = { value: string; faces: string[]; index: number };
export function trial(c: Config, rng = Math.random): Trial {
  const draw = (n: number) => Math.floor(rng() * n);
  if (c.lab === "dice" || c.lab === "coin") {
    const faces = Array.from({ length: c.pair ? 2 : 1 }, () =>
      c.lab === "dice" ? String(1 + draw(6)) : ["Ngửa", "Sấp"][draw(2)],
    );
    return {
      faces,
      value:
        c.lab === "dice"
          ? String(faces.reduce((n, v) => n + Number(v), 0))
          : faces.join(" · "),
      index: 0,
    };
  }
  if (c.lab === "rps") {
    const other = draw(3);
    return {
      value: ["Hòa", "Thắng", "Thua"][(c.choice - other + 3) % 3],
      faces: [hands[c.choice], hands[other]],
      index: other,
    };
  }
  if (c.lab === "doors") {
    const doors = c.sectors.map((s) => s.label);
    for (let i = doors.length - 1; i > 0; i--) {
      const j = draw(i + 1);
      [doors[i], doors[j]] = [doors[j], doors[i]];
    }
    return {
      value: doors[c.choice],
      faces: [doors[c.choice]],
      index: c.choice,
    };
  }
  const index = sectorAt(c.sectors, rng());
  const value = c.sectors[index].label;
  return { value, faces: [value], index };
}
export function matches(v: string, op: string, target: string) {
  const n = Number(v);
  switch (op) {
    case "chẵn":
      return n % 2 === 0;
    case "lẻ":
      return n % 2 === 1;
    case "nguyên tố":
      return [2, 3, 5, 7, 11].includes(n);
    case ">":
      return n > Number(target);
    case "<":
      return n < Number(target);
    case "khác":
      return v !== target;
    case "thuộc":
      return target
        .split(",")
        .map((s) => s.trim())
        .includes(v);
    default:
      return v === target;
  }
}
export function frequency(values: string[]) {
  const counts: Record<string, number> = Object.create(null);
  for (const v of values) counts[v] = (counts[v] ?? 0) + 1;
  return counts;
}
export function probability(hits: number, total: number) {
  return total ? hits / total : null;
}
export function ratio(raw: string) {
  const s = raw.trim().replace(",", ".");
  if (!/^\d+(?:\.\d+)?(?:\/\d+|%)?$/.test(s)) return NaN;
  if (s.endsWith("%")) return Number(s.slice(0, -1)) / 100;
  const [a, b = "1"] = s.split("/");
  return Number(a) / Number(b);
}
