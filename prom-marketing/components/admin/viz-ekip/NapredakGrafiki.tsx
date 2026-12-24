import { Lenti } from "@/components/admin/viz/Lenti";
import { Stalbove } from "@/components/admin/viz/Stalbove";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import { Sgavaemo } from "@/components/admin/viz-rabota/Sgavaemo";
import { obazhdaniaPoDni, sravnenie } from "@/lib/admin/viz-ekip/napredak";
import type { NapredakAll } from "@/lib/team/napredak-rules";
import { denSofia } from "@/lib/viz/format";

/** Хората един под друг в един мащаб и обажданията по дни. */
export function NapredakGrafiki({ all, who }: { all: NapredakAll; who: string | null }) {
  const s = sravnenie(all, who);
  const d = obazhdaniaPoDni(all, denSofia(all.to));
  const kolona = (ime: string, lenti: typeof s.obazhdania) => (
    <div className="min-w-0">
      <h4 className="mb-1 text-sm font-bold text-[var(--color-text-secondary)]">{ime}</h4>
      <Lenti izvod={`${ime} по човек`} lenti={lenti} />
    </div>
  );
  return (
    <div className="space-y-4">
      <section className="cc-panel min-w-0 p-5">
        <VizRamka
          zaglavie={s.zaglavie}
          pod={s.prazno ? undefined : "Стрелката е спрямо предходния равен период. Натисни човек, за да видиш таблото му."}
          tablica={s.tablica}
          prazno={s.prazno}
        >
          <div className="grid gap-6 lg:grid-cols-3">
            {kolona("Обаждания", s.obazhdania)}
            <Sgavaemo vatre nadpis="Говорихме и записани срещи" className="lg:col-span-2">
              <div className="grid gap-6 lg:grid-cols-2">
                {kolona("Говорихме", s.govorihme)}
                {kolona("Записани срещи", s.sreshti)}
              </div>
            </Sgavaemo>
          </div>
        </VizRamka>
      </section>
      <Sgavaemo vinagi nadpis={d.zaglavie}>
        <section className="cc-panel min-w-0 p-5">
          <VizRamka
            zaglavie={d.zaglavie}
            pod={d.prazno ? undefined : "Обажданията от дневния отчет, последните 10 дни."}
            legenda={d.serii}
            tablica={d.tablica}
            prazno={d.prazno}
          >
            <Stalbove izvod={d.izvod} vid="natrupani" serii={d.serii} stalbove={d.stalbove} nezavarshen={d.nezavarshen} visochina={200} chisla />
          </VizRamka>
        </section>
      </Sgavaemo>
    </div>
  );
}
