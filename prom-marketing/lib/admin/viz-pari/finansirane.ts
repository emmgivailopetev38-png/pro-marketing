/** /admin/finansirane: сроковете на отворените и предстоящите програми около „днес“. */
import type { VremeLenta } from "@/components/admin/viz/VremeLiniya";
import type { VizTablica } from "@/components/admin/viz/VizRamka";
import { ACTIVE_STATUSES, deadlineStrip, deadlineText, URGENT_DAYS, type SortableProgram } from "@/lib/finansirane/finansirane-rules";
import { broi, dataKratka, denNomer, denOtNomer, preDni } from "@/lib/viz/format";

type Programa = SortableProgram & { open_date: string | null; for_us: boolean | null; matches: { total: number } };

export const NAI_MNOGO = 10;

export type FinansiraneViz = { zaglavie: string; pod: string; lenti: VremeLenta[]; ot: string; do: string; tablica: VizTablica };

/** Същият списък като „по срок“ на страницата: активните с непрескочен срок, най-близкият първи. */
export function srokove(programs: readonly Programa[], dnes: string): FinansiraneViz {
  const strip = deadlineStrip([...programs], dnes);
  const dnesN = denNomer(dnes) ?? 0;
  const dniDo = (p: Programa) => (denNomer(p.deadline) ?? dnesN) - dnesN;
  const speshni = strip.filter((p) => dniDo(p) <= URGENT_DAYS);
  const parva = strip[0];
  const pokazani = strip.slice(0, NAI_MNOGO);
  const bezSrok = programs.filter((p) => (ACTIVE_STATUSES as readonly string[]).includes(p.status) && !p.deadline).length;
  const kray = Math.max(30, ...pokazani.map(dniDo));
  return {
    zaglavie: speshni.length ? `${broi(speshni.length, "програма затваря", "програми затварят")} до ${URGENT_DAYS} дни` : parva ? `Най-близкият срок е ${preDni(-dniDo(parva))}` : "Няма програма с бъдещ срок",
    pod: [
      parva ? `Първа е „${parva.name}“, до ${dataKratka(parva.deadline, true)}.` : "",
      bezSrok ? `Още ${broi(bezSrok, "програма е", "програми са")} без краен срок.` : "",
      strip.length > pokazani.length ? `Тук са първите ${pokazani.length} от ${strip.length}, останалите са в списъка долу.` : "",
    ].filter(Boolean).join(" "),
    lenti: pokazani.map((p) => ({
      ime: p.name,
      pod: [p.for_us ? "За нас" : "За клиенти", p.matches.total ? broi(p.matches.total, "човек", "души") : ""].filter(Boolean).join(", "),
      nachalo: p.open_date,
      srok: p.deadline,
      href: `#${p.key}`,
    })),
    /* До 30 дни назад и до 10 месеца напред, иначе една далечна програма смачква останалите. */
    ot: denOtNomer(dnesN - 30),
    do: denOtNomer(dnesN + Math.min(300, kray + 5)),
    tablica: { kolony: ["Програма", "Отваря", "Срок", "Остават"], redove: strip.map((p) => [p.name, p.open_date ? dataKratka(p.open_date, true) : "няма дата", dataKratka(p.deadline, true), deadlineText(p.deadline, dnes)]) },
  };
}
