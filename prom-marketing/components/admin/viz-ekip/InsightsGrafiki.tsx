import { Stalbove } from "@/components/admin/viz/Stalbove";
import { Toplinna } from "@/components/admin/viz/Toplinna";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import { Sgavaemo } from "@/components/admin/viz-rabota/Sgavaemo";
import { kade, PRIORITET_IME, temp } from "@/lib/admin/viz-ekip/insights";
import { INSIGHT_CATEGORY_LABEL } from "@/lib/crm/labels";
import type { InsightRow } from "@/lib/crm/types";

const SERII = [
  { ime: "Нови", cvyat: "var(--viz-voda)" },
  { ime: "Приключени", cvyat: "var(--viz-ok)" },
];

/** Къде гори и затварят ли се препоръките. */
export function InsightsGrafiki({ rows, now }: { rows: InsightRow[]; now: Date }) {
  const k = kade(rows, INSIGHT_CATEGORY_LABEL);
  const t = temp(rows, now);
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="cc-panel min-w-0 p-5">
        <VizRamka
          zaglavie={k.zaglavie}
          pod={k.prazno ? undefined : "Отворените препоръки по област и приоритет."}
          tablica={k.tablica}
          prazno={k.prazno}
          deistvie={
            <a href="#spisak" className="cc-btn">
              Към списъка
            </a>
          }
        >
          <Toplinna izvod={k.izvod} redove={k.redove} kolony={PRIORITET_IME} stoinosti={k.stoinosti} chisla red={32} />
        </VizRamka>
      </section>
      <Sgavaemo nadpis={t.zaglavie}>
        <section className="cc-panel min-w-0 p-5">
          <VizRamka zaglavie={t.zaglavie} pod={t.prazno ? undefined : "Приключена значи готова или отхвърлена."} legenda={SERII} tablica={t.tablica} prazno={t.prazno}>
            <Stalbove izvod={t.izvod} serii={SERII} stalbove={t.stalbove} nezavarshen visochina={200} />
          </VizRamka>
        </section>
      </Sgavaemo>
    </div>
  );
}
