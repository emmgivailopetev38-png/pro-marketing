import { Lenti } from "@/components/admin/viz/Lenti";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import { klasatsia, type Kandidat } from "@/lib/admin/viz-ekip/igra";
import { broi, chislo } from "@/lib/viz/format";

/** Петимата кандидати с най-висок среден резултат. */
export function IgraGrafiki({ candidates }: { candidates: Kandidat[] }) {
  const k = klasatsia(candidates);
  return (
    <section className="cc-panel min-w-0 p-5">
      <VizRamka
        zaglavie={k.zaglavie}
        pod={k.prazno ? undefined : `Топ 5 по среден резултат от ${broi(k.sRezultat, "кандидат", "кандидати")} с резултат${k.bezRezultat ? `; ${chislo(k.bezRezultat)} още без` : ""}.`}
        tablica={k.tablica}
        prazno={k.prazno}
      >
        <Lenti izvod={k.izvod} lenti={k.lenti} />
      </VizRamka>
    </section>
  );
}
