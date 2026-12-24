/**
 * Кой подписва за клиента (24.12.2026). Чисти правила, ползват се и в браузъра.
 * ЕТ, свободна професия и потребител подписват лично. При организация друг човек минава само
 * като законен представител или с пълномощно; това се записва и управителят ни се известява.
 */
import { dataBg, eData } from "./dati-rules";
import { KLIENTI_ORGANIZACIA, type KlientVid } from "./tipove";

export const eOrganizacia = (v: KlientVid) => (KLIENTI_ORGANIZACIA as readonly string[]).includes(v);

const dumi = (s: string) =>
  s
    .toLocaleLowerCase("bg")
    .replace(/(?<!\p{L})(?:инж|арх|адв|д-р|проф|доц|г-н|г-жа)(?!\p{L})\.?/gu, " ")
    .split(/[^\p{L}]+/u)
    .filter(Boolean);
/**
 * Първата вписана дума е личното име, последната е фамилията: „Примеров Иван“ и „Петров Примеров“ не минават за „Иван Петров Примеров“.
 * При ЕТ и свободна професия името на човека е вътре в името на фирмата: „ЕТ „Пример – Иван Петров Примеров““.
 */
export function sashtotoIme(vpisano: string, vDogovora: string, klient_vid?: KlientVid): boolean {
  const v = dumi(vpisano);
  if (v.length < 2) return false;
  const [lichno, familia] = [v[0], v.at(-1)!];
  if (klient_vid !== "et" && klient_vid !== "svobodna_profesia") {
    const d = dumi(vDogovora);
    return d.length > 1 && d[0] === lichno && d.at(-1) === familia;
  }
  // тирето с интервали дели фирмата от човека; в частта лично, бащино и фамилия са една до друга
  return vDogovora.split(/\s[–—-]\s/).some((chast) => {
    const d = dumi(chast);
    return d.some((x, i) => x === lichno && (d[i + 1] === familia || d[i + 2] === familia));
  });
}

/** Вписаните представляващи: „Иван Петров Примеров, Петър Иванов Пробен“ или с „и“. Част, която не е име („с пълномощно от…“), не се брои. */
export const imenaPredstavlyavashti = (s: string): string[] =>
  s
    .split(/\s*[,;]\s*|\s+и\s+/u)
    .map((x) => x.trim())
    .filter((x) => /^(?:\p{Ll}[\p{L}-]{0,4}\.?\s*)?\p{Lu}[\p{L}.-]*\s+\p{Lu}/u.test(x));

export const KACHESTVO_IZBOR = [
  { v: "zakonen", etiket: "законен представител" },
  { v: "palnomoshtnik", etiket: "пълномощник с пълномощно" },
  { v: "drugo", etiket: "друго" },
] as const;
export type KachestvoVid = "vpisan" | "zakonen" | "palnomoshtnik";
export interface Kachestvo {
  /** „vpisan“ = човекът, посочен в договора */
  vid: KachestvoVid;
  /** дата на пълномощното */
  data?: string;
}
export interface KachestvoVhod {
  vid: string;
  data?: string;
}

export function kachestvoTekst(k: Kachestvo, dlazhnost: string | null): string {
  const d = dlazhnost ? `, ${dlazhnost}` : "";
  if (k.vid === "zakonen") return `законен представител${d} (по негово изявление; в договора е вписан друг човек)`;
  if (k.vid === "palnomoshtnik") return `пълномощник с пълномощно от ${k.data ? dataBg(k.data) : "неизвестна дата"}${d} (по негово изявление)`;
  return dlazhnost ? `представляващият, вписан в договора${d}` : "лично, като страната, вписана в договора";
}

/** Какво качество се записва или коя е грешката, по ключ на поле. */
export function proveriPodpisvasht(
  d: { klient_vid: KlientVid; klient_ime: string; predstavlyavasht: string; dnes: string },
  v: { ime: string; dlazhnost: string; kachestvo?: KachestvoVhod | null },
): { ok: true; kachestvo: Kachestvo } | { ok: false; poleta: Record<string, string> } {
  if (!eOrganizacia(d.klient_vid))
    return sashtotoIme(v.ime, d.klient_ime, d.klient_vid)
      ? { ok: true, kachestvo: { vid: "vpisan" } }
      : { ok: false, poleta: { ime: `Договорът се подписва лично от ${d.klient_ime}. Ако подписвате с пълномощно, свържете се с нас.` } };
  if (!v.dlazhnost) return { ok: false, poleta: { dlazhnost: "Впишете длъжността си" } };
  if (sashtotoIme(v.ime, d.predstavlyavasht)) return { ok: true, kachestvo: { vid: "vpisan" } };
  const vid = v.kachestvo?.vid;
  if (vid === "zakonen") return { ok: true, kachestvo: { vid } };
  if (vid === "palnomoshtnik") {
    const data = v.kachestvo?.data;
    if (!eData(data)) return { ok: false, poleta: { kachestvo: "Впишете датата на пълномощното" } };
    return data <= d.dnes ? { ok: true, kachestvo: { vid, data } } : { ok: false, poleta: { kachestvo: "Датата на пълномощното не може да е след днес" } };
  }
  if (vid === "drugo") return { ok: false, poleta: { kachestvo: "Договорът се подписва от законен представител или от пълномощник. Свържете се с нас." } };
  return { ok: false, poleta: { kachestvo: `В договора е вписан ${d.predstavlyavasht}. Посочете в какво качество подписвате` } };
}
