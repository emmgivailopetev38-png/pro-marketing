import "@/components/admin/viz-rabota/rabota.css";

import { Lenti } from "@/components/admin/viz/Lenti";
import { RekaLenta } from "@/components/admin/viz/RekaLenta";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import { Sgavaemo } from "@/components/admin/viz-rabota/Sgavaemo";
import { iztochnici, potok } from "@/lib/admin/viz-ekip/konversii";
import type { FunnelCounts } from "@/lib/crm/konversii";

/** Потокът по стъпките и лийдовете по източник — над таблиците на „Конверсии“. */
export function KonversiiGrafiki({ funnel, bySource, days }: { funnel: FunnelCounts; bySource: Array<{ key: string; funnel: FunnelCounts }>; days: number }) {
  const p = potok(funnel, days);
  const i = iztochnici(bySource);
  return (
    <div className="grid items-stretch gap-4 min-[1400px]:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
      <section className="cc-panel min-w-0 p-5">
        <VizRamka
          zaglavie={p.zaglavie}
          pod={p.prazno ? undefined : `Лийдовете от последните ${days} дни и докъде са стигнали. Коралът е най-слабата стъпка.`}
          tablica={p.tablica}
          prazno={p.prazno}
        >
          <RekaLenta className="rab-sedem" etiket="Конверсии по стъпки" etapi={p.etapi} />
        </VizRamka>
      </section>
      <Sgavaemo nadpis={i.zaglavie}>
        <section className="cc-panel min-w-0 p-5">
          <VizRamka zaglavie={i.zaglavie} pod={i.prazno ? undefined : "Вдясно е колко срещи са дали."} tablica={i.tablica} prazno={i.prazno}>
            <Lenti izvod={i.izvod} lenti={i.lenti} pokazhi={3} />
          </VizRamka>
        </section>
      </Sgavaemo>
    </div>
  );
}
