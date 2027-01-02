"use client";

import type { ReactNode } from "react";
import { useKit } from "./kontekst";
import { viberPreprati } from "./kontakt";
import type { DemoDanni } from "./tipove";
import o from "./osnova.module.css";

/* Краят повтаря върха: готовият резултат, следващата стъпка и бутоните към търговеца. После долната лента. */

export function Krai({ danni, otnachalo, kartina }: { danni: Pick<DemoDanni, "krai" | "targovec" | "preprati" | "primerno">; otnachalo: () => void; kartina?: ReactNode }) {
  const { n } = useKit();
  const { krai, targovec: tg, preprati, primerno } = danni;
  return (
    <section className={o.krai} aria-labelledby="krai-z">
      <div className={`${o.obvivka} ${kartina ? o.nachaloMrezha : ""}`}>
        <div>
          <h2 id="krai-z" className={o.h2}>
            {krai.zaglavie}
          </h2>
          <p className={o.sledvashta}>
            <b>Следващата стъпка:</b> {krai.sledvashta}
          </p>
          <div className={o.kraiButoni}>
            <a className={`${o.btn} ${o.btnNachalo}`} href={`tel:${tg.tel}`}>
              {n.obadi(tg.ime)}
            </a>
            {tg.viber ? (
              <a className={`${o.btn} ${o.btnKrai}`} href={tg.viber}>
                {n.pishi(tg.ime)}
              </a>
            ) : null}
            <a className={`${o.btn} ${o.btnKrai}`} href={viberPreprati(preprati.tekst, preprati.url)}>
              {preprati.nadpis ?? n.preprati}
            </a>
            <button type="button" className={`${o.btn} ${o.btnKrai}`} onClick={otnachalo}>
              {n.otnachalo}
            </button>
          </div>
          <p className={o.kontakt}>
            {tg.celoIme}, <a href={`tel:${tg.tel}`}>{tg.telefon}</a>
          </p>
          {tg.viber ? <p className={o.akoViber}>{n.akoViber}</p> : null}
        </div>
        {kartina ? <div className={o.kartina}>{kartina}</div> : null}
      </div>
      <p className={`${o.obvivka} ${o.primerno}`}>{primerno}</p>
    </section>
  );
}

export function DolnaLenta() {
  return <footer className={o.podpis}>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</footer>;
}
