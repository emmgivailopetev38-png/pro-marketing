"use client";

import { useSyncExternalStore } from "react";
import type { Dejnost } from "./danni";
import st from "./svilen.module.css";

// U+FE0E: ▶ да остане знак, а не емоджи (iPhone го рисува като синьо квадратче).
export const PLAY = "▶︎";

const MQ = "(prefers-reduced-motion: reduce)";

export function useNamalenoDvizhenie(): boolean {
  return useSyncExternalStore(
    (izvestie) => {
      const m = window.matchMedia(MQ);
      m.addEventListener("change", izvestie);
      return () => m.removeEventListener("change", izvestie);
    },
    () => window.matchMedia(MQ).matches,
    () => false,
  );
}

export function skroliDo(id: string, plavno: boolean) {
  window.requestAnimationFrame(() => {
    document.getElementById(id)?.scrollIntoView({ behavior: plavno ? "smooth" : "auto", block: "start" });
  });
}

export function Primerno({ tekst = "примерно" }: { tekst?: string }) {
  return <span className={st.primerno}>{tekst}</span>;
}

export function Otmetka() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Превключвателят „Езера и градини / Подвижни стени“. Състоянието е едно за цялата страница. */
export function Prevkluchvatel({
  dejnost,
  smeni,
  etiketi,
  ime,
  tamen,
}: {
  dejnost: Dejnost;
  smeni: (d: Dejnost) => void;
  etiketi: Record<Dejnost, string>;
  ime: string;
  tamen?: boolean;
}) {
  return (
    <div className={`${st.prevk} ${tamen ? st.prevkTamen : ""}`} role="group" aria-label={ime}>
      {(["ezera", "steni"] as const).map((d) => (
        <button key={d} type="button" aria-pressed={dejnost === d} onClick={() => smeni(d)}>
          {etiketi[d]}
        </button>
      ))}
    </div>
  );
}

/* Вълната на гласовото: фиксирани височини, за да е еднаква на сървъра и в браузъра. */
const VALNA = [6, 10, 16, 9, 20, 14, 24, 12, 18, 26, 15, 9, 21, 17, 11, 23, 13, 19, 8, 16, 22, 12, 7, 15, 10, 18, 9, 6];

export function Valna({ chast }: { chast: number }) {
  const do_ = Math.round(chast * VALNA.length);
  return (
    <svg className={st.valna} viewBox={`0 0 ${VALNA.length * 6} 28`} preserveAspectRatio="none" aria-hidden="true">
      {VALNA.map((h, i) => (
        <rect key={i} x={i * 6 + 1} y={14 - h / 2} width="3" height={h} rx="1.5" data-on={i < do_ ? "1" : "0"} />
      ))}
    </svg>
  );
}

/* ───────── илюстрациите (без снимки от интернет) ───────── */

const KAMANI: [number, number, number, number][] = [
  [62, 112, 13, 9],
  [74, 92, 11, 8],
  [96, 76, 14, 8],
  [126, 66, 12, 7],
  [158, 62, 15, 8],
  [192, 64, 12, 7],
  [224, 72, 14, 8],
  [252, 88, 12, 8],
  [268, 110, 13, 9],
  [258, 134, 14, 9],
  [232, 152, 13, 8],
  [198, 162, 15, 8],
  [160, 166, 12, 7],
  [124, 162, 14, 8],
  [92, 150, 13, 8],
  [70, 132, 12, 8],
];

