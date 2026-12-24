import "@/components/admin/viz-rabota/rabota.css";

import { Lenti } from "@/components/admin/viz/Lenti";
import { RekaLenta } from "@/components/admin/viz/RekaLenta";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import { Sgavaemo } from "@/components/admin/viz-rabota/Sgavaemo";
import { pari } from "@/lib/admin/viz-marketing/pari";
import type { LentiValuta, Potok } from "@/lib/admin/viz-marketing/ads";

/** Кампаниите по разход (с лийдове и цена) и пътят показвания → кликове → лийдове. */
export function ReklamiGrafiki({ lenti, potok }: { lenti: LentiValuta[]; potok: Potok | null }) {
  if (!lenti.length && !potok) return null;
  return (
    <div className={`grid items-stretch gap-5 ${lenti.length % 2 ? "xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" : "xl:grid-cols-2"}`}>
      {lenti.map((g) => (
        <section key={g.valuta} className="cc-panel min-w-0 p-5">
          <VizRamka
            zaglavie={g.zaglavie}
            pod={g.pod}
            tablica={g.redove.length ? { kolony: ["Кампания", "Състояние", "Разход", "Лийдове", "Цена на лийд"], redove: g.redove } : undefined}
          >
            {/* на телефон дългото име на кампанията се пренася, вместо да се реже */}
            <div className="max-sm:[&_.viz-lenta-ime>*]:whitespace-normal! max-sm:[&_.viz-lenta-ime>*]:wrap-break-word">
              <Lenti izvod={g.zaglavie} lenti={g.lenti} format={(n) => pari(n, g.valuta)} pokazhi={5} prazno="Още няма кампания с разход." />
            </div>
          </VizRamka>
        </section>
      ))}
      {potok ? (
        <Sgavaemo nadpis={potok.zaglavie} className={lenti.length % 2 ? "" : "xl:col-span-2"}>
          <section className="cc-panel min-w-0 p-5">
            <VizRamka zaglavie={potok.zaglavie} pod={potok.pod} tablica={{ kolony: ["Стъпка", "Брой", "Дял"], redove: potok.redove }}>
              <RekaLenta className="rab-tri" etiket="От показване до лийд" etapi={potok.etapi} />
            </VizRamka>
          </section>
        </Sgavaemo>
      ) : null}
    </div>
  );
}
