import { Lenti } from "@/components/admin/viz/Lenti";
import { Stalbove } from "@/components/admin/viz/Stalbove";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import { Sgavaemo } from "@/components/admin/viz-rabota/Sgavaemo";
import { chakashti, temp } from "@/lib/admin/viz-ekip/belezhki";
import type { SystemNote } from "@/lib/team/system-notes";

const SERII = [
  { ime: "Получени", cvyat: "var(--viz-voda)" },
  { ime: "Приключени", cvyat: "var(--viz-ok)" },
];

/** Къде чакат бележките и смогваме ли с тях. */
export function BelezhkiGrafiki({ notes, areas, now }: { notes: SystemNote[]; areas: ReadonlyArray<{ key: string; label: string }>; now: Date }) {
  const c = chakashti(notes, areas);
  const t = temp(notes, now);
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="cc-panel min-w-0 p-5">
        <VizRamka zaglavie={c.zaglavie} pod={c.prazno ? undefined : "Нови и видени по област."} tablica={c.tablica} prazno={c.prazno}>
          <Lenti izvod={c.izvod} lenti={c.lenti} />
        </VizRamka>
      </section>
      <Sgavaemo nadpis={t.zaglavie}>
        <section className="cc-panel min-w-0 p-5">
          <VizRamka zaglavie={t.zaglavie} pod={t.prazno ? undefined : "Приключена значи направена или отхвърлена."} legenda={SERII} tablica={t.tablica} prazno={t.prazno}>
            <Stalbove izvod={t.izvod} serii={SERII} stalbove={t.stalbove} nezavarshen visochina={200} />
          </VizRamka>
        </section>
      </Sgavaemo>
    </div>
  );
}
