/* =====================================================================
   NeuralCoreLite — леката SVG решетка на „ядрото" (без нито байт three).

   Изнесена от NeuralCore.tsx на 20.12.2026, за да остане всеки файл малък.
   Рисува се и на сървъра (детерминистична геометрия, закръглена до 4 знака),
   затова е в първия HTML и няма „изскачане". На телефон това Е ядрото; на
   настолен браузър е подложката, върху която после кросфейдва WebGL-ът.

   20.12.2026 — импулси по синапсите: върху няколко линии тича къса светла
   черта (stroke-dasharray + pathLength), като сигнал по нерв. Само на
   ~1 от 7 линии, за да не анимира телефонът стотици елементи.
   ===================================================================== */

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function lerpHex(a: string, b: string, t: number): string {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

interface LiteNode { sx: number; sy: number; z: number; color: string }
interface LiteLine { x1: number; y1: number; x2: number; y2: number; o: number; front: number }

/**
 * Закръгляне до 4 знака. Сървърът (Node) и браузърът смятат sin/cos/sqrt с
 * разлика в последния бит — без закръгляне React се оплаква при хидратацията.
 */
const r4 = (v: number) => Math.round(v * 10_000) / 10_000;

/** Fibonacci сфера, проектирана в 100×100 SVG. */
export function buildLiteGeometry(nodeCount: number, colorA: string, colorB: string) {
  const N = Math.min(Math.max(Math.round(nodeCount * 0.4), 56), 84);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const R = 43;
  const raw: { x: number; y: number; z: number }[] = [];
  const nodes: LiteNode[] = [];
  for (let i = 0; i < N; i++) {
    const y = r4(1 - (i / (N - 1)) * 2);
    const rr = Math.sqrt(Math.max(0, 1 - y * y));
    const t = golden * i;
    const x = r4(Math.cos(t) * rr);
    const z = r4(Math.sin(t) * rr);
    raw.push({ x, y, z });
    nodes.push({ sx: r4(50 + x * R), sy: r4(50 - y * R), z, color: lerpHex(colorA, colorB, (y + 1) / 2) });
  }
  const lines: LiteLine[] = [];
  const thr = 0.22;
  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) {
      const dx = raw[i].x - raw[j].x;
      const dy = raw[i].y - raw[j].y;
      const dz = raw[i].z - raw[j].z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < thr) {
        const front = (raw[i].z + raw[j].z) / 2;
        lines.push({
          x1: nodes[i].sx, y1: nodes[i].sy, x2: nodes[j].sx, y2: nodes[j].sy,
          o: r4(0.18 * (1 - d2 / thr) * (0.4 + 0.6 * ((front + 1) / 2))),
          front,
        });
      }
    }
  }
  const order = nodes.map((n, idx) => ({ n, idx })).sort((a, b) => a.n.z - b.n.z);
  return { lines, order };
}

export type LiteGeometry = ReturnType<typeof buildLiteGeometry>;

