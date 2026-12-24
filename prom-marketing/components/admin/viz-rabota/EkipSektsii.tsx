import "./rabota.css";

import Link from "next/link";
import { Lenti } from "@/components/admin/viz/Lenti";
import { RekaLenta } from "@/components/admin/viz/RekaLenta";
import { Toplinna } from "@/components/admin/viz/Toplinna";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import type { studeni, zadachiPoHora } from "@/lib/admin/viz-rabota/ekip";
import type { obazhdaniya } from "@/lib/admin/viz-rabota/zvanene";
import { DvaPanela, Panel } from "./Panel";
import { Sgavaemo } from "./Sgavaemo";

/** /admin/zvanene: кога звъним и как свършват обажданията. */
export function ZvaneneSektsia({ danni }: { danni: ReturnType<typeof obazhdaniya> }) {
  const { karta, izhodi, obshto } = danni;
  return (
    <DvaPanela parvo="golyam">
      <Panel etiket="Обаждания по ден и час">
        <VizRamka zaglavie={karta.zaglavie} pod={obshto ? karta.pod : undefined} tablica={obshto ? karta.tablica : undefined} prazno={obshto ? null : "Щом запишеш обаждане, часовете ще се оцветят."}>
          <Toplinna izvod={karta.zaglavie} redove={karta.redove} redovePalni={karta.redovePalni} kolony={karta.kolony} kolonyPalni={karta.kolonyPalni} stoinosti={karta.stoinosti} sega={karta.sega} red={22} />
        </VizRamka>
      </Panel>
      <Sgavaemo nadpis={izhodi.zaglavie}>
        <Panel etiket="Изходи от обажданията">
          <VizRamka zaglavie={izhodi.zaglavie} pod={obshto ? izhodi.pod : undefined} prazno={obshto ? null : "Изходът се записва с бутоните под всеки човек."}>
            <Lenti izvod={izhodi.zaglavie} lenti={izhodi.lenti} />
          </VizRamka>
        </Panel>
      </Sgavaemo>
    </DvaPanela>
  );
}

/** /admin/zadachi: отворените по човек, със същите връзки като чиповете. */
export function ZadachiSektsia({ danni }: { danni: ReturnType<typeof zadachiPoHora> }) {
  return (
    <Panel etiket="Задачи по човек">
      <VizRamka zaglavie={danni.zaglavie} pod={danni.lenti.length ? danni.pod : undefined} tablica={danni.lenti.length ? danni.tablica : undefined} prazno={danni.lenti.length ? null : "Щом дадеш задача на някого, тя ще се вижда тук."}>
        <Lenti izvod={danni.zaglavie} lenti={danni.lenti} />
      </VizRamka>
    </Panel>
  );
}

/** /admin/studeni: пътят на фирмите до картон и къде има свободни. */
export function StudeniSektsia({ danni }: { danni: ReturnType<typeof studeni> }) {
  if (!danni.etapi[0].broi) return null;
  return (
    <DvaPanela>
      <Panel etiket="Пътят на студените фирми">
        <VizRamka zaglavie={danni.zaglavie} pod={danni.pod} tablica={danni.tablica} deistvie={danni.svobodni ? <Link prefetch={false} href="/admin/studeni?who=none" className="rab-link">Покажи ги</Link> : undefined}>
          <RekaLenta className="rab-chetiri" etiket="Студените фирми по стъпки" etapi={danni.etapi} />
        </VizRamka>
      </Panel>
      <Sgavaemo nadpis={danni.gradove.zaglavie}>
        <Panel etiket="Свободни по град">
          <VizRamka zaglavie={danni.gradove.zaglavie} pod={danni.gradove.lenti.length ? danni.gradove.pod : undefined} prazno={danni.gradove.lenti.length ? null : "Всичко е раздадено."}>
            <Lenti izvod={danni.gradove.zaglavie} lenti={danni.gradove.lenti} cvyat="var(--viz-neutral)" />
          </VizRamka>
        </Panel>
      </Sgavaemo>
    </DvaPanela>
  );
}
