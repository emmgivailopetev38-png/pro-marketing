import { NA_ZHIVO } from "./na-zhivo";
import { uebinarKluch } from "./prisastvie-rules";

/* ---------------------------------------------------------------------------
   Изданията на уебинара (30.11.2026, след ревизията на #418).

   NA_ZHIVO е СЛЕДВАЩОТО издание (страницата, писмата, Notifier). Екраните за
   звънене и таблото обаче трябва да показват изданието С ДАННИ — последното
   МИНАЛО: до деня на новия уебинар (вкл.) това е старото, от следващия ден —
   новото. Иначе след смяната на NA_ZHIVO групите за звънене изчезват точно в
   дните, в които се звъни.

   За следващо издание: добавя се ред тук (старото NA_ZHIVO остава като ред).
--------------------------------------------------------------------------- */

export interface Izdanie {
  slug: string;
  /** начало, ISO с часовата зона */
  dateISO: string;
  dateLabel: string;
  /** кратко, за табовете: „29.11“ */
  label: string;
  name: string;
}

export const IZDANIYA: readonly Izdanie[] = [
  {
    slug: "pokazhi-ne-prodavai",
    dateISO: "2026-11-29T19:00:00+02:00",
    dateLabel: "Неделя, 29 ноември 2026 г., от 19:00 ч.",
    label: "29.11",
    name: NA_ZHIVO.name,
  },
  {
    slug: NA_ZHIVO.slug,
    dateISO: NA_ZHIVO.dateISO,
    dateLabel: NA_ZHIVO.dateLabel,
    label: "03.12",
    name: NA_ZHIVO.name,
  },
];

/** Сегашното издание (NA_ZHIVO) като Izdanie — за /ekip/uebinar и синхрона. */
export const TEKUSHTO: Izdanie = IZDANIYA.find((i) => i.slug === NA_ZHIVO.slug) ?? IZDANIYA[IZDANIYA.length - 1];

/** Денят (Europe/Sofia, YYYY-MM-DD) на изданието — и ключът му в uebinar_prisastvie/uebinar_statistika. */
export const kluchNa = (i: Pick<Izdanie, "dateISO">): string => uebinarKluch(i.dateISO);

/**
 * Изданието, по което се звъни и се гледат числата: последното, чийто ДЕН вече е
 * минал (Europe/Sofia). Денят на новия уебинар още е на старото — новото влиза от
 * следващия ден. Ако нито едно не е минало — първото.
 */
export function activeZvaneneEdition(now: Date = new Date(), izdaniya: readonly Izdanie[] = IZDANIYA): Izdanie {
  const dnes = uebinarKluch(now.toISOString());
  const minali = [...izdaniya].filter((i) => kluchNa(i) < dnes).sort((a, b) => kluchNa(a).localeCompare(kluchNa(b)));
  return minali[minali.length - 1] ?? [...izdaniya].sort((a, b) => kluchNa(a).localeCompare(kluchNa(b)))[0];
}

/** По етикета от адреса (`?u=29.11`); непознат/липсващ → activeZvaneneEdition. */
export function izdaniePoLabel(label: string | undefined | null, now: Date = new Date()): Izdanie {
  return IZDANIYA.find((i) => i.label === label) ?? activeZvaneneEdition(now);
}
