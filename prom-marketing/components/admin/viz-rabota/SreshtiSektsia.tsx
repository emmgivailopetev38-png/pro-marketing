import { DenOs } from "@/components/admin/viz/DenOs";
import { Stalbove } from "@/components/admin/viz/Stalbove";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import type { dnesPoChasove, sedmicaNapred } from "@/lib/admin/viz-rabota/sreshti";
import { DvaPanela, Panel } from "./Panel";
import { Sgavaemo } from "./Sgavaemo";

/** Над срещите: днешният ден по часове и следващите седем дни. */
export function SreshtiSektsia({ den, sedmica }: { den: ReturnType<typeof dnesPoChasove>; sedmica: ReturnType<typeof sedmicaNapred> }) {
  return (
    <DvaPanela parvo="golyam">
      <Panel etiket="Днешният ден">
        <VizRamka zaglavie={den.zaglavie}>
          <DenOs izvod={den.zaglavie} sreshti={den.sreshti} sega={den.sega} bezSreshti="Денят е свободен" />
        </VizRamka>
      </Panel>
      <Sgavaemo nadpis={sedmica.zaglavie}>
        <Panel etiket="Следващите седем дни">
          <VizRamka zaglavie={sedmica.zaglavie} pod={sedmica.pod} tablica={sedmica.obshto ? sedmica.tablica : undefined} prazno={sedmica.obshto ? null : "Още никой не си е записал час за тези дни."}>
            <Stalbove izvod={sedmica.zaglavie} serii={[{ ime: "Срещи", cvyat: "var(--reka-2)" }]} stalbove={sedmica.stalbove} chisla visochina={150} />
          </VizRamka>
        </Panel>
      </Sgavaemo>
    </DvaPanela>
  );
}
