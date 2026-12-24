import type { JSX } from "react";

import { Kofi } from "@/components/admin/viz/Kofi";
import { Lenti } from "@/components/admin/viz/Lenti";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import type { InvoiceRow } from "@/lib/crm/types";
import { Sgavaemo } from "@/components/admin/viz-rabota/Sgavaemo";
import { vzemaniya } from "@/lib/admin/viz-pari/fakturi";
import { opitay } from "@/lib/admin/viz-pari/obshto";

import { Dvoyka, Edro, NeStana, Panel } from "./Obshto";

/** /admin/invoices: колко закъсняват парите и кой дължи най-много. */
export function FakturiViz({ rows, paid, dnes }: { rows: InvoiceRow[]; paid: Map<string, number>; dnes: string }): JSX.Element {
  const d = opitay("fakturi", () => vzemaniya(rows, paid, dnes));
  if (!d) return <NeStana />;
  const { davnost, dlazhnitsi } = d;
  if (d.obshto <= 0)
    return (
      <Panel>
        <VizRamka zaglavie={davnost.zaglavie} pod={davnost.pod || undefined} prazno="Тук ще се виждат неплатените фактури по закъснение">
          {null}
        </VizRamka>
      </Panel>
    );
  return (
    <Dvoyka>
      <Panel>
        <div className="mb-6">
          <Edro d={{ predi: "Дължат ни", suma: d.obshto, sled: "" }} />
        </div>
        <VizRamka zaglavie={davnost.zaglavie} pod={davnost.pod} tablica={davnost.tablica}>
          <Kofi izvod={davnost.zaglavie} kofi={davnost.kofi} format="evro" />
        </VizRamka>
      </Panel>
      <Sgavaemo nadpis={dlazhnitsi.zaglavie}>
        <Panel>
          <VizRamka zaglavie={dlazhnitsi.zaglavie} pod={dlazhnitsi.pod} tablica={dlazhnitsi.tablica}>
            <Lenti izvod={dlazhnitsi.zaglavie} lenti={dlazhnitsi.lenti} format="evro" pokazhi={5} />
          </VizRamka>
        </Panel>
      </Sgavaemo>
    </Dvoyka>
  );
}
