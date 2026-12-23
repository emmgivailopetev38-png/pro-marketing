"use client";

import { useState } from "react";
import { useKit } from "./kontekst";
import { nachalniStoinosti, smetniChasove, tekstChasove, vGranici } from "./smetka-logika";
import type { KalkulatorDanni } from "./tipove";
import o from "./osnova.module.css";

/* „Сметни го с твоите числа“: до 3 попълнени полета, резултатът е в часове. */

export function Kalkulator({ danni }: { danni: KalkulatorDanni }) {
  const { n } = useKit();
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(nachalniStoinosti(danni.poleta)).map(([k, x]) => [k, String(x)])));
  const chisla = Object.fromEntries(danni.poleta.map((p) => [p.id, v[p.id].trim() === "" ? NaN : Number(v[p.id].replace(",", "."))]));
  const rezultat = tekstChasove(smetniChasove(danni, chisla));
  const smeni = (id: string, x: number) => setV((s) => ({ ...s, [id]: String(x) }));

  return (
    <div className={o.kalk}>
      <div className={o.kalkPoleta}>
        <p className={o.dreben}>{n.poleto}</p>
        {danni.poleta.map((p) => {
          const x = vGranici(p, chisla[p.id]);
          const st = p.stapka ?? 1;
          return (
            <div key={p.id} className={o.kalkPole}>
              <label htmlFor={`kalk-${p.id}`}>{p.ime}</label>
              <span>
                <button type="button" aria-label={`По-малко: ${p.ime}`} onClick={() => smeni(p.id, vGranici(p, x - st))}>
                  −
                </button>
                <input id={`kalk-${p.id}`} inputMode="decimal" value={v[p.id]} onChange={(e) => setV((s) => ({ ...s, [p.id]: e.target.value }))} onBlur={() => smeni(p.id, x)} />
                <button type="button" aria-label={`Повече: ${p.ime}`} onClick={() => smeni(p.id, vGranici(p, x + st))}>
                  +
                </button>
                {p.edinica ? <em>{p.edinica}</em> : null}
              </span>
            </div>
          );
        })}
      </div>
      <div className={o.kalkRez}>
        <p>{danni.predi}</p>
        <output htmlFor={danni.poleta.map((p) => `kalk-${p.id}`).join(" ")}>
          <b key={rezultat}>{rezultat}</b> {danni.period}
        </output>
        <p className={o.kalkKak}>{danni.kak}</p>
      </div>
    </div>
  );
}
