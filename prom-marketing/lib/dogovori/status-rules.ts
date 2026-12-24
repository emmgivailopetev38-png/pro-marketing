/** Статусите на договора, какво е позволено при всеки и сроковете (24.12.2026). Чисти правила. */
import { denSofia, kamRaboten, plusDni } from "./dati-rules";
import { STOINOSTI } from "./stoinosti";
import type { DogovorStatus, DogovorVid } from "./tipove";

/** Това, което се показва: записаният статус или „изтекъл“. */
export type EfektivenStatus = DogovorStatus | "iztekal";

export const STATUS_ETIKET: Record<EfektivenStatus, string> = {
  chernova: "чернова",
  izpraten: "изпратен",
  otvoren: "отворен",
  podpisan: "подписан",
  podpisan_harti: "подписан на хартия",
  otkazan: "отказан",
  otkaz_potrebitel: "отказ от потребителя",
  iztekal: "изтекъл",
  anuliran: "анулиран",
};

/** Тоновете на ekBadge от components/ekip/ui.tsx. */
export const STATUS_TON: Record<EfektivenStatus, "amber" | "rose" | "violet" | "emerald" | "sky" | "neutral"> = {
  chernova: "neutral",
  izpraten: "sky",
  otvoren: "violet",
  podpisan: "emerald",
  podpisan_harti: "emerald",
  otkazan: "rose",
  otkaz_potrebitel: "rose",
  iztekal: "amber",
  anuliran: "neutral",
};

/** Линкът важи до края на деня valid_until по София. Само неподписан договор може да изтече. */
export function efektivenStatus(status: DogovorStatus, valid_until: string | null, dnes: string = denSofia()): EfektivenStatus {
  return (status === "izpraten" || status === "otvoren") && valid_until !== null && valid_until < dnes ? "iztekal" : status;
}

export type DogovorDeistvie =
  | "redaktirai"
  | "izprati"
  | "podpishi"
  | "otkazhi"
  | "udalzhi"
  | "anulirai"
  | "harti"
  | "otkaz_potrebitel";

const NEPODPISAN: readonly EfektivenStatus[] = ["izpraten", "otvoren", "iztekal"];
const DEISTVIA: Record<DogovorDeistvie, readonly EfektivenStatus[]> = {
  redaktirai: ["chernova"],
  izprati: ["chernova"],
  /** клиентът, на страницата */
  podpishi: ["izpraten", "otvoren"],
  otkazhi: ["izpraten", "otvoren"],
  udalzhi: NEPODPISAN,
  anulirai: ["chernova", ...NEPODPISAN],
  /** само изпратен: текстът вече е замразен и се знае какво е подписано */
  harti: NEPODPISAN,
  /** и срокът се проверява: mozheOtkazPotrebitel */
  otkaz_potrebitel: ["podpisan", "podpisan_harti"],
};
export const mozheDa = (status: EfektivenStatus, d: DogovorDeistvie) => DEISTVIA[d].includes(status);

/** Последният ден за отказ: 14 дни от деня на подписване; свършва ли в почивен ден — следващият работен. */
export function posledenDenZaOtkaz(podpisan_at: string): string {
  const den = /^\d{4}-\d{2}-\d{2}$/.test(podpisan_at) ? podpisan_at : denSofia(podpisan_at);
  return kamRaboten(plusDni(den, STOINOSTI.otkaz_dni));
}

/** Датата на хартията е вписана от търговеца, а собственикът още не я е потвърдил: по нея не се отказва „изтекъл срок“. */
export const dataChaka = (d: { status: DogovorStatus; harti_potvardena_at?: string | null }) => d.status === "podpisan_harti" && !d.harti_potvardena_at;

/** Показва ли се „Откажете се от договора тук“ (чл. 52а ЗЗП). Само за потребителския договор. */
export function mozheOtkazPotrebitel(d: { obrazec_vid: DogovorVid; status: DogovorStatus; podpisan_at: string | null; harti_potvardena_at?: string | null }, sega: Date = new Date()): boolean {
  if (d.obrazec_vid !== "akademia_fl" || !mozheDa(d.status, "otkaz_potrebitel") || d.podpisan_at === null) return false;
  return dataChaka(d) || denSofia(sega) <= posledenDenZaOtkaz(d.podpisan_at);
}

/**
 * „Подписали сте на хартия? Откажете се от договора тук“: потребителят държи подписана хартия, която
 * ние още не сме отбелязали. Без него чл. 52а ЗЗП би зависел от това кога търговецът ще я впише.
 * Важи до OTKAZ_HARTI_DNI след края на линка: оттам нататък старият линк не приема изявления.
 */
export const OTKAZ_HARTI_DNI = 30;
export const mozheOtkazHarti = (d: { obrazec_vid: DogovorVid; status: DogovorStatus; valid_until: string | null }, dnes: string = denSofia()) =>
  d.obrazec_vid === "akademia_fl" && (d.status === "izpraten" || d.status === "otvoren") && d.valid_until !== null && dnes <= plusDni(d.valid_until, OTKAZ_HARTI_DNI);

/** Колко дни след подписа линкът още показва текста. Клиентът има копието в пощата си; после се вижда само статусът. */
export const TEKST_SLED_PODPIS_DNI = 30;
/** Вижда ли се текстът на договора на адреса без вход. Чака ли подпис: да. След подпис: докато тече срокът, а за Академията поне до последния ден за отказ. */
export function vizhdaTekst(d: { obrazec_vid: DogovorVid; status: DogovorStatus; valid_until: string | null; podpisan_at: string | null; harti_potvardena_at?: string | null; otkaz_potrebitel_at?: string | null }, dnes: string = denSofia()): boolean {
  const s = efektivenStatus(d.status, d.valid_until, dnes);
  if (s === "izpraten" || s === "otvoren") return true;
  if (s !== "podpisan" && s !== "podpisan_harti" && s !== "otkaz_potrebitel") return false;
  const ot = d.otkaz_potrebitel_at ?? d.podpisan_at;
  if (dataChaka(d) || !ot) return true;
  const kray = plusDni(denSofia(ot), TEKST_SLED_PODPIS_DNI);
  const otkaz = d.obrazec_vid === "akademia_fl" && d.podpisan_at ? posledenDenZaOtkaz(d.podpisan_at) : kray;
  return dnes <= (otkaz > kray ? otkaz : kray);
}

/** 17, създаден 2026 г. по София → „Д-2026-017“. */
export function dogovorNomer(nomer: number, created_at: string): string {
  return `Д-${denSofia(created_at).slice(0, 4)}-${String(nomer).padStart(3, "0")}`;
}

export const eDogovorToken = (s: unknown): s is string => typeof s === "string" && /^[a-z2-9]{24,40}$/.test(s);
