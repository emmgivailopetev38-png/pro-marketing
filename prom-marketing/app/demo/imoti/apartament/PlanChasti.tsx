import type { Kota, Mebel } from "./tipove";
import st from "./interior.module.css";

/* Части на плана: мебелите (символи като на архитектурен чертеж) и котите. */

export const M = 100; // 1 см в SVG
export const GRAFIT = "#24272b";

function otpechatak(m: Mebel) {
  const naShir = m.lice === "N" || m.lice === "S";
  const w = (naShir ? m.sh : m.d) * M;
  const h = (naShir ? m.d : m.sh) * M;
  return { x: m.x * M - w / 2, y: m.y * M - h / 2, w, h };
}

// Линия на дълбочина `ot` от гърба на мебела (таблата на леглото, облегалката).
function otGarba(m: Mebel, ot: number) {
  const { x, y, w, h } = otpechatak(m);
  const o = ot * M;
  switch (m.lice) {
    case "N":
      return { x1: x, y1: y + h - o, x2: x + w, y2: y + h - o };
    case "S":
      return { x1: x, y1: y + o, x2: x + w, y2: y + o };
    case "E":
      return { x1: x + o, y1: y, x2: x + o, y2: y + h };
    case "W":
      return { x1: x + w - o, y1: y, x2: x + w - o, y2: y + h };
  }
}

export function MebelSvg({ m, fill }: { m: Mebel; fill: string }) {
  const { x, y, w, h } = otpechatak(m);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const obsht = {
    stroke: GRAFIT,
    strokeWidth: 1,
    vectorEffect: "non-scaling-stroke" as const,
  };
  const pravo = <rect x={x} y={y} width={w} height={h} fill={fill} {...obsht} />;

  switch (m.vid) {
    case "kilim":
      return (
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          fill={fill}
          fillOpacity={0.55}
          stroke={GRAFIT}
          strokeOpacity={0.35}
          strokeDasharray="4 3"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      );
    case "kuhnyaGoren":
      return (
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          fill="none"
          strokeDasharray="5 4"
          {...obsht}
        />
      );
    case "boiler":
    case "rastenie":
    case "lampaPodova":
      return (
        <circle
          cx={cx}
          cy={cy}
          r={Math.min(w, h) / 2}
          fill={m.vid === "boiler" ? "none" : fill}
          strokeDasharray={m.vid === "boiler" ? "5 4" : undefined}
          {...obsht}
        />
      );
    case "toaletna":
      return (
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={Math.min(w, h) * 0.45}
          fill={fill}
          {...obsht}
        />
      );
    case "mivkaBanya":
    case "peralnya":
      return (
        <g>
          {pravo}
          {m.vid === "peralnya" ? (
            <circle cx={cx} cy={cy} r={Math.min(w, h) * 0.32} fill="none" {...obsht} />
          ) : (
            <ellipse cx={cx} cy={cy} rx={w * 0.34} ry={h * 0.3} fill="#fff" {...obsht} />
          )}
        </g>
      );
    case "dush":
      return (
        <g>
          {pravo}
          <path d={`M${x} ${y}L${x + w} ${y + h}M${x + w} ${y}L${x} ${y + h}`} fill="none" {...obsht} strokeOpacity={0.5} />
        </g>
      );
    case "kupichki":
      return (
        <g>
          <circle cx={cx - w / 4} cy={cy} r={Math.min(w / 4, h / 2) * 0.9} fill={fill} {...obsht} />
          <circle cx={cx + w / 4} cy={cy} r={Math.min(w / 4, h / 2) * 0.9} fill={fill} {...obsht} />
        </g>
      );
    case "leglo":
    case "detskoLeglo":
    case "divan": {
      const l = otGarba(m, m.vid === "divan" ? 0.2 : 0.35);
      return (
        <g>
          {pravo}
          <line {...l} {...obsht} strokeOpacity={0.6} />
        </g>
      );
    }
    case "kuhnyaDolen":
      if (m.podvid === "kotlon") {
        const r = Math.min(w, h) * 0.13;
        return (
          <g>
            {pravo}
            {[
              [-1, -1],
              [1, -1],
              [-1, 1],
              [1, 1],
            ].map(([a, b]) => (
              <circle key={`${a}${b}`} cx={cx + a * w * 0.22} cy={cy + b * h * 0.22} r={r} fill="none" {...obsht} />
            ))}
          </g>
        );
      }
      if (m.podvid === "mivka") {
        return (
          <g>
            {pravo}
            <rect x={cx - w * 0.3} y={cy - h * 0.28} width={w * 0.6} height={h * 0.56} rx={6} fill="#fff" {...obsht} />
          </g>
        );
      }
      return pravo;
    default:
      return pravo;
  }
}

export function KotaSvg({ k, fs, cvyat }: { k: Kota; fs: number; cvyat: string }) {
  const ax = k.a[0] * M;
  const ay = k.a[1] * M;
  const bx = k.b[0] * M;
  const by = k.b[1] * M;
  const dx = bx - ax;
  const dy = by - ay;
  const d = Math.hypot(dx, dy) || 1;
  const nx = -dy / d;
  const ny = dx / d;
  let ugal = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (ugal > 90) ugal -= 180;
  if (ugal <= -90) ugal += 180;
  const t = fs * 0.32;
  const cherta = (px: number, py: number) =>
    `M${px - t} ${py + t}L${px + t} ${py - t}`;
  const tx = (ax + bx) / 2 + nx * -fs * 0.42;
  const ty = (ay + by) / 2 + ny * -fs * 0.42;
  return (
    <g>
      <path
        d={`M${ax} ${ay}L${bx} ${by}${cherta(ax, ay)}${cherta(bx, by)}`}
        stroke={cvyat}
        strokeWidth={1.3}
        vectorEffect="non-scaling-stroke"
        fill="none"
      />
      <text
        x={tx}
        y={ty}
        fontSize={fs * 0.82}
        fill={cvyat}
        textAnchor="middle"
        dominantBaseline="central"
        transform={`rotate(${ugal} ${tx} ${ty})`}
        className={st.planKota}
      >
        {k.tekst}
      </text>
    </g>
  );
}
