import { hands, sectorAngle, type Trial, type Config } from "@/lib/simulation";
export function Die({ value }: { value: number }) {
  const order =
    [
      [],
      [4],
      [0, 8],
      [0, 4, 8],
      [0, 2, 6, 8],
      [0, 2, 4, 6, 8],
      [0, 2, 3, 5, 6, 8],
    ][value] || [];
  return (
    <span className="die" role="img" aria-label={value + " chấm"}>
      {Array.from({ length: 9 }, (_, i) => (
        <i key={i} className={order.includes(i) ? "pip" : ""} />
      ))}
    </span>
  );
}
const faces3d = [
  {value:1, axis:"rotateY(0deg)", inverse:"rotateY(0deg)"},
  {value:2, axis:"rotateY(90deg)", inverse:"rotateY(-90deg)"},
  {value:3, axis:"rotateX(90deg)", inverse:"rotateX(-90deg)"},
  {value:4, axis:"rotateX(-90deg)", inverse:"rotateX(90deg)"},
  {value:5, axis:"rotateY(-90deg)", inverse:"rotateY(90deg)"},
  {value:6, axis:"rotateY(180deg)", inverse:"rotateY(-180deg)"}
];
function SolidDie({value}:{value:number}) {
  return <span className="cube-view" role="img" aria-label={value+" chấm"}>
    <span className="cube-flight" aria-hidden="true"><span className="cube-body" style={{transform:faces3d.find(f=>f.value===value)?.inverse}}>
      {faces3d.map(f=><span className="cube-side" key={f.value} style={{transform:f.axis+" translateZ(34px)"}}><Die value={f.value}/></span>)}
    </span></span>
  </span>;
}
function Hand({ value }: { value: number }) {
  const paths = [
    "M22 49Q12 41 14 30L16 20Q17 14 22 17Q24 9 30 14Q34 8 40 15Q47 10 50 21L51 29Q61 19 64 28Q65 32 57 42L48 55V64H24Z",
    "M24 50Q15 41 10 30Q10 23 16 26L24 34 20 10Q21 4 26 7L32 28 32 7Q35 1 39 7L41 27 45 9Q49 4 53 10L50 30 56 17Q61 12 64 18L58 41Q57 47 49 54V64H25Z",
    "M22 50Q17 45 16 34Q15 25 23 29L26 32 18 9Q18 3 23 5L35 27 41 6Q45 1 49 7L44 31Q49 25 53 30Q59 25 62 32L58 44 50 55V64H25Z",
  ];
  return (
    <svg
      width="82"
      height="80"
      viewBox="0 0 76 72"
      role="img"
      aria-label={hands[value]}
    >
      <path
        d={paths[value]}
        stroke="#406295"
        fill="#ccdef6"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export function Model({
  c,
  last,
  sequence = 0,
}: {
  c: Config;
  last?: Trial;
  sequence?: number;
}) {
  if (c.lab === "dice")
    return (
      <div key={sequence} className={last ? "pieces casting-dice" : "pieces"}>
        {(last?.faces || Array(c.pair ? 2 : 1).fill("1")).map((v, i) => (
          <SolidDie value={+v} key={i} />
        ))}
      </div>
    );
  if (c.lab === "coin")
    return (
      <div key={sequence} className={last ? "pieces tossing-coins" : "pieces"}>
        {(last?.faces || Array(c.pair ? 2 : 1).fill("Ngửa")).map((v, i) => (
          <span key={i} className="coin-view" role="img" aria-label={v}><span className="coin-flight" aria-hidden="true"><span className="coin-body" style={{transform:v==="Ngửa"?"rotateX(0deg)":"rotateX(180deg)"}}><span className="coinface coin-head">Ngửa</span><span className="coinface coin-tail">Sấp</span></span></span></span>
        ))}
      </div>
    );
  if (c.lab === "spinner") {
    const sum = c.sectors.reduce((n, s) => n + s.weight, 0);
    const bg = c.sectors.map((s, i) => {
      const middle = sectorAngle(c.sectors, i),
        half = (180 * s.weight) / sum;
      return s.color + " " + (middle - half) + "deg " + (middle + half) + "deg";
    });
    const stop = last ? 360 - sectorAngle(c.sectors, last.index) : 0;
    return (
      <div className="wheelwrap">
        <i key={sequence} className={last ? "wheel-click" : undefined} />
        <div
          className="wheel"
          style={{
            background: "conic-gradient(" + bg.join(",") + ")",
            transform: "rotate(" + (sequence * 720 + stop) + "deg)",
          }}
        >
          {c.sectors.map((s, i) => (
            <b
              key={i}
              style={{
                transform:
                  "rotate(" +
                  sectorAngle(c.sectors, i) +
                  "deg) translateY(-68px) rotate(-" +
                  sectorAngle(c.sectors, i) +
                  "deg)",
              }}
            >
              {s.label}
            </b>
          ))}
        </div>
      </div>
    );
  }
  if (c.lab === "doors")
    return (
      <div className="pieces">
        {c.sectors.map((_, i) => (
          <span key={i} className={"door " + (c.choice === i ? "chosen" : "")}>
            {last && last.index === i ? <><span>{last.value}</span><i key={sequence} className="swing-door" aria-hidden="true">{i + 1}</i></> : i + 1}
          </span>
        ))}
      </div>
    );
  if (c.lab === "rps")
    return (
      <div key={sequence} className={last ? "pieces hand-beat" : "pieces"}>
        <figure>
          <Hand value={c.choice} />
          <figcaption>{hands[c.choice]} · Bạn</figcaption>
        </figure>
        <strong>×</strong>
        <figure>
          <span>{last ? <Hand value={last.index} /> : <strong>?</strong>}</span>
          <figcaption>{last?.faces[1] || "?"} · Máy</figcaption>
        </figure>
      </div>
    );
  return (
    <div className="pieces">
      <div key={sequence} className={sequence ? "bag shaking-bag" : "bag"} aria-label="Thành phần túi bóng">
        {c.sectors.map((s, i) => (
          <span key={i} style={{ background: s.color }}>
            {s.weight}
          </span>
        ))}
      </div>
      {last && (
        <span
          key={sequence} className="drawn drawn-ball"
          style={{ background: c.sectors[last.index].color }}
        >
          {last.value}
        </span>
      )}
    </div>
  );
}
