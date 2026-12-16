import { PAT, svg } from "./karta-tochki";
import st from "./sekcii.module.css";

/** Стилизирана карта без външни заявки: пътят и трите ни точки. Резервата, ако няма 3D. */
export function KartaSvg() {
  const t = PAT.map((p) => ({ ...p, ...svg(p.lat, p.lng) }));
  const d = t.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  return (
    <svg className={st.kartaSvg} viewBox="0 0 330 460" role="img" aria-label="Схематична карта: пътят Видин – Монтана – София с магазина в Студено буче и караваните в Благово и София">
      <defs>
        <radialGradient id="mk-svetlo">
          <stop offset="0" stopColor="#f3c21b" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f3c21b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="330" height="460" rx="18" fill="#1b111c" />
      <path d={d} fill="none" stroke="#f3c21b" strokeOpacity="0.25" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke="#f3c21b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {t.map((p) =>
        p.nash ? (
          <g key={p.ime}>
            <circle cx={p.x} cy={p.y} r="22" fill="url(#mk-svetlo)" />
            <circle cx={p.x} cy={p.y} r="8" fill="#b8262c" stroke="#fff3dc" strokeWidth="2.5" />
            <text x={p.x + (p.nash === "blagovo" ? 14 : 14)} y={p.y + (p.nash === "magazin" ? -8 : 5)} fill="#fff3dc" fontSize="16" fontWeight="700">
              {p.ime}
            </text>
          </g>
        ) : (
          <g key={p.ime}>
            <circle cx={p.x} cy={p.y} r="3.5" fill="#c9b8a2" />
            <text x={p.x - 8} y={p.y + 4} fill="#c9b8a2" fontSize="13" textAnchor="end">
              {p.ime}
            </text>
          </g>
        ),
      )}
      <text x="18" y="446" fill="#c9b8a2" fontSize="12">Схематично, не в мащаб</text>
    </svg>
  );
}
