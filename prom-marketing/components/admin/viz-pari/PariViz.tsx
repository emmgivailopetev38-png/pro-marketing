import type { JSX } from "react";

import { VizRamka } from "@/components/admin/viz/VizRamka";
import { VremeLiniya } from "@/components/admin/viz/VremeLiniya";
import type { PariOverview } from "@/lib/crm/pari-data";
import { opitay } from "@/lib/admin/viz-pari/obshto";
import { padezhi, pariMeseci } from "@/lib/admin/viz-pari/pari";

import { NeStana, OgledaloPanel, Panel } from "./Obshto";

/** /admin/pari: месеците по банката и падежите до 31 дни. */
export function PariViz({ data }: { data: PariOverview }): JSX.Element {
  const m = opitay("pari", () => pariMeseci(data));
  const p = opitay("padezhi", () => padezhi(data.upcoming));
  return (
    <>
      {m ? <OgledaloPanel edro={m.edro} pod={m.pod} d={m.ogledalo} imena={{ vlezli: "От клиенти", izlezli: "Излезли", ostatak: "Резултат" }} prazno="Още няма движения по банката" /> : <NeStana />}
      {p ? (
        <Panel>
          <VizRamka zaglavie={p.zaglavie} pod={p.tochki.length ? p.pod : undefined} tablica={p.tablica} prazno={p.tochki.length ? null : "Няма вноски в следващите 31 дни"}>
            <VremeLiniya vid="tochki" izvod={`${p.zaglavie}. ${p.pod}`} dnes={data.today} tochki={p.tochki} format="evro" />
          </VizRamka>
        </Panel>
      ) : (
        <NeStana />
      )}
    </>
  );
}
