/* Хоризонтални ленти от числа: чист HTML + CSS, без JavaScript.
   Една серия = един цвят. Стойността е изписана до всяка лента, затова
   няма ос и няма нужда от посочване с мишката. Лентата тръгва от нулата;
   ред с `ot` е диапазон и лентата стои между двете стойности. */
import type { CSSProperties, ReactNode } from "react";
import type { RedGrafika } from "./tablica";

const NBSP = "\u00a0";

export function chisloBg(n: number): string {
  // Групира и четирицифрените (1 500), както са изписани в ръководствата.
  const [cyalo, drob] = String(n).split(".");
  const s = cyalo.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return drob ? `${s},${drob}` : s;
}

export function Grafika({
  zaglavie,
  edinica,
  redove,
  iztochnik,
}: {
  zaglavie: string;
  edinica: string;
  redove: RedGrafika[];
  iztochnik: ReactNode;
}) {
  const nay = Math.max(...redove.map((r) => r.stoinost));
  // Дял, който минава половината, се чете спрямо цялото: 100 % е краят на лентата.
  const max = edinica === "%" && nay > 50 && nay <= 100 ? 100 : nay || 1;
  const pct = (n: number) => `${Math.round((n / max) * 1000) / 10}%`;
  return (
    <figure className="rk-grafika">
      <figcaption>{zaglavie}</figcaption>
      <ul>
        {redove.map((r) => (
          <li key={r.etiket}>
            <span className="rk-gr-et">{r.etiket}</span>
            <b className="rk-gr-st">
              {r.ot !== undefined ? `${chisloBg(r.ot)}–${chisloBg(r.stoinost)}` : chisloBg(r.stoinost)}
              {NBSP}
              {edinica}
            </b>
            <span className="rk-gr-pista" aria-hidden>
              <i
                className={r.ot !== undefined ? "is-diapazon" : undefined}
                style={{ "--ot": pct(r.ot ?? 0), "--do": pct(r.stoinost) } as CSSProperties}
              />
            </span>
            {r.belezhka ? <span className="rk-gr-bel">{r.belezhka}</span> : null}
          </li>
        ))}
      </ul>
      <p className="rk-gr-izt">{iztochnik}</p>
    </figure>
  );
}
