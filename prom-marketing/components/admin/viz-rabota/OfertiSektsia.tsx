import "./rabota.css";

import { Lenti } from "@/components/admin/viz/Lenti";
import { RekaLenta } from "@/components/admin/viz/RekaLenta";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import type { chakashtiOferti, lentaOferti } from "@/lib/admin/viz-rabota/oferti";
import { DvaPanela, Panel } from "./Panel";
import { Sgavaemo } from "./Sgavaemo";

/** Над офертите: къде е всяка и коя чака отговор най-дълго. */
export function OfertiSektsia({ lenta, chakat }: { lenta: ReturnType<typeof lentaOferti>; chakat: ReturnType<typeof chakashtiOferti> }) {
  const imaNeshto = lenta.tablica.redove.some((r) => r[1] !== 0);
  return (
    <DvaPanela>
      <Panel etiket="Оферти по статус">
        <VizRamka zaglavie={lenta.zaglavie} pod={imaNeshto ? lenta.pod : undefined} tablica={imaNeshto ? lenta.tablica : undefined} prazno={imaNeshto ? null : "Първата оферта ще се появи тук."}>
          <RekaLenta className="rab-chetiri" etiket="Оферти по статус" etapi={lenta.etapi} />
        </VizRamka>
      </Panel>
      <Sgavaemo nadpis={chakat.zaglavie}>
        <Panel etiket="Оферти, които чакат отговор">
          <VizRamka zaglavie={chakat.zaglavie} pod={chakat.broi ? chakat.pod : undefined} tablica={chakat.broi ? chakat.tablica : undefined} prazno={chakat.lenti.length ? null : "Тук излизат пратените оферти, по които още няма отговор."}>
            <Lenti izvod={chakat.zaglavie} lenti={chakat.lenti} format="dni" />
          </VizRamka>
        </Panel>
      </Sgavaemo>
    </DvaPanela>
  );
}
