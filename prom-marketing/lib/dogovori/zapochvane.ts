/** Трите реда за Академията (24.12.2026): до кога е отказът, поискано ли е започване и кога най-рано се дава достъп. */
import { dataBg, denSofia, eData, plusDni } from "./dati-rules";
import { posledenDenZaOtkaz } from "./status-rules";
import type { DogovorRed } from "./tipove";

export function zapochvane(d: Pick<DogovorRed, "obrazec_vid" | "podpisan_at" | "danni" | "saglasia" | "harti_zapochni_vednaga">): { etiket: string; stoinost: string }[] {
  if (d.obrazec_vid !== "akademia_fl" || !d.podpisan_at) return [];
  const p = d.danni.poleta;
  const kray = posledenDenZaOtkaz(d.podpisan_at);
  const kredit = p.nachin_plashtane === "kredit";
  const iska = !kredit && (d.harti_zapochni_vednaga ?? d.saglasia?.find((s) => s.klyuch === "zapochni_vednaga")?.prieto ?? false);
  const ot = iska ? denSofia(d.podpisan_at) : plusDni(kray, 1);
  const nachalo = eData(p.nachalo) ? p.nachalo : ot;
  return [
    { etiket: "Право на отказ до", stoinost: `${dataBg(kray)} включително` },
    { etiket: "Искане за започване в срока за отказ", stoinost: iska ? "да" : "не" },
    { etiket: "Достъп най-рано от", stoinost: kredit ? "след уведомлението на банката и 14-те дни по члена за кредита" : `${dataBg(nachalo > ot ? nachalo : ot)}, след първото плащане` },
  ];
}

/** „Какво следва“ за клиента след подписа (24.12.2026). Само стъпки, които стоят и в договора. */
export function kakvoSledva(d: Parameters<typeof zapochvane>[0]): string[] {
  const kopie = "Копие от договора идва на имейла Ви.";
  const p = d.danni.poleta;
  if (d.obrazec_vid === "akademia_fl") {
    const dostap = zapochvane(d).find((x) => x.etiket.startsWith("Достъп"))?.stoinost;
    return p.nachin_plashtane === "kredit"
      ? [kopie, "Банката ни уведомява, че кредитът е отпуснат.", "Програмата започва след сроковете за отказ, описани в договора."]
      : [kopie, "Изпращаме Ви данните за първото плащане.", ...(dostap ? [`Достъп до програмата: най-рано от ${dostap}.`] : [])];
  }
  const faktura = "Изпращаме Ви фактура или проформа за първото плащане.";
  if (d.obrazec_vid === "mesechni") return [kopie, faktura, `Услугите тръгват ${eData(p.nachalo) ? `от ${dataBg(p.nachalo)}` : "на датата от договора"}, щом постъпи плащането и имаме нужните достъпи.`];
  if (d.obrazec_vid === "obuchenie_firma") return [kopie, faktura, "Изпращате ни списъка с обучаемите. Първата среща е след първото плащане."];
  return [kopie, faktura, "Започваме работа, щом постъпи плащането и имаме нужните достъпи и материали."];
}
