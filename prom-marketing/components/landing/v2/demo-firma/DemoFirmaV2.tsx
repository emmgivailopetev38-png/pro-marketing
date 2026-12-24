/* ---------------------------------------------------------------------------
   DemoFirmaV2 — „Виж го с името на твоята фирма“ (24.12.2026).
   Живото демо на началната: пишеш името, избираш бранша и AI агентът записва
   клиент в 21:14. Заглавието идва от сървъра; играта е в DemoFirmaIgra.
   Разговорите са в lib/site/primeren-razgovor.ts.
--------------------------------------------------------------------------- */
import { nb } from "@/lib/site/tipografia";
import { DemoFirmaIgra } from "./DemoFirmaIgra";
import st from "./demo-firma.module.css";

export function DemoFirmaV2() {
  return (
    <section id="demo-firma" className={`v2-section pm-tamno ${st.sekcia}`} aria-labelledby="demo-firma-z">
      <div aria-hidden className="pm-zh-avrora"><span /><span /></div>
      <div className="v2-wrap">
        <DemoFirmaIgra>
          <h2 id="demo-firma-z" className="v2-title-plain">
            Виж го с името на <span className={st.akcent}>твоята фирма</span>
          </h2>
          <p className={st.pod}>
            {nb("Напиши името, избери с какво се занимаваш и гледай как агентът записва клиент вместо теб.")}
          </p>
        </DemoFirmaIgra>
      </div>
    </section>
  );
}
