import type { ReactNode } from "react";
import type { Biznes, Scena } from "./danni";
import s from "./snimki.module.css";

/* Примерните „снимки“: нарисувани сцени в SVG (без файлове, без AI картинки),
   и твоят основен дизайн върху тях. В системата влизат истинските ти снимки. */

const reshetka = (x0: number, y0: number, x1: number, y1: number, k: number) => {
  let d = "";
  for (let x = x0 + k; x < x1; x += k) d += `M${x} ${y0}V${y1}`;
  for (let y = y0 + k; y < y1; y += k) d += `M${x0} ${y}H${x1}`;
  return d;
};

const SCENI: Record<Scena, ReactNode> = {
  banya: (
    <>
      <rect width="160" height="120" fill="#dfe8ec" />
      <path d={reshetka(0, 0, 160, 86, 14)} stroke="#c3d0d6" strokeWidth="1" />
      <rect y="86" width="160" height="34" fill="#5d6c74" />
      <path d={reshetka(0, 86, 160, 120, 17)} stroke="#4b5960" strokeWidth="1" />
      <rect x="98" y="14" width="52" height="72" fill="#bfe1ec" opacity=".55" stroke="#93adb6" />
      <path d="M124 14v8" stroke="#7d8a90" strokeWidth="2" />
      <ellipse cx="124" cy="25" rx="8" ry="3" fill="#7d8a90" />
      <rect x="20" y="26" width="34" height="26" rx="3" fill="#cfe7ef" stroke="#93adb6" />
      <rect x="14" y="60" width="46" height="26" rx="2" fill="#f7f4ee" />
      <rect x="22" y="56" width="30" height="6" rx="3" fill="#fff" stroke="#c9c2b6" />
      <rect x="70" y="40" width="10" height="28" rx="2" fill="#e8b04a" />
    </>
  ),
  kuhnya: (
    <>
      <rect width="160" height="120" fill="#f1ebe1" />
      <rect x="10" y="12" width="96" height="30" fill="#2f4a43" />
      <path d="M42 12v30M74 12v30" stroke="#22362f" strokeWidth="2" />
      <rect x="10" y="42" width="96" height="22" fill="#fff" />
      <path d={reshetka(10, 42, 106, 64, 8)} stroke="#e2ddd4" strokeWidth="1" />
      <rect x="6" y="64" width="104" height="6" fill="#b89b72" />
      <rect x="10" y="70" width="96" height="36" fill="#2f4a43" />
      <path d="M42 70v36M74 70v36" stroke="#22362f" strokeWidth="2" />
      <rect x="116" y="18" width="34" height="40" fill="#cfe4ef" stroke="#a89f90" strokeWidth="3" />
      <rect x="116" y="64" width="34" height="56" fill="#d9d2c6" />
      <rect y="106" width="160" height="14" fill="#cbbfae" />
      <circle cx="58" cy="58" r="4" fill="#e8b04a" />
    </>
  ),
  pod: (
    <>
      <rect width="160" height="120" fill="#ece6dc" />
      <rect x="96" y="10" width="40" height="46" fill="#d6ebf3" stroke="#b9ad9a" strokeWidth="3" />
      <polygon points="0,64 160,64 160,120 0,120" fill="#c89a63" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <path key={i} d={`M${20 * i} 64L${-40 + 34 * i} 120`} stroke="#a77b48" strokeWidth="1.5" />
      ))}
      <path d="M0 82H160M0 101H160" stroke="#b5874f" strokeWidth="1" />
      <rect y="62" width="160" height="4" fill="#fff" />
      <polygon points="96,66 136,66 150,120 82,120" fill="#fff" opacity=".18" />
    </>
  ),
  stena: (
    <>
      <rect width="160" height="120" fill="#d8d2c6" />
      <rect width="92" height="104" fill="#fbfaf6" />
      <path d="M92 0v104" stroke="#e9e4da" strokeWidth="2" />
      <rect y="104" width="160" height="16" fill="#9c8f7c" />
      <rect x="100" y="40" width="36" height="12" rx="6" fill="#fff" stroke="#b7ad9d" />
      <path d="M118 52v34" stroke="#55606a" strokeWidth="3" />
      <rect x="112" y="86" width="12" height="18" rx="2" fill="#55606a" />
      <rect x="20" y="92" width="26" height="12" rx="2" fill="#e8b04a" />
    </>
  ),
  apartament: (
    <>
      <rect width="160" height="120" fill="#efe9df" />
      <rect x="14" y="20" width="44" height="72" fill="#fff" stroke="#c7bba8" strokeWidth="2" />
      <circle cx="50" cy="58" r="2.5" fill="#9b8f7d" />
      <rect x="82" y="18" width="62" height="44" fill="#cfe6f1" stroke="#c7bba8" strokeWidth="3" />
      <path d="M113 18v44" stroke="#c7bba8" strokeWidth="3" />
      <rect y="92" width="160" height="28" fill="#b98d5c" />
      <path d={reshetka(0, 92, 160, 120, 20)} stroke="#a57a4a" strokeWidth="1" />
      <path d="M80 0v8" stroke="#55606a" strokeWidth="1.5" />
      <circle cx="80" cy="11" r="5" fill="#e8b04a" />
      <rect x="86" y="74" width="50" height="18" rx="4" fill="#53646b" />
    </>
  ),
  plochki: (
    <>
      <rect width="160" height="120" fill="#cbd9de" />
      <path d={reshetka(0, 0, 160, 120, 22)} stroke="#f4f7f8" strokeWidth="3" />
      <rect x="44" y="44" width="22" height="22" fill="#9fb8c1" />
    </>
  ),
  bukvi: (
    <>
      <rect width="160" height="120" fill="#1d2228" />
      <rect y="84" width="160" height="36" fill="#2b3138" />
      <rect x="18" y="30" width="124" height="44" rx="4" fill="#262c33" stroke="#3a424b" />
      <text x="80" y="64" textAnchor="middle" fontFamily="Oswald, Arial Narrow, sans-serif" fontSize="30" fontWeight="700" fill="#fff6d6" stroke="#ffd36b" strokeWidth="1.2" letterSpacing="3">
        ЛОГО
      </text>
      <ellipse cx="80" cy="86" rx="62" ry="5" fill="#ffd36b" opacity=".18" />
      <rect x="64" y="90" width="32" height="30" fill="#3a424b" />
    </>
  ),
  vizitki: (
    <>
      <rect width="160" height="120" fill="#2a2a2e" />
      <g transform="rotate(-10 70 66)">
        <rect x="26" y="42" width="84" height="48" rx="3" fill="#f3efe6" />
      </g>
      <g transform="rotate(6 92 60)">
        <rect x="52" y="34" width="84" height="48" rx="3" fill="#111" />
        <rect x="62" y="46" width="22" height="22" rx="11" fill="#c9a24a" />
        <rect x="90" y="52" width="36" height="4" rx="2" fill="#c9a24a" />
        <rect x="90" y="60" width="26" height="3" rx="1.5" fill="#777" />
      </g>
    </>
  ),
  kalendar: (
    <>
      <rect width="160" height="120" fill="#e7e2d8" />
      <rect x="40" y="10" width="80" height="102" fill="#fff" />
      <rect x="40" y="10" width="80" height="44" fill="#c2185b" />
      <text x="80" y="40" textAnchor="middle" fontFamily="Oswald, Arial Narrow, sans-serif" fontSize="20" fontWeight="700" fill="#fff">
        2027
      </text>
      <path d={reshetka(44, 60, 116, 106, 9)} stroke="#ddd6ca" strokeWidth="1" />
      <path d="M60 6v8M100 6v8" stroke="#555" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  tefteri: (
    <>
      <rect width="160" height="120" fill="#d9d4ca" />
      <rect x="18" y="26" width="40" height="62" rx="3" fill="#1f3b5a" />
      <rect x="62" y="22" width="40" height="66" rx="3" fill="#8a2d2d" />
      <rect x="106" y="28" width="38" height="60" rx="3" fill="#2f4a43" />
      {[38, 82, 125].map((x) => (
        <circle key={x} cx={x} cy={52} r="7" fill="none" stroke="#e9d9a8" strokeWidth="2" />
      ))}
      <rect y="88" width="160" height="32" fill="#b9b2a5" />
    </>
  ),
  kartichki: (
    <>
      <rect width="160" height="120" fill="#efe9e0" />
      <rect x="44" y="8" width="72" height="104" fill="#7a6f62" />
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <rect
            key={`${r}${c}`}
            x={50 + c * 22}
            y={14 + r * 32}
            width="18"
            height="26"
            fill={["#c2185b", "#2f4a43", "#e8b04a"][(r + c) % 3]}
          />
        )),
      )}
      <rect x="56" y="112" width="48" height="6" fill="#5d544a" />
    </>
  ),
  logo: (
    <>
      <rect width="160" height="120" fill="#f4f1ea" />
      <circle cx="80" cy="56" r="28" fill="none" stroke="#141414" strokeWidth="6" />
      <rect x="66" y="42" width="28" height="28" fill="#c2185b" />
      <rect x="50" y="94" width="60" height="6" rx="3" fill="#141414" />
    </>
  ),
};

export function Risunka({ scena, vid }: { scena: Scena; vid?: "tamna" | "razmazana" }) {
  return (
    <svg
      className={`${s.svg} ${vid === "razmazana" ? s.razmazana : ""}`}
      viewBox="0 0 160 120"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      {SCENI[scena]}
      {vid === "tamna" ? <rect width="160" height="120" fill="#000" opacity=".6" /> : null}
    </svg>
  );
}

/** Снимката в твоя основен дизайн: лентата с надписа и мястото за логото. */
export function Kadar({
  scena,
  biznes,
  nadpis,
  format = "kvadrat",
  etiket,
}: {
  scena: Scena;
  biznes: Biznes;
  nadpis?: string;
  format?: "kvadrat" | "storie";
  etiket?: string;
}) {
  return (
    <div className={`${s.kadar} ${format === "storie" ? s.storie : ""} ${biznes === "agencia" ? s.dAgencia : s.dRemonti}`}>
      <Risunka scena={scena} />
      {nadpis ? (
        <>
          <span className={s.logo} aria-hidden="true">
            лого
          </span>
          <span className={s.lenta}>{nadpis}</span>
        </>
      ) : null}
      {etiket ? <span className={s.etiket}>{etiket}</span> : null}
    </div>
  );
}
