import { VizRamka } from "@/components/admin/viz/VizRamka";
import { VremeLiniya } from "@/components/admin/viz/VremeLiniya";
import type { proektiPoSrok } from "@/lib/admin/viz-rabota/proekti";
import { denOtNomer } from "@/lib/viz/format";
import { Panel } from "./Panel";

/** Над проектите: всеки активен проект по име около „днес“. Редът води до картата му долу. */
export function ProektiSektsia({ danni, dnes }: { danni: ReturnType<typeof proektiPoSrok>; dnes: number }) {
  return (
    <Panel etiket="Проектите по срок">
      <VizRamka zaglavie={danni.zaglavie} pod={danni.lenti.length ? danni.pod : undefined} tablica={danni.lenti.length ? danni.tablica : undefined} prazno={danni.lenti.length ? null : "Приета оферта прави проект сама и той излиза тук."}>
        <VremeLiniya vid="lenti" izvod={danni.zaglavie} dnes={denOtNomer(dnes)} lenti={danni.lenti} />
      </VizRamka>
    </Panel>
  );
}
