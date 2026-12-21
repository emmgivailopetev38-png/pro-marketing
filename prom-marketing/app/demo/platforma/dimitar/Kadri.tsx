import type { Scena } from "./danni";
import k from "./kadri.module.css";

/* Кадрите са нарисувани с SVG (без снимки и без заявки): море, планина, град, вила, къща за гости.
   Всичко важно е в средата, за да се вижда и във вертикалния кадър 9:16 (preserveAspectRatio slice). */

function More() {
  return (
    <>
      <rect width="100" height="100" fill="#ffd9a8" />
      <rect y="0" width="100" height="40" fill="#ffc98a" />
      <circle cx="64" cy="30" r="9" fill="#fff3d6" />
      <rect y="46" width="100" height="22" fill="#2d8fb3" />
      <path d="M0 50h100M0 56h100M0 62h100" stroke="#6cc0dc" strokeWidth="1" strokeDasharray="6 5" />
      <path d="M0 68 Q50 62 100 68 V100 H0Z" fill="#f3dcb2" />
      <rect x="30" y="46" width="30" height="22" fill="#fffaf1" />
      <path d="M27 47 L45 34 L63 47Z" fill="#c2462a" />
      <rect x="36" y="53" width="6" height="6" fill="#2d8fb3" />
      <rect x="48" y="53" width="6" height="6" fill="#2d8fb3" />
      <rect x="42" y="60" width="6" height="8" fill="#8a5a3c" />
      <path d="M70 80 L70 66" stroke="#5b3b2a" strokeWidth="1.2" />
      <path d="M61 68 Q70 58 79 68Z" fill="#e85d3f" />
    </>
  );
}

function Planina() {
  return (
    <>
      <rect width="100" height="100" fill="#cfe6f2" />
      <path d="M-5 62 L28 22 L55 62Z" fill="#6f8fa6" />
      <path d="M28 22 L20 32 L26 30 L30 34 L36 30Z" fill="#fff" />
      <path d="M30 62 L66 16 L105 62Z" fill="#4e6f87" />
      <path d="M66 16 L57 28 L63 26 L68 31 L74 26Z" fill="#fff" />
      <rect y="60" width="100" height="40" fill="#e9f1ec" />
      <rect x="32" y="50" width="36" height="28" fill="#fffaf1" />
      <rect x="32" y="46" width="36" height="5" fill="#0f5e6e" />
      {[37, 46, 55].map((x) => (
        <g key={x}>
          <rect x={x} y="55" width="6" height="5" fill="#f2b84b" />
          <rect x={x} y="65" width="6" height="5" fill="#f2b84b" />
        </g>
      ))}
      <path d="M14 80 L20 62 L26 80Z M76 82 L82 64 L88 82Z" fill="#2f5d4b" />
    </>
  );
}

function Grad() {
  const kashti = [
    { x: 14, c: "#e9a23b", h: 30 },
    { x: 38, c: "#3c7fa8", h: 36 },
    { x: 62, c: "#c2462a", h: 32 },
  ];
  return (
    <>
      <rect width="100" height="100" fill="#f6e6c8" />
      <rect y="78" width="100" height="22" fill="#b9a58a" />
      <path d="M0 84h100M0 91h100" stroke="#a08c70" strokeWidth="1" strokeDasharray="3 3" />
      {kashti.map((h) => (
        <g key={h.x}>
          <rect x={h.x} y={78 - h.h} width="24" height={h.h - 14} fill={h.c} />
          <rect x={h.x - 3} y={78 - 16} width="30" height="16" fill="#fffaf1" />
          <path d={`M${h.x - 4} ${78 - h.h} L${h.x + 12} ${70 - h.h} L${h.x + 28} ${78 - h.h}Z`} fill="#7a3b25" />
          <rect x={h.x + 4} y={83 - h.h} width="5" height="6" fill="#fffaf1" />
          <rect x={h.x + 15} y={83 - h.h} width="5" height="6" fill="#fffaf1" />
          <rect x={h.x + 9} y="68" width="6" height="10" fill="#6b4a33" />
        </g>
      ))}
    </>
  );
}

function Vila() {
  return (
    <>
      <rect width="100" height="100" fill="#26344d" />
      <circle cx="72" cy="20" r="5" fill="#fff3d6" />
      <rect y="70" width="100" height="30" fill="#e8eef4" />
      <path d="M2 74 L10 46 L18 74Z M80 74 L89 42 L98 74Z M12 76 L18 56 L24 76Z" fill="#1f4a3c" />
      <rect x="32" y="50" width="36" height="26" fill="#8a5a3c" />
      <path d="M27 52 L50 32 L73 52Z" fill="#5b3b2a" />
      <rect x="58" y="34" width="5" height="10" fill="#5b3b2a" />
      <path d="M60 32 q-3 -5 1 -9 q4 -4 0 -9" stroke="#c9d3df" strokeWidth="1.4" fill="none" />
      <rect x="37" y="56" width="9" height="8" fill="#ffcf5c" />
      <rect x="54" y="56" width="9" height="8" fill="#ffcf5c" />
      <rect x="46" y="64" width="8" height="12" fill="#3d2618" />
    </>
  );
}

function Kashta() {
  return (
    <>
      <rect width="100" height="100" fill="#e4eef0" />
      <path d="M0 58 Q30 34 60 44 T100 40 V100 H0Z" fill="#9db78a" />
      <rect x="56" y="22" width="9" height="22" fill="#b79b78" />
      <path d="M54 22 h13 v-3 h-2 v2 h-2 v-2 h-2 v2 h-2 v-2 h-2 v2 h-1Z" fill="#b79b78" />
      <path d="M40 44 h40 v6 h-40Z" fill="#b79b78" />
      <path d="M0 82 Q50 72 100 84 V100 H0Z" fill="#4f8fa0" />
      {[
        { x: 14, y: 58 },
        { x: 30, y: 62 },
        { x: 46, y: 60 },
      ].map((h) => (
        <g key={h.x}>
          <rect x={h.x} y={h.y} width="14" height="12" fill="#fffaf1" />
          <path d={`M${h.x - 2} ${h.y} L${h.x + 7} ${h.y - 7} L${h.x + 16} ${h.y}Z`} fill="#c2462a" />
          <rect x={h.x + 4} y={h.y + 4} width="5" height="4" fill="#6b4a33" />
        </g>
      ))}
    </>
  );
}

function Basein() {
  return (
    <g>
      <rect x="14" y="80" width="72" height="16" rx="4" fill="#5bc6e8" stroke="#fffaf1" strokeWidth="2" />
      <path d="M20 86 q5 -3 10 0 t10 0 t10 0 t10 0 t10 0 t10 0" stroke="#e8f8fd" strokeWidth="1.2" fill="none" />
      <path d="M80 80 v-8 M84 80 v-8 M80 74 h4" stroke="#c9d3df" strokeWidth="1" />
    </g>
  );
}

const SCENI: Record<Scena, () => React.JSX.Element> = { more: More, planina: Planina, grad: Grad, vila: Vila, kashta: Kashta };

export function Kadar({ scena, format, basein }: { scena: Scena; format: "kvadrat" | "vertikal"; basein?: boolean }) {
  const S = SCENI[scena];
  return (
    <div className={`${k.kadar} ${format === "vertikal" ? k.vertikal : k.kvadrat}`}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        <S />
        {basein ? <Basein /> : null}
      </svg>
    </div>
  );
}
