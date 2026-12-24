import "./viz.css";

import type { CSSProperties, JSX } from "react";

import { chisto, ogranichi } from "@/lib/viz/skala";

/** N гнезда, k пълни: „2 от 10 клиента“. За малки цели, които се броят на пръсти (до 30). */
export function Gnezda(props: { izvod: string; palni: number; ot: number; cvyat?: string; visochina?: number }): JSX.Element {
  const { izvod, cvyat = "var(--viz-zlato, #ffc04d)", visochina = 22 } = props;
  const n = ogranichi(Math.round(chisto(props.ot)), 1, 30);
  const k = Math.max(0, Math.round(chisto(props.palni)));
  return (
    <span className="viz-gnezda" role="img" aria-label={izvod} style={{ "--c": cvyat, "--vis": `${visochina}px` } as CSSProperties}>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} data-palno={i < k || undefined} />
      ))}
      {k > n ? <b className="viz-cifra">+{k - n}</b> : null}
    </span>
  );
}
