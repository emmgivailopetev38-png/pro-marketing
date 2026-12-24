import "./viz.css";

import type { CSSProperties, JSX } from "react";

import { chisto, ogranichi } from "@/lib/viz/skala";

/** Малък пръстен за напредък: стъпка k от n (чип на етап) или процент. */
export function Prasten(props: {
  /** Подай го, ако до пръстена няма дума; иначе пръстенът е скрит за четеца. */
  izvod?: string;
  stapka?: number;
  ot?: number;
  /** 0–100; има предимство пред stapka/ot. */
  procent?: number;
  razmer?: number;
  cvyat?: string;
  /** „gotovo“ = пълен диск с отметка, „otkaz“ = кух с чертичка. */
  sastoyanie?: "vhod" | "gotovo" | "otkaz";
  /** Текст в средата; само при размер от 40 px нагоре. */
  tekst?: string;
}): JSX.Element {
  const { izvod, stapka = 0, ot = 1, razmer = 16, cvyat = "var(--viz-voda, #22b5b0)", sastoyanie = "vhod", tekst } = props;
  const d = ogranichi(props.procent !== undefined ? chisto(props.procent) : ot > 0 ? (chisto(stapka) / ot) * 100 : 0, 0, 100);
  const deb = razmer >= 40 ? 3.2 : 5;
  const r = 12 - deb / 2;
  return (
    <span
      className="viz-prasten"
      role={izvod ? "img" : undefined}
      aria-label={izvod}
      aria-hidden={izvod ? undefined : true}
      style={{ "--c": cvyat, width: razmer, height: razmer } as CSSProperties}
    >
      <svg viewBox="0 0 24 24" width={razmer} height={razmer}>
        {sastoyanie === "gotovo" ? (
          <>
            <circle cx="12" cy="12" r="12" className="viz-prasten-disk" />
            <path d="M7 12.6l3.4 3.3L17 8.8" className="viz-prasten-otmetka" />
          </>
        ) : (
          <>
            <circle cx="12" cy="12" r={r} className="viz-prasten-pat" strokeWidth={deb} />
            {sastoyanie === "otkaz" ? (
              <path d="M8 12h8" className="viz-prasten-otkaz" />
            ) : d > 0 ? (
              <circle cx="12" cy="12" r={r} className="viz-prasten-daga" strokeWidth={deb} pathLength={100} strokeDasharray={`${d} 100`} transform="rotate(-90 12 12)" />
            ) : null}
          </>
        )}
      </svg>
      {tekst && razmer >= 40 ? <b className="viz-cifra">{tekst}</b> : null}
    </span>
  );
}
