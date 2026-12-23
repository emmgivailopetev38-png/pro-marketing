"use client";

import type { Stapka } from "./tipove";
import r from "./rama.module.css";

/* Водачът: един ярък бутон „Напред: …“, стъпка назад и номерата за свободно скачане.
   На телефона е един нисък ред долу, за да остане място за екрана; там номерата са чертички, а скачането е от менюто. */

export function Vodach({ stapki, stapka, videni, otvori, napred, kamNakratko }: { stapki: Stapka[]; stapka: Stapka; videni: string[]; otvori: (id: string) => void; napred: () => void; kamNakratko: string }) {
  const i = Math.max(0, stapki.findIndex((s) => s.id === stapka.id));
  const sled = stapki[i + 1];
  return (
    <div className={r.vodach} role="group" aria-label="Водач">
      <span className={r.cherti} aria-hidden="true">
        {stapki.map((s, k) => (
          <span key={s.id} data-akt={k === i || undefined} data-vid={videni.includes(s.id) || undefined} />
        ))}
      </span>
      <button type="button" className={r.nazad} disabled={i === 0} onClick={() => otvori(stapki[i - 1].id)} aria-label="Предишна стъпка">
        ←
      </button>
      <ol className={r.stapki} aria-label="Стъпки">
        {stapki.map((s, k) => {
          const vid = videni.includes(s.id);
          return (
            <li key={s.id}>
              <button type="button" aria-current={k === i ? "step" : undefined} data-vid={vid || undefined} title={s.ime} aria-label={`Стъпка ${k + 1}: ${s.ime}${vid ? ", видяна" : ""}`} onClick={() => otvori(s.id)}>
                {vid && k !== i ? "✓" : k + 1}
              </button>
            </li>
          );
        })}
      </ol>
      <button type="button" className={r.napred} onClick={napred}>
        <small>
          Стъпка {i + 1} от {stapki.length}
        </small>
        <span>{sled ? `Напред: ${sled.ime} →` : kamNakratko}</span>
      </button>
    </div>
  );
}
