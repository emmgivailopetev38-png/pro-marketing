import Link from "next/link";
import type { JSX } from "react";

import { Lenti } from "@/components/admin/viz/Lenti";
import { Toplinna } from "@/components/admin/viz/Toplinna";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import type { ExpenseRow } from "@/lib/crm/types";
import { opitay } from "@/lib/admin/viz-pari/obshto";
import { Sgavaemo } from "@/components/admin/viz-rabota/Sgavaemo";
import { razhodi } from "@/lib/admin/viz-pari/razhodi";
import { chislo } from "@/lib/viz/format";

import { NeStana, Panel } from "./Obshto";

/** /admin/expenses: категория по месец и най-големите категории. Следва ?view= (бизнес или лични). */
export function RazhodiViz({ rows, lichni, mesec }: { rows: ExpenseRow[]; lichni: boolean; mesec: string }): JSX.Element {
  const d = opitay("razhodi", () => razhodi(rows, lichni, mesec));
  if (!d) return <NeStana />;
  const { karta, kategorii } = d;
  const drugi = (
    <Link className="cc-btn" href={lichni ? "/admin/expenses?view=business" : "/admin/expenses?view=personal"}>
      {lichni ? "Виж бизнес разходите" : "Виж личните"}
    </Link>
  );
  return (
    <Panel>
      <VizRamka zaglavie={d.prazno ? (lichni ? "Лични покупки по месеци" : "Бизнес разходи по месеци") : karta.zaglavie} pod={d.prazno ? undefined : karta.pod} tablica={karta.tablica} deistvie={drugi} prazno={d.prazno}>
        <Toplinna izvod={karta.zaglavie} redove={karta.redove} kolony={karta.kolony} kolonyPalni={karta.kolonyPalni} stoinosti={karta.stoinosti} format={(n) => chislo(n)} chisla red={30} legenda={{ malko: "по-малко €", mnogo: "повече €" }} />
      </VizRamka>
      {d.prazno ? null : (
        <Sgavaemo vinagi vatre nadpis={kategorii.zaglavie} className="mt-5">
          <VizRamka zaglavie={kategorii.zaglavie} pod={kategorii.pod}>
            <Lenti izvod={kategorii.zaglavie} lenti={kategorii.lenti} cvyat="var(--viz-razhod)" format="evro" pokazhi={6} />
          </VizRamka>
        </Sgavaemo>
      )}
    </Panel>
  );
}
