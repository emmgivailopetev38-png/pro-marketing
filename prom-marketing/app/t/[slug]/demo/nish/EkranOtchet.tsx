"use client";

import { Otchet } from "./obshti";
import type { Den } from "./useDen";
import e from "./ekrani.module.css";

/* Краят на демото: отчетът в понеделник в 8:00, на телефона на лекарката. */

export function EkranOtchet({ d }: { d: Den }) {
  return (
    <div className={e.dvaStalba}>
      <Otchet key={`${d.opiti.length}-${d.nastroiki.napomnyane}`} opiti={d.opiti} napomnyane={d.nastroiki.napomnyane} malkoDvizhenie={d.malkoDvizhenie} />
      <div className={e.panel}>
        <h3 className={e.panelZ}>Всеки понеделник в 8:00</h3>
        <p>Отчетът идва като съобщение на телефона Ви. Числата се смятат от същия график, в който записват родителите, екипът и рецепцията.</p>
        <p className={e.dreben}>
          {d.opiti.length ? `Часът, който записахте, вече е в отчета (ред „👆“).` : "Запишете час в „Записване“ и той ще влезе в отчета."}
        </p>
      </div>
    </div>
  );
}
