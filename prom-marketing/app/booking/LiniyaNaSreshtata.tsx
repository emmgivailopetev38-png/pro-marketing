/* /booking: часът като линийка (10–30–10–10) и стъпките с номера и свързваща
   линия, която се чертае при скрол. Сървърен, целият текст е в HTML. */
import type { CSSProperties } from "react";
import { nb } from "@/lib/site/tipografia";
import { otsechki, type Stapka } from "./liniya";
import "@/app/v2/drugi.css";

export function LiniyaNaSreshtata({ steps }: { steps: readonly Stapka[] }) {
  const o = otsechki(steps);
  const obshto = o.at(-1)?.do ?? 0;
  return (
    <div className="dr-sreshta">
      <ol className="dr-lineika" aria-label={`Разговорът: ${obshto} минути`}>
        {o.map((x) => (
          <li key={x.ime} style={{ "--min": x.minuti } as CSSProperties}>
            <b>{x.minuti} мин</b>
            <span>{nb(x.ime)}</span>
          </li>
        ))}
      </ol>
      <div className="dr-deleniya" aria-hidden>
        {[0, ...o.map((x) => x.do)].map((min) => (
          <span key={min} style={{ left: `${(min / obshto) * 100}%` }}>
            {min === obshto ? `${min} мин` : min}
          </span>
        ))}
      </div>
      <ol className="dr-stapki">
        {steps.map((s, i) => (
          <li key={s.name} className={i < o.length ? undefined : "is-sled"}>
            <b aria-hidden>{i + 1}</b>
            <i aria-hidden />
            <div>
              <h3>{nb(s.name)}</h3>
              <p>{nb(s.text)}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
