import type { JSX } from "react";

import { Lenti } from "@/components/admin/viz/Lenti";
import { Stalbove } from "@/components/admin/viz/Stalbove";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import type { PaymentLike } from "@/lib/crm/accounting-metrics";
import { Sgavaemo } from "@/components/admin/viz-rabota/Sgavaemo";
import { opitay } from "@/lib/admin/viz-pari/obshto";
import { plashtania } from "@/lib/admin/viz-pari/plashtania";
import { evro } from "@/lib/viz/format";

import { Edro, NeStana, Panel } from "./Obshto";

/** /admin/payments: получено по месеци и колко още чака фактура. */
export function PlashtaniaViz({ payments, mesec }: { payments: PaymentLike[]; mesec: string }): JSX.Element {
  const d = opitay("plashtania", () => plashtania(payments, mesec));
  if (!d) return <NeStana />;
  const { meseci, svarzani } = d;
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <Panel>
        {meseci.prazno ? null : (
          <div className="mb-6">
            <Edro d={d.edro} />
          </div>
        )}
        <VizRamka zaglavie={meseci.prazno ? "Получени по месеци" : meseci.zaglavie} pod={meseci.prazno ? undefined : meseci.pod} tablica={meseci.tablica} prazno={meseci.prazno}>
          <Stalbove
            izvod={`${meseci.zaglavie}. Общо ${evro(d.edro.suma)} ${d.edro.sled}.`}
            serii={[{ ime: "Получени", cvyat: "var(--viz-zlato)" }]}
            stalbove={meseci.stalbove}
            sredno={meseci.sredno === null ? undefined : { stoinost: meseci.sredno, nadpis: `средно ${evro(meseci.sredno)}` }}
            nezavarshen
            format="evro"
            visochina={165}
          />
        </VizRamka>
      </Panel>
      <Sgavaemo nadpis={svarzani.zaglavie}>
        <Panel>
          <VizRamka zaglavie={svarzani.zaglavie} pod={svarzani.lenti.length ? svarzani.pod : undefined} prazno={svarzani.lenti.length ? null : "Появяват се от извлеченията и имейлите"}>
            <Lenti izvod={svarzani.zaglavie} lenti={svarzani.lenti} format="evro" />
          </VizRamka>
        </Panel>
      </Sgavaemo>
    </div>
  );
}