/** „Снимка от обекта“: езеро с камъни и растения. */
export function IlEzero({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="#a7cd84" />
      <rect width="320" height="44" fill="#557f3d" />
      <path d="M0 44 Q40 30 80 44 T160 44 T240 44 T320 44 V0 H0Z" fill="#4a7435" />
      <path d="M0 176 L320 168 V200 H0Z" fill="#94bf70" />
      <ellipse cx="166" cy="114" rx="104" ry="50" fill="#1d5f69" />
      <ellipse cx="166" cy="116" rx="88" ry="38" fill="#2a7f8a" />
      <ellipse cx="140" cy="106" rx="28" ry="7" fill="none" stroke="#9fd3d8" strokeWidth="2" opacity=".8" />
      <ellipse cx="202" cy="128" rx="17" ry="4.5" fill="none" stroke="#9fd3d8" strokeWidth="2" opacity=".7" />
      <path d="M206 102 a13 7 0 1 0 1 0 l-6 6z" fill="#4f8f3a" />
      <circle cx="210" cy="101" r="4.5" fill="#f2b632" />
      {KAMANI.map(([x, y, rx, ry], i) => (
        <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill={i % 3 === 0 ? "#9b9586" : i % 3 === 1 ? "#b8b2a2" : "#a8a292"} />
      ))}
      <g stroke="#3b6a2c" strokeWidth="3" strokeLinecap="round">
        <path d="M40 140 L36 82" />
        <path d="M50 142 L52 74" />
        <path d="M30 144 L22 96" />
      </g>
      <g fill="#7a4f2a">
        <rect x="32" y="78" width="7" height="20" rx="3.5" />
        <rect x="48" y="70" width="7" height="20" rx="3.5" />
        <rect x="18" y="92" width="7" height="18" rx="3.5" />
      </g>
      <g fill="#4d8a37">
        <path d="M282 150 Q276 110 290 84 Q288 118 292 150Z" />
        <path d="M296 150 Q300 112 314 94 Q304 124 304 152Z" />
        <path d="M270 152 Q262 122 268 104 Q276 128 280 152Z" />
      </g>
      <circle cx="290" cy="86" r="6" fill="#7b5ea7" />
      <circle cx="313" cy="96" r="5" fill="#7b5ea7" />
    </svg>
  );
}

/** Тераса с подвижна стъклена стена. */
export function IlStena({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="#dcecef" />
      <g fill="#8fb98a">
        <circle cx="40" cy="96" r="34" />
        <circle cx="96" cy="104" r="26" />
        <circle cx="236" cy="92" r="38" />
        <circle cx="300" cy="104" r="28" />
      </g>
      <rect y="120" width="320" height="22" fill="#b9d3a4" />
      <rect y="142" width="320" height="58" fill="#c39a69" />
      <g stroke="#a67f52" strokeWidth="2">
        <path d="M0 156 H320 M0 171 H320 M0 186 H320" />
      </g>
      <rect x="14" y="12" width="292" height="8" rx="2" fill="#4a575b" />
      <rect x="14" y="140" width="292" height="6" rx="2" fill="#4a575b" />
      <g fill="#cfe9ee" fillOpacity=".55" stroke="#4a575b" strokeWidth="4">
        <rect x="18" y="20" width="70" height="120" />
        <rect x="88" y="20" width="70" height="120" />
        <rect x="140" y="20" width="70" height="120" />
        <rect x="232" y="20" width="70" height="120" />
      </g>
      <g stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity=".75">
        <path d="M30 40 L50 26 M100 52 L124 34 M244 46 L266 30" />
      </g>
      <g stroke="#4a575b" strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M216 78 H226 M216 78 l4 -4 M216 78 l4 4" />
      </g>
      <g fill="#5b4632">
        <rect x="118" y="150" width="64" height="7" rx="2" />
        <rect x="128" y="157" width="5" height="30" />
        <rect x="167" y="157" width="5" height="30" />
        <rect x="92" y="160" width="20" height="5" rx="2" />
        <rect x="94" y="165" width="4" height="22" />
        <rect x="106" y="146" width="4" height="41" />
        <rect x="188" y="160" width="20" height="5" rx="2" />
        <rect x="204" y="165" width="4" height="22" />
        <rect x="190" y="146" width="4" height="41" />
      </g>
    </svg>
  );
}
