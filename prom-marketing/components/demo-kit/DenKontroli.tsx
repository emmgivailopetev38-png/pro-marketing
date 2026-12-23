"use client";

import { Pechat } from "./drebni";
import { useKit } from "./kontekst";
import type { Den } from "./useDen";
import t from "./tuhli.module.css";

/* Бутоните на „един ден“: ▶, ⏸ и „Покажи края“ от първата секунда, после печатът „Готово за деня ✓“. */

export function DenKontroli({ den, pusni, gotovo = "Готово за деня ✓", id }: { den: Den; /** Надписът на ▶, ако „Пусни деня“ не пасва. */ pusni?: string; gotovo?: string; id?: string }) {
  const { n } = useKit();
  return (
    <div className={t.kontroli} id={id}>
      <div className={t.kontroliRed}>
        {den.faza === "chaka" ? (
          <button type="button" className={`${t.btn} ${t.btnGlaven} ${t.puls}`} onClick={den.pusni}>
            {pusni ?? n.pusni}
          </button>
        ) : null}
        {den.faza === "varvi" ? (
          <button type="button" className={`${t.btn} ${t.btnVtori}`} onClick={den.spri}>
            ⏸ Пауза
          </button>
        ) : null}
        {den.faza === "pauza" ? (
          <button type="button" className={`${t.btn} ${t.btnGlaven}`} onClick={den.prodalzhi}>
            {n.prodalzhi}
          </button>
        ) : null}
        {den.gotovo ? (
          <>
            <span role="status">
              <Pechat>{gotovo}</Pechat>
            </span>
            {den.malko ? null : (
              <button type="button" className={`${t.btn} ${t.btnTih}`} onClick={den.pusni}>
                {n.pak}
              </button>
            )}
          </>
        ) : (
          <button type="button" className={`${t.btn} ${t.btnTih}`} onClick={den.kraya}>
            {n.kraya}
          </button>
        )}
      </div>
      <span className={t.napredak} aria-hidden="true">
        <span style={{ transform: `scaleX(${den.obshto ? den.broi / den.obshto : 1})` }} />
      </span>
    </div>
  );
}
