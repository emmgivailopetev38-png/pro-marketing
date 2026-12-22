import type { CSSProperties } from "react";
import { PULS_TEMA_INFO, PULS_TEMI } from "@/lib/puls/types";
import { DemoIzvestie } from "./DemoIzvestie";
import { Pokana } from "./Pokana";
import { Spodeli } from "./Spodeli";

export function EkranNastroikiDemo({ saobshti }: { saobshti: (t: string) => void }) {
  return (
    <>
      <header className="puls-glava"><h1>Настройки</h1></header>
      <div className="puls-dve">
        <div>
          <Pokana />
          <DemoIzvestie />
          <section className="puls-blok">
            <h2>Покажи го на колега</h2>
            <p>Изпрати линк към това демо.</p>
            <Spodeli saobshti={saobshti} />
          </section>
        </div>
        <section className="puls-blok">
          <h2>Какво следи приложението</h2>
          <p>Собственикът избира за кои теми да получава известие.</p>
          <ul className="puls-temi">
            {PULS_TEMI.map((k) => {
              const t = PULS_TEMA_INFO[k];
              return <li key={k} style={{ "--tema": t.cviat } as CSSProperties}><span className="puls-znak" aria-hidden="true">{t.emoji}</span><span><b>{t.ime}</b><small>{t.opisanie}</small></span></li>;
            })}
          </ul>
        </section>
      </div>
    </>
  );
}
