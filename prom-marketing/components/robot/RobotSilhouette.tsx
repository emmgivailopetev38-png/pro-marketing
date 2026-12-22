/* =====================================================================
   RobotSilhouette — хуманоиден силует в контражур: виждат се само
   ръбовете, визьорът и светлината в гърдите. Нарочно не е снимка —
   роботът още е „под покривалото" и това е цялата интрига.
   Чист SVG + CSS (без JS); при prefers-reduced-motion стои неподвижен.
   ===================================================================== */

export function RobotSilhouette({ id = "rs", className }: { id?: string; className?: string }) {
  const g = (name: string) => `${id}-${name}`;
  return (
    <svg
      viewBox="0 0 320 400"
      className={className}
      role="img"
      aria-label="Силует на хуманоиден робот — скоро"
    >
      <defs>
        <radialGradient id={g("back")} cx="50%" cy="38%" r="58%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        {/* 22.12.2026: зелената гама на сайта; светлината идва отгоре вляво */}
        <linearGradient id={g("body")} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#3f9a63" />
          <stop offset="0.45" stopColor="#1b6a3d" />
          <stop offset="1" stopColor="#0f3b22" />
        </linearGradient>
        <linearGradient id={g("rim")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#cdeccf" />
          <stop offset="0.5" stopColor="#cdeccf" stopOpacity="0.2" />
          <stop offset="1" stopColor="#cdeccf" stopOpacity="0.7" />
        </linearGradient>
        <linearGradient id={g("visor")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2e9e5b" />
          <stop offset="0.5" stopColor="#cdeccf" />
          <stop offset="1" stopColor="#2e9e5b" />
        </linearGradient>
        <linearGradient id={g("scan")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cdeccf" stopOpacity="0" />
          <stop offset="0.5" stopColor="#cdeccf" stopOpacity="0.4" />
          <stop offset="1" stopColor="#cdeccf" stopOpacity="0" />
        </linearGradient>
        <clipPath id={g("shape")}>
          <path d={HEAD} />
          <rect x="140" y="178" width="40" height="40" rx="6" />
          <path d={TORSO} />
        </clipPath>
      </defs>

      <rect width="320" height="400" fill={`url(#${g("back")})`} />

      {/* Тялото: шия, торс, глава */}
      <g fill={`url(#${g("body")})`} stroke={`url(#${g("rim")})`} strokeWidth="1.6">
        <rect x="140" y="178" width="40" height="40" rx="6" fill="#0f3b22" />
        <path d={TORSO} />
        <rect x="84" y="98" width="14" height="40" rx="7" />
        <rect x="222" y="98" width="14" height="40" rx="7" />
        <path d={HEAD} />
      </g>

      {/* Отблясък по главата и раменете: дава обем */}
      <path d="M112 74c10-15 28-23 48-23" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="6" strokeLinecap="round" />
      <path d="M52 268c6-9 16-15 30-21" fill="none" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="6" strokeLinecap="round" />

      {/* Детайли: ставите на шията, гръдната плоча, раменете */}
      <g fill="none" stroke="#cdeccf" strokeOpacity="0.5" strokeWidth="1.5">
        <path d="M144 192h32M144 202h32" />
        <path d="M104 262c16 12 34 18 56 18s40-6 56-18l-8 78c-14 10-30 15-48 15s-34-5-48-15z" />
        <path d="M80 258c-8 40-10 84-10 142M240 258c8 40 10 84 10 142" />
        <path d="M146 160h28" strokeLinecap="round" strokeWidth="3" />
      </g>

      {/* Визьорът и „погледът", който обикаля */}
      <rect x="106" y="100" width="108" height="32" rx="16" fill="#0a2817" />
      <rect x="113" y="107" width="94" height="18" rx="9" fill={`url(#${g("visor")})`} />
      <g className="rs-eye">
        <circle cx="132" cy="116" r="6.5" fill="#ffffff" />
      </g>

      {/* Ядрото в гърдите — пулсира */}
      <circle cx="160" cy="318" r="19" fill="#0a2817" stroke="#cdeccf" strokeOpacity="0.7" strokeWidth="1.5" />
      <circle className="rs-core" cx="160" cy="318" r="10" fill="#cdeccf" />

      {/* Сканиращата линия минава само по силуета */}
      <g clipPath={`url(#${g("shape")})`}>
        <rect className="rs-scan" x="0" y="-60" width="320" height="60" fill={`url(#${g("scan")})`} />
      </g>

      <style>{`
        .rs-eye { animation: rs-look 6s ease-in-out infinite; transform-box: view-box; }
        .rs-core { animation: rs-pulse 2.4s ease-in-out infinite; transform-origin: 160px 318px; transform-box: view-box; }
        .rs-scan { animation: rs-scan 4.8s linear infinite; transform-box: view-box; }
        @keyframes rs-look { 0%, 12% { transform: translateX(0); } 40%, 55% { transform: translateX(56px); } 80%, 100% { transform: translateX(0); } }
        @keyframes rs-pulse { 0%, 100% { opacity: 0.55; transform: scale(0.9); } 50% { opacity: 1; transform: scale(1.12); } }
        @keyframes rs-scan { 0% { transform: translateY(0); } 100% { transform: translateY(460px); } }
        @media (prefers-reduced-motion: reduce) {
          .rs-eye, .rs-core, .rs-scan { animation: none; }
          .rs-scan { opacity: 0; }
        }
      `}</style>
    </svg>
  );
}

const HEAD =
  "M160 40c-40 0-66 28-66 68v26c0 30 22 52 50 56h32c28-4 50-26 50-56v-26c0-40-26-68-66-68z";
const TORSO =
  "M132 214c-30 6-58 18-76 34-18 16-26 40-30 70l-8 82h284l-8-82c-4-30-12-54-30-70-18-16-46-28-76-34z";
