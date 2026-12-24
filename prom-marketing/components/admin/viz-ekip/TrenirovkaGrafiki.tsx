import { Prasten } from "@/components/admin/viz/Prasten";
import { Stalbove } from "@/components/admin/viz/Stalbove";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import { Sgavaemo } from "@/components/admin/viz-rabota/Sgavaemo";
import { ovladyano, sesii } from "@/lib/admin/viz-ekip/trenirovka";
import type { TrainingDashboard } from "@/lib/trening/types";
import { procent } from "@/lib/viz/format";

/** Колко е овладяно общо и как вървят последните тренировки. */
export function TrenirovkaGrafiki({ topics, history }: { topics: TrainingDashboard["topics"]; history: TrainingDashboard["history"] }) {
  const o = ovladyano(topics);
  const s = sesii(history);
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="cc-panel min-w-0 p-5">
        <VizRamka zaglavie={o.zaglavie} pod={o.prazno ? undefined : o.pod} prazno={o.prazno}>
          <a href="#training-topics" className="flex flex-wrap items-center gap-5 [&_.viz-cifra]:!text-3xl">
            <Prasten procent={o.dyal} razmer={132} tekst={procent(o.dyal, 0)} izvod={`${o.zaglavie}: ${o.pod}`} />
            <span className="text-base text-[var(--color-text-secondary)]">
              Изцяло овладени теми: <b>{o.celiTemi}</b> от <b>{o.temi}</b>
              <span className="mt-2 block text-sm text-[var(--color-accent-cyan)]">Избери тема надолу</span>
            </span>
          </a>
        </VizRamka>
      </section>
      <Sgavaemo nadpis={s.zaglavie}>
        <section className="cc-panel min-w-0 p-5">
          <VizRamka zaglavie={s.zaglavie} pod={s.prazno ? undefined : "Дял точни отговори по тренировка."} tablica={s.tablica} prazno={s.prazno}>
            <Stalbove izvod={s.izvod} serii={[{ ime: "Точни", cvyat: "var(--viz-voda)" }]} stalbove={s.stalbove} format="procent" chisla visochina={160} />
          </VizRamka>
        </section>
      </Sgavaemo>
    </div>
  );
}