export function LiteLattice({
  uid,
  geo,
  colorA,
  colorB,
  lineColor,
  pulseColor,
  lineBoost = 1,
  animate,
}: {
  uid: string;
  geo: LiteGeometry;
  colorA: string;
  colorB: string;
  lineColor: string;
  /** Цветът на импулсите по синапсите. Без него — без импулси. */
  pulseColor?: string;
  /** Множител за плътността на линиите (на светъл фон трябват по-плътни). */
  lineBoost?: number;
  animate: boolean;
}) {
  return (
    <>
      <style>{`
        @keyframes ncAlive_${uid} {
          0%   { transform: rotate(0deg)   scale(0.99); }
          50%  { transform: rotate(180deg) scale(1.025); }
          100% { transform: rotate(360deg) scale(0.99); }
        }
        @keyframes ncFire_${uid} {
          0%, 68%, 100% { opacity: 0.3; }
          14%           { opacity: 1; }
        }
        @keyframes ncSyn_${uid} {
          0%, 72%, 100% { stroke-opacity: 0.05; }
          22%           { stroke-opacity: 0.85; }
        }
        @keyframes ncPulse_${uid} {
          0%   { stroke-dashoffset: 112; opacity: 0; }
          10%  { opacity: 1; }
          70%  { stroke-dashoffset: 0; opacity: 1; }
          80%, 100% { stroke-dashoffset: 0; opacity: 0; }
        }
      `}</style>
      {/* Сиянието е ОТДЕЛЕН статичен слой (размазване върху въртящ се SVG
          се преизчислява на всеки кадър). */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-[14%] rounded-full"
        style={{
          background: `radial-gradient(circle, ${colorA}66 0%, ${colorB}40 38%, transparent 70%)`,
          filter: "blur(18px)",
          transform: "translateZ(0)",
        }}
      />
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid meet"
        className="relative h-full w-full overflow-visible"
        style={{
          transformOrigin: "center",
          willChange: animate ? "transform" : undefined,
          animation: animate ? `ncAlive_${uid} 22s ease-in-out infinite` : undefined,
        }}
      >
        <defs>
          <radialGradient id={`ncGlow_${uid}`} cx="50%" cy="46%" r="56%">
            <stop offset="0%" stopColor={colorA} stopOpacity="0.5" />
            <stop offset="36%" stopColor={colorB} stopOpacity="0.24" />
            <stop offset="100%" stopColor={colorB} stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="50" cy="48" r="43" fill={`url(#ncGlow_${uid})`} />

        {/* synapse lines — светят само някои */}
        <g stroke={lineColor} strokeLinecap="round">
          {geo.lines.map((l, i) => {
            const fires = animate && i % 12 === 0;
            return (
              <line
                key={i}
                x1={l.x1}
                y1={l.y1}
                x2={l.x2}
                y2={l.y2}
                strokeWidth="0.25"
                strokeOpacity={Math.min(1, r4(l.o * lineBoost))}
                style={fires ? { animation: `ncSyn_${uid} ${3 + (i % 5) * 0.6}s ease-in-out ${(i % 9) * 0.5}s infinite` } : undefined}
              />
            );
          })}
        </g>

        {/* импулсите: къса светла черта тича по предните синапси */}
        {pulseColor && animate && (
          <g stroke={pulseColor} strokeLinecap="round" fill="none">
            {geo.lines
              .filter((l, i) => l.front > -0.1 && i % 7 === 0)
              .slice(0, 14)
              .map((l, i) => (
                <line
                  key={i}
                  x1={l.x1}
                  y1={l.y1}
                  x2={l.x2}
                  y2={l.y2}
                  pathLength={100}
                  strokeWidth="0.7"
                  strokeDasharray="12 100"
                  style={{ animation: `ncPulse_${uid} ${2.4 + (i % 4) * 0.5}s cubic-bezier(.4,0,.2,1) ${(i % 7) * 0.45}s infinite` }}
                />
              ))}
          </g>
        )}

        {/* nodes painted back → front (front = larger, brighter, with a sheen) */}
        {geo.order.map(({ n, idx }, oi) => {
          const depth = (n.z + 1) / 2;
          const r = r4(0.55 + depth * 1.5);
          const fires = animate && oi % 6 === 0 && depth > 0.35;
          return (
            <g key={idx} opacity={r4(0.34 + depth * 0.66)}>
              <circle
                cx={n.sx}
                cy={n.sy}
                r={r}
                fill={n.color}
                style={fires ? { animation: `ncFire_${uid} ${2.6 + (oi % 6) * 0.5}s ease-in-out ${(oi % 11) * 0.4}s infinite` } : undefined}
              />
              {depth > 0.5 && <circle cx={r4(n.sx - r * 0.28)} cy={r4(n.sy - r * 0.28)} r={r4(r * 0.42)} fill="#ffffff" opacity={0.9} />}
            </g>
          );
        })}
      </svg>
    </>
  );
}
