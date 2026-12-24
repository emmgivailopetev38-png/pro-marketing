import type { JSX } from "react";

import { VizRamka } from "@/components/admin/viz/VizRamka";
import { VremeLiniya } from "@/components/admin/viz/VremeLiniya";
import { srokove } from "@/lib/admin/viz-pari/finansirane";
import { opitay } from "@/lib/admin/viz-pari/obshto";

import { NeStana, Panel } from "./Obshto";

/** /admin/finansirane: сроковете на програмите около „днес“. */
export function FinansiraneViz({ programs, dnes }: { programs: Parameters<typeof srokove>[0]; dnes: string }): JSX.Element {
  const d = opitay("finansirane", () => srokove(programs, dnes));
  if (!d) return <NeStana />;
  return (
    <Panel>
      <VizRamka zaglavie={d.zaglavie} pod={d.pod || undefined} tablica={d.lenti.length ? d.tablica : undefined} prazno={d.lenti.length ? null : "Когато влезе програма със срок, ще се види тук"}>
        <VremeLiniya vid="lenti" izvod={`${d.zaglavie}. ${d.pod}`} dnes={dnes} ot={d.ot} do={d.do} lenti={d.lenti} />
      </VizRamka>
    </Panel>
  );
}
