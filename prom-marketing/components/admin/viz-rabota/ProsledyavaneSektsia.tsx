import "./rabota.css";

import { Kofi } from "@/components/admin/viz/Kofi";
import { Stalbove } from "@/components/admin/viz/Stalbove";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import { napredPoDni, prosrocheni, type ProsledenRed } from "@/lib/admin/viz-rabota/prosledyavane";
import { DvaPanela, Panel } from "./Panel";
import { Sgavaemo } from "./Sgavaemo";

/** Над опашката: закъснелите обаждания по давност и обещаните за следващите 14 дни. */
export function ProsledyavaneSektsia({ rows, dnes, naFiltar }: { rows: ProsledenRed[]; dnes: number; naFiltar: (f: "overdue" | "today") => void }) {
  const p = prosrocheni(rows, dnes);
  const n = napredPoDni(rows, dnes);
  return (
    <DvaPanela>
      <Panel etiket="Закъснели обаждания">
        <VizRamka
          zaglavie={p.zaglavie}
          pod={p.naiStar ? `Най-дълго чака ${p.naiStar.ime}.` : undefined}
          tablica={p.broi ? p.tablica : undefined}
          prazno={p.broi ? null : "Никое обещано обаждане не е закъсняло."}
          deistvie={p.broi ? <button type="button" className="rab-link" onClick={() => naFiltar("overdue")}>Покажи ги</button> : undefined}
        >
          <Kofi izvod={p.zaglavie} kofi={p.kofi} format="broi" />
        </VizRamka>
      </Panel>
      <Sgavaemo nadpis={n.zaglavie}>
        <Panel etiket="Обаждания напред">
          <VizRamka
            zaglavie={n.zaglavie}
            pod={n.obshto ? n.pod : undefined}
            tablica={n.obshto ? n.tablica : undefined}
            prazno={n.obshto ? null : "Никой няма дата за обаждане в тези дни. Датата се слага от картона на човека."}
            deistvie={n.dnesBroi ? <button type="button" className="rab-link" onClick={() => naFiltar("today")}>Само за днес</button> : undefined}
          >
            <Stalbove izvod={n.zaglavie} serii={[{ ime: "Обаждания", cvyat: "var(--viz-voda)" }]} stalbove={n.stalbove} chisla visochina={150} />
          </VizRamka>
        </Panel>
      </Sgavaemo>
    </DvaPanela>
  );
}
