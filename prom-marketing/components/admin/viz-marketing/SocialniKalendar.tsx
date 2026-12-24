import { Toplinna } from "@/components/admin/viz/Toplinna";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import type { Kalendar } from "@/lib/admin/viz-marketing/social";

/** 14 дни напред: по една клетка за мрежа и ден с броя насрочени постове. */
export function SocialniKalendar({ k }: { k: Kalendar }) {
  return (
    <section className="cc-panel p-5">
      <VizRamka zaglavie={k.zaglavie} pod={k.pod || undefined} prazno={k.prazno} tablica={k.tablica}>
        <Toplinna
          izvod={k.zaglavie}
          redove={k.redove}
          kolony={k.kolony}
          kolonyPalni={k.kolonyPalni}
          stoinosti={k.stoinosti}
          chisla
          legenda={{ malko: "нищо", mnogo: "повече постове" }}
          prazno="Насрочи пост от формата отдолу и той ще се появи тук."
        />
      </VizRamka>
    </section>
  );
}
