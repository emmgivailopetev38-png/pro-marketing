"use client";

import { OBEKTI } from "./danni";
import { Zatvaryane } from "./EkranKasi";
import { broi, intervalTekst, itog, itogVsichki, pari, silenChas, vtoriChovek } from "./smetki";
import type { Den } from "./useKameri";
import st from "./ekrani.module.css";
import r from "./otchet.module.css";

/* Стъпка 6: денят на един екран. Същите функции, от които са броячите и чатът. */

export function EkranOtchet({ d }: { d: Den }) {
  const v = itogVsichki();
  const sil = silenChas(OBEKTI);
  const vt = vtoriChovek();
  return (
    <article className={r.otchet} aria-label="Отчет за деня">
      <header className={r.glava}>
        <b>20:15</b>
        <span>Отчет за деня</span>
      </header>

      <ul className={r.veriga}>
        <li>
          <b data-otchet="minali">{broi(v.minali)}</b>
          <span>минали</span>
        </li>
        <li>
          <b data-otchet="belejki">{broi(v.belejki)}</b>
          <span>бележки</span>
        </li>
        <li>
          <b data-otchet="oborot">{pari(v.oborot)}</b>
          <span>оборот</span>
        </li>
      </ul>

      <table className={r.obekti}>
        <thead>
          <tr>
            <th scope="col">Обект</th>
            <th scope="col">Минали</th>
            <th scope="col">Бележки</th>
            <th scope="col">Оборот</th>
          </tr>
        </thead>
        <tbody>
          {OBEKTI.map((o) => {
            const i = itog(o);
            return (
              <tr key={o.id} data-obekt={o.id}>
                <th scope="row">{o.kratko}</th>
                <td>{broi(i.minali)}</td>
                <td>{broi(i.belejki)}</td>
                <td>{pari(i.oborot)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h3 className={st.h3}>Касите</h3>
      <Zatvaryane />

      <ul className={r.redove}>
        <li>
          <b>Най-силният час</b> {intervalTekst(sil.chas)}, {broi(sil.minali)} минали на трите обекта.
        </li>
        <li>
          <b>За утре</b> Сложи втори човек ({vt.obekt.kratko}, {intervalTekst(vt.ot, 2)}). Днес тогава спряха {broi(vt.spreli)} души, а бележките са {broi(vt.belejki)}.
        </li>
        <li>
          <b>За проверка</b>{" "}
          {d.ostavat === 0 ? (
            "Прегледа всичко ✓"
          ) : (
            <>
              {d.ostavat === 1 ? "Остава 1 запис." : `Остават ${d.ostavat} записа.`}{" "}
              <button type="button" className={r.link} onClick={() => d.otvoriEkran("stana")}>
                Виж {d.ostavat === 1 ? "го" : "ги"}
              </button>
            </>
          )}
        </li>
      </ul>

      {d.zavarshen ? (
        <p className={r.gotovo} role="status">
          <b>Готово за деня ✓</b>
          <span>{d.ostavat === 0 ? "Нищо не чака." : "Записите за проверка те чакат и утре."}</span>
        </p>
      ) : (
        <button type="button" className={r.zatvori} onClick={() => d.setZavarshen(true)}>
          Затвори деня
        </button>
      )}
    </article>
  );
}
