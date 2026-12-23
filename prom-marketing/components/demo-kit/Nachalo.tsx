"use client";

import type { ReactNode } from "react";
import type { DemoDanni } from "./tipove";
import o from "./osnova.module.css";

/* Началото: за кого е, крайният резултат в неговия ден, един бутон към уау-то и картинката на готовото. */

export function Nachalo({ danni, zapochni, kartina, podredba = "do" }: { danni: Pick<DemoDanni, "klient" | "nachalo">; zapochni: () => void; kartina?: ReactNode; /** „do“: картинката е вдясно. „pod“: голямо заглавие и широка картинка под него. */ podredba?: "do" | "pod" }) {
  const { klient, nachalo } = danni;
  return (
    <header className={o.nachalo} data-podredba={podredba}>
      <div className={`${o.obvivka} ${kartina ? o.nachaloMrezha : ""}`}>
        <div className={o.nachaloTekst}>
          <p className={o.nad}>{nachalo.nad ?? `За ${klient.ime} · ${klient.firma} · ${klient.bransh}`}</p>
          <h1 className={o.h1}>{nachalo.h1}</h1>
          <p className={o.podred}>{nachalo.podred}</p>
          <button type="button" className={`${o.btn} ${o.btnNachalo}`} onClick={zapochni}>
            {nachalo.buton}
          </button>
          <p className={o.sledvashta}>
            <b>Следващата стъпка:</b> {nachalo.sledvashta}
          </p>
        </div>
        {kartina ? <div className={o.kartina}>{kartina}</div> : null}
      </div>
    </header>
  );
}
