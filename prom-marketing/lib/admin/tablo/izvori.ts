import type { ContactStage } from "@/lib/contacts/types";

/** Етапите на сделката с български имена (общият STAGE_LABEL още пише „Lead“ и „Discovery“). */
export const ETAPI: readonly { kluch: ContactStage; ime: string }[] = [
  { kluch: "lead", ime: "Лийд" },
  { kluch: "contacted", ime: "В контакт" },
  { kluch: "discovery", ime: "Проучване" },
  { kluch: "presentation_sent", ime: "Презентация" },
  { kluch: "offer_sent", ime: "Оферта" },
  { kluch: "negotiating", ime: "Преговори" },
  { kluch: "won", ime: "Спечелен" },
];
export const imeNaEtap = (s: ContactStage): string => ETAPI.find((e) => e.kluch === s)?.ime ?? "Загубен";

export type Izvor = { kluch: string; ime: string; /** цялото име, където има място: таблицата и подсказките на реката */ dalgo?: string; /** токен, напр. „--iz-meta“ */ cvyat: string };
const I = {
  meta: { kluch: "meta", ime: "Meta реклама", cvyat: "--iz-meta" },
  sait: { kluch: "sait", ime: "Сайт", cvyat: "--iz-sait" },
  akademia: { kluch: "akademia", ime: "Академия", cvyat: "--iz-akademia" },
  cal: { kluch: "cal", ime: "Календар", cvyat: "--iz-cal" },
  rachno: { kluch: "rachno", ime: "Ръчно", dalgo: "Ръчно и от асистента", cvyat: "--iz-rachno" },
  afiliat: { kluch: "afiliat", ime: "Афилиейт", cvyat: "--iz-afiliat" },
  drugo: { kluch: "drugo", ime: "Друго", cvyat: "--iz-drugo" },
} satisfies Record<string, Izvor>;

const SAIT = new Set(["website_form", "booking_site", "site_chatbot", "konsultacia", "kampania"]);
const AKADEMIA = new Set(["akademia", "programa", "tombola_uebinar"]);

/**
 * Контактите, които не са дошли сами: личните на Ивайло и вписаните на ръка. Същото правило като
 * EXCLUDED_SOURCES в lib/team/dashboard.ts: за нов лийд, за темпото и за сушата не се броят.
 */
const NE_SAMI = new Set(["hermes", "manual"]);
export const doshalSam = (source: string | null | undefined): boolean => !NE_SAMI.has((source ?? "").trim().toLowerCase());

/** contacts.source → шестте групи на реката и „Друго“. Уебинарите са към Академията. */
export function izvorOt(source: string | null | undefined): Izvor {
  const s = (source ?? "").trim().toLowerCase();
  if (s === "meta_lead") return I.meta;
  if (SAIT.has(s) || s.startsWith("sait")) return I.sait;
  if (AKADEMIA.has(s) || s.startsWith("uebinar") || s.startsWith("webinar") || s.startsWith("razgovor")) return I.akademia;
  if (s === "cal_booking") return I.cal;
  if (s === "manual" || s === "hermes" || s === "ekip_ruchno" || s === "email") return I.rachno;
  if (s.startsWith("afiliat")) return I.afiliat;
  return I.drugo;
}

/** Подробните имена от старото табло: за разбивката „Откъде са всички активни“. */
const PODROBNO: Record<string, string> = {
  meta_lead: "Meta реклама",
  website_form: "Сайт",
  akademia: "Академия",
  cal_booking: "Календар",
  email: "Имейл",
  manual: "Ръчно",
  hermes: "Хермес, ръчно",
  ekip_ruchno: "Ръчно, от екипа",
  afiliat: "Афилиейт",
  afiliat_test: "Афилиейт (проба)",
  oferta: "Линк към оферта",
  presentation: "Презентация",
  kampania: "Въпросникът на кампанията",
};
export const podrobnoIme = (source: string): string => PODROBNO[source] ?? source;

/** Групите по брой, „Друго“ е последно; празните отпадат. */
export function poIzvori<T>(redove: readonly T[], izvorNa: (r: T) => string | null | undefined): (Izvor & { redove: T[] })[] {
  const m = new Map<string, Izvor & { redove: T[] }>();
  for (const r of redove) {
    const z = izvorOt(izvorNa(r));
    const g = m.get(z.kluch) ?? { ...z, redove: [] };
    g.redove.push(r);
    m.set(z.kluch, g);
  }
  return [...m.values()].sort((a, b) => Number(a.kluch === "drugo") - Number(b.kluch === "drugo") || b.redove.length - a.redove.length);
}
