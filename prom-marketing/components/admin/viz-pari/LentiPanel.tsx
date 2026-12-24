import type { JSX } from "react";

import { Lenti } from "@/components/admin/viz/Lenti";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import type { VizFormat } from "@/lib/viz/format";
import { opitay } from "@/lib/admin/viz-pari/obshto";
import type { LentiViz } from "@/lib/admin/viz-pari/ostanali";

import { NeStana, Panel } from "./Obshto";

/** Един панел с ленти: GPS по клиент, комисионни по човек, афилиейти по препоръки. */
export function LentiPanel(props: { ime: string; smetni: () => LentiViz; cvyat?: string; format?: VizFormat; prazno: string }): JSX.Element {
  const d = opitay(props.ime, props.smetni);
  if (!d) return <NeStana />;
  return (
    <Panel>
      <VizRamka zaglavie={d.zaglavie} pod={d.lenti.length ? d.pod : undefined} tablica={d.lenti.length ? d.tablica : undefined} prazno={d.lenti.length ? null : props.prazno}>
        <Lenti izvod={d.zaglavie} lenti={d.lenti} cvyat={props.cvyat} format={props.format} pokazhi={6} />
      </VizRamka>
    </Panel>
  );
}
