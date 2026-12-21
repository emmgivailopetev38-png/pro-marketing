"use client";

import { Otchet } from "./obshti";
import type { Xs } from "./useXs";
import e from "./ekrani.module.css";

/* Краят на демото: отчетът в понеделник в 8:00, на Вашия телефон. Смята се от същата седмица. */

export function EkranOtchet({ d }: { d: Xs }) {
  const s = { prateni: d.prateni, odobreno: d.odobreno, koga: d.koga };
  return (
    <div className={e.dvaStalba}>
      <Otchet key={`${d.prateni.length}-${d.odobreno}-${d.koga}`} s={s} malkoDvizhenie={d.malkoDvizhenie} />
      <div className={e.panel}>
        <h3 className={e.panelZ}>Всеки понеделник в 8:00</h3>
        <p>Отчетът идва като съобщение на телефона Ви. Числата се смятат от същата седмица: постовете, които одобрихте, и въпросите към асистента.</p>
        <p className={e.dreben}>
          {d.odobreno
            ? "Рийлите, които одобрихте в „Клипове“, вече са в отчета."
            : "Пратете клип и одобрете седмицата в „Клипове“, и рийлите ще влязат в отчета."}
        </p>
        {!d.odobreno ? (
          <button type="button" className={e.btnMal} onClick={() => d.otvoriStapka(0)}>
            Към клиповете
          </button>
        ) : null}
      </div>
    </div>
  );
}
