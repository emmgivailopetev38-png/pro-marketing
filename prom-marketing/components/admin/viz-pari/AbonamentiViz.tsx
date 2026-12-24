import type { JSX } from "react";

import { Lenti } from "@/components/admin/viz/Lenti";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import { Zatamnenie } from "@/components/admin/viz/Zatamnenie";
import { Sgavaemo } from "@/components/admin/viz-rabota/Sgavaemo";
import { abonamenti, CEL_KLIENTI, CEL_MESEC } from "@/lib/admin/viz-pari/abonamenti";
import { opitay } from "@/lib/admin/viz-pari/obshto";

import { Dvoyka, NeStana, Panel } from "./Obshto";

/** /admin/recurring: месечният приход към целта и кой го носи. */
export function AbonamentiViz({ services }: { services: Parameters<typeof abonamenti>[0] }): JSX.Element {
  const d = opitay("abonamenti", () => abonamenti(services));
  if (!d) return <NeStana />;
  return (
    <Dvoyka>
      <Panel>
        <VizRamka zaglavie={d.zaglavieCel} pod="Месечен приход от абонаменти към целта от 10 клиента">
          <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <div>
              <Zatamnenie className="mx-auto" stoinost={d.naMesec} cel={CEL_MESEC} mesta={CEL_KLIENTI} zaeti={d.klienti} mestaIme={d.klienti === 1 ? "клиент с месечна такса" : "клиента с месечна такса"} razmer={300} />
              <p className="mx-auto mt-2 max-w-[300px] text-center text-sm text-[var(--color-text-secondary)]">
                Без GPS таксите и еднократните услуги. На таблото те влизат, затова там числото може да е по-голямо.
              </p>
            </div>
            <div className="text-[15px]">
              <h4 className="font-semibold">Какво влиза в числото</h4>
              <ul className="mt-2 space-y-2 text-[var(--color-text-secondary)]">
                {d.kakvoVliza.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </VizRamka>
      </Panel>
      <Sgavaemo nadpis={d.zaglavieKlienti}>
        <Panel>
          <VizRamka zaglavie={d.zaglavieKlienti} pod={d.lenti.length ? "На месец по клиент. Натисни реда за картона." : undefined} tablica={d.lenti.length ? d.tablica : undefined} prazno={d.lenti.length ? null : "Добави абонамент със сума и клиентът ще светне тук"}>
            <Lenti izvod={d.zaglavieKlienti} lenti={d.lenti} cvyat="var(--viz-zlato)" format="evro" pokazhi={6} />
          </VizRamka>
        </Panel>
      </Sgavaemo>
    </Dvoyka>
  );
}
