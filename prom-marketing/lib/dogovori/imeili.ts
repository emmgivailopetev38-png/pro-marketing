/**
 * Писмата до клиента по договора (24.12.2026): кодът, подписаното копие, потвърждението за отказ.
 * Тръгват сами, защото подписът и законът ги искат. Кратки и БЕЗ нито един линк: пощата увива
 * линковете, а писмо с код и линк прилича на измама. Чисти функции.
 */
import { escapeHtml } from "@/lib/text/escape";
import { dataBg, denSofia } from "./dati-rules";
import { FIRMA } from "./firma";
import { KOD_VALIDEN_MIN } from "./kod-rules";
import { STOINOSTI, broi } from "./stoinosti";

export interface Pismo {
  subject: string;
  html: string;
  text: string;
}

const CHAS = (iso: string) => new Intl.DateTimeFormat("bg-BG", { timeZone: "Europe/Sofia", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso)).replace(/\s*ч\.$/, "");
/** „24.12.2026 г., 15:04 ч.“ по София */
export const kogaBg = (iso: string) => `${dataBg(denSofia(iso))}, ${CHAS(iso)} ч.`;

/** Брандът е само рамка: без картинки и без линкове. Адресите стоят като обикновен текст. */
const LOGO = `<p style="margin:0 0 18px;font-size:17px;font-weight:bold;color:#0b1220;">Pro<span style="color:#0e7490;">Marketing</span></p>`;
const DOLU = `<p style="margin:22px 0 0;padding-top:12px;border-top:1px solid #cbd5e1;font-size:12px;color:#64748b;">${escapeHtml(`${FIRMA.ime} · ЕИК ${FIRMA.eik} · promarketing.pw · petevai.com`)}</p>`;
/** Търговецът, с когото клиентът е говорил: същият телефон като на страницата на договора. */
export type Vrazka = { ime: string; telefon: string } | null;
const podpis = (v?: Vrazka) => (v ? `Въпрос? ${v.ime}, ${v.telefon}\n${FIRMA.ime}` : `${FIRMA.ime}\n${FIRMA.telefon}`);

function pismo(subject: string, chasti: (string | { kod: string })[], vrazka?: Vrazka): Pismo {
  const redove = [...chasti, podpis(vrazka)];
  const html = redove
    .map((c) =>
      typeof c === "string"
        ? `<p style="margin:0 0 14px;">${escapeHtml(c).replace(/\n/g, "<br/>")}</p>`
        : `<p style="margin:0 0 14px;font-size:30px;font-weight:bold;letter-spacing:6px;">${escapeHtml(c.kod)}</p>`,
    )
    .join("");
  return {
    subject,
    // отпечатъкът е 64 знака без прекъсване: без пренасяне писмото излиза извън екрана на телефона
    html: `<div style="max-width:600px;word-break:break-word;overflow-wrap:anywhere;border-top:4px solid #0e7490;padding:18px 4px;font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#0b1220;">${LOGO}${html}${DOLU}</div>`,
    text: redove.map((c) => (typeof c === "string" ? c : c.kod)).join("\n\n"),
  };
}

/** Съгласието е дадено преди писмото: чл. 13, ал. 4 от ЗЕДЕУУ. */
export function pismoKod(a: { nomer: string; kod: string; tekst_sha256: string; vrazka?: Vrazka }): Pismo {
  return pismo(`Код за подпис на договор № ${a.nomer}`, [
    "Здравейте,",
    `Това е кодът, с който подписвате договор № ${a.nomer} с ${FIRMA.ime}:`,
    { kod: a.kod },
    `Въведете го на страницата на договора. Валиден е ${broi(KOD_VALIDEN_MIN, "минута", "минути")}.`,
    `С този код подписвате договор № ${a.nomer}. Отпечатък на текста (SHA-256): ${a.tekst_sha256}.`,
    "Преди да поискате кода, Вие се съгласихте на страницата за подписване договорът да бъде сключен в електронна форма и подписът с този код да има силата на саморъчен подпис (чл. 13, ал. 4 от ЗЕДЕУУ). Ако не сте били Вие, не въвеждайте кода и ни пишете.",
    "Не давайте кода на никого, включително на наш служител.",
  ], a.vrazka);
}

/** Копието на траен носител. PDF-ът е прикачен. */
export function pismoKopie(a: { nomer: string; ime: string; podpisan_at: string; potrebitel: boolean; posledenDen: string | null; pdf_sha256: string; adres: string; vrazka?: Vrazka }): Pismo {
  return pismo(`Подписан договор № ${a.nomer}`, [
    "Здравейте,",
    `Благодарим Ви. Договор № ${a.nomer} е подписан от ${a.ime} на ${kogaBg(a.podpisan_at)}`,
    "Прикачен е целият договор с приложенията. В края на файла е удостоверителният лист за подписването. Запазете файла.",
    `Отпечатък на прикачения файл (SHA-256): ${a.pdf_sha256}. Пазете това писмо: то е Вашето доказателство за съдържанието на договора.`,
    ...(a.potrebitel && a.posledenDen
      ? [`Можете да се откажете от договора до ${dataBg(a.posledenDen)} включително, без да посочвате причина: с формуляра в договора, с отговор на това писмо или онлайн на адрес:\n${a.adres.replace(/^https?:\/\//, "")}`]
      : ["Ако имате въпрос, отговорете на това писмо."]),
  ], a.vrazka);
}

/** Потвърждението по чл. 52а ЗЗП: съдържанието на отказа, датата и часът. */
export function pismoOtkaz(a: { nomer: string; ime: string; zaglavie: string; podpisan_at: string | null; otkaz_at: string; vrazka?: Vrazka }): Pismo {
  return pismo(`Получихме отказа Ви от договор № ${a.nomer}`, [
    "Здравейте,",
    `Потвърждаваме, че на ${kogaBg(a.otkaz_at)} получихме следното изявление:`,
    `„Аз, ${a.ime}, се отказвам от договор № ${a.nomer} („${a.zaglavie}“), ${a.podpisan_at ? `сключен на ${dataBg(denSofia(a.podpisan_at))}` : "подписан на хартия"}“`,
    `Договорът е прекратен. Дължимите суми ще Ви върнем до ${broi(STOINOSTI.vrashtane_dni, "ден", "дни")} от получаването на отказа, по начина, по който сте платили. Ако сте поискали програмата да започне по-рано, се приспада само частта за изминалите дни, както е описано в договора.`,
    "Запазете това писмо. Ако имате въпрос, отговорете на него.",
  ], a.vrazka);
}

/** Само че изявлението е получено: името не съвпада или договорът още не се води подписан. Отива само до имейла от договора. */
export function pismoZayavenOtkaz(a: { nomer: string; ime: string; zaglavie: string; zayaven_at: string; vrazka?: Vrazka }): Pismo {
  return pismo(`Получихме изявление за отказ от договор № ${a.nomer}`, [
    "Здравейте,",
    `Потвърждаваме, че на ${kogaBg(a.zayaven_at)} на страницата на договора получихме следното изявление:`,
    `„Аз, ${a.ime}, се отказвам от договор № ${a.nomer} („${a.zaglavie}“)“`,
    "Ще го проверим и ще Ви отговорим. Датата и часът на изявлението се пазят и срокът за отказ се брои по тях.",
    "Ако не сте го изпратили Вие, отговорете на това писмо. Запазете го.",
  ], a.vrazka);
}
