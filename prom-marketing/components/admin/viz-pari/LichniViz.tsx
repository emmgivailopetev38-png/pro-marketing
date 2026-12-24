import type { JSX } from "react";

import { Lenti } from "@/components/admin/viz/Lenti";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import type { FinanceOverview } from "@/lib/crm/personal-finance-data";
import { Sgavaemo } from "@/components/admin/viz-rabota/Sgavaemo";
import { lichni } from "@/lib/admin/viz-pari/lichni";
import { opitay } from "@/lib/admin/viz-pari/obshto";

import { NeStana, OgledaloPanel, Panel } from "./Obshto";

/** /admin/lichni-finansi: личните пари по месеци и къде отиват. */
export function LichniViz({ data }: { data: Pick<FinanceOverview, "months" | "personal"> }): JSX.Element {
  const d = opitay("lichni", () => lichni(data));
  if (!d) return <NeStana />;
  const meseci = <OgledaloPanel edro={d.edro} pod={d.pod} d={d.ogledalo} imena={{ vlezli: "Приходи", izlezli: "Разходи", ostatak: "Остатък" }} prazno="Още няма лични записи. Добави първия от формата долу." visochina={170} />;
  if (!d.kade.lenti.length) return meseci;
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      {meseci}
      <Sgavaemo nadpis={d.kade.zaglavie}>
        <Panel>
          <VizRamka zaglavie={d.kade.zaglavie} pod={d.kade.pod}>
            <Lenti izvod={d.kade.zaglavie} lenti={d.kade.lenti} cvyat="var(--viz-razhod)" format="evro" pokazhi={8} />
          </VizRamka>
        </Panel>
      </Sgavaemo>
    </div>
  );
}
