import { izvodSrokove, VremeLiniya } from "@/components/admin/viz/VremeLiniya";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import { izvodBezSrok, podSrok, type Dostavka as Danni } from "@/lib/admin/tablo/dostavka";
import type { TabloModel } from "@/lib/admin/tablo/model";
import { broi, chislo, dataKratka, evro } from "@/lib/viz/format";

import { Chislo, Nesmetnato, Vrazka } from "./Obshti";

/** Толкова ленти се рисуват; „Числата“ носи всички заредени. */
const LENTI = 5;

/** „7 проекта, 2 закъсняват“; без срокове не твърди, че са навреме. */
export const izvodProekti = (d: Danni, sega: string): string => (d.lenti.length ? (izvodBezSrok(d) ?? izvodSrokove(d.lenti, sega)) : "Няма активни проекти");

export function Dostavka({ m }: { m: Pick<TabloModel, "dostavka" | "sega"> }) {
  const d = m.dostavka;
  if (!d) return <Nesmetnato zaglavie="Оферти и проекти" klas="tbl-shir-5" />;
  const izvod = izvodProekti(d, m.sega);
  const nikoySrok = d.bezSrok === d.aktivni;
  return (
    <section className="cc-panel p-5 tbl-shir-5 tbl-dostavka">
      <VizRamka
        zaglavie={izvod}
        pod={d.aktivni > LENTI ? `${chislo(LENTI)} ${nikoySrok ? "" : "с най-близък срок "}от ${broi(d.aktivni, "активен", "активни")}` : d.lenti.length && !nikoySrok ? "Спрямо днес, по краен срок" : undefined}
        deistvie={<Vrazka href="/admin/projects">Проекти</Vrazka>}
        prazno={d.lenti.length ? null : "Приетата оферта става проект и се появява тук"}
        tablica={d.lenti.length ? { kolony: ["Проект", "Срок", "Състояние"], redove: d.lenti.map((l) => [l.ime, l.srok ? dataKratka(l.srok) : "без срок", l.pod ?? ""]) } : undefined}
      >
        <VremeLiniya vid="lenti" izvod={izvod} dnes={m.sega} lenti={d.lenti.slice(0, LENTI)} />
      </VizRamka>
      <div className="tbl-red">
        <Chislo ime="Чакат отговор" stoinost={chislo(d.oferti)} pod={`оферти за ${evro(d.ofertiSuma)}`} href="/admin/offers" />
        <Chislo ime="Приети" stoinost={chislo(d.prieti)} pod="оферти, вече проекти" href="/admin/offers" />
        <Chislo ime="В работа" stoinost={chislo(d.aktivni)} pod={`проекти за ${evro(d.aktivniSuma)}`} href="/admin/projects" />
        <Chislo ime="Срок до днес" stoinost={chislo(d.zakasneli)} ton={d.zakasneli ? "trevoga" : undefined} pod={podSrok(d)} href="/admin/projects" />
      </div>
    </section>
  );
}
