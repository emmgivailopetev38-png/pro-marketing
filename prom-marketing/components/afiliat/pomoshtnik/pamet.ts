import type { Blok, Buton, Sastoyanie } from "@/lib/afiliat/pomoshtnik/tipove";

/* Разговорът се пази в раздела на браузъра (sessionStorage), за да го има и след смяна на
   страницата. Прочетеното се проверява поле по поле: повреденото се маха тихо. */

const KLYUCH = "pm-afiliat-pomoshtnik-v1";
const NAI_MNOGO = 60;

export type Saobshtenie =
  /** `pisan`: написано от човека, а не натиснат бутон. */
  | { id: number; ot: "chovek"; tekst: string; pisan: boolean }
  | { id: number; ot: "bot"; tema: string; blokove: Blok[]; butoni: Buton[] };

export interface Razgovor {
  saobshtenia: Saobshtenie[];
  sastoyanie: Sastoyanie;
}

type Neznaino = Record<string, unknown>;
const obekt = (x: unknown): x is Neznaino => typeof x === "object" && x !== null && !Array.isArray(x);
const niz = (x: unknown): x is string => typeof x === "string";
const mozheNiz = (x: unknown) => x === undefined || niz(x);
const spisak = (x: unknown, vyaren: (y: unknown) => boolean) => Array.isArray(x) && x.every(vyaren);

/** Наша страница: „/нещо“, но не „//чужд.сайт“. */
export const nashAdres = (a: string) => /^\/(?![/\\])[^\s\\]*$/.test(a);
/** Връзка навън. Всичко друго (javascript: и подобни) не става на линк. */
export const vanshenAdres = (a: string) => /^(https:\/\/|tel:|viber:|mailto:)\S+$/i.test(a);

function blok(x: unknown): boolean {
  if (!obekt(x)) return false;
  switch (x.vid) {
    case "tekst":
      return niz(x.tekst);
    case "spisak":
      return spisak(x.redove, niz);
    case "gotov":
      return niz(x.ime) && niz(x.tekst) && mozheNiz(x.tema) && (x.kanal === "chat" || x.kanal === "post" || x.kanal === "imeil") && typeof x.gotovZaPrashtane === "boolean";
    case "link":
      return niz(x.etiket) && niz(x.url);
    case "vzemi-link":
      return niz(x.etiket) && niz(x.cel) && nashAdres(x.cel);
    case "chisla":
      return spisak(x.redove, (r) => obekt(r) && niz(r.etiket) && niz(r.stoinost));
    default:
      return false;
  }
}

function buton(x: unknown): boolean {
  if (!obekt(x) || !niz(x.tekst) || !mozheNiz(x.kam)) return false;
  const d = x.deistvie;
  if (d === undefined) return niz(x.kam);
  if (!obekt(d)) return false;
  if (d.vid === "ivailo") return true;
  return niz(d.adres) && ((d.vid === "stranica" && nashAdres(d.adres)) || (d.vid === "vrazka" && vanshenAdres(d.adres)));
}

function saobshtenie(x: unknown): boolean {
  if (!obekt(x) || !Number.isInteger(x.id)) return false;
  if (x.ot === "chovek") return niz(x.tekst) && typeof x.pisan === "boolean";
  return x.ot === "bot" && niz(x.tema) && spisak(x.blokove, blok) && spisak(x.butoni, buton);
}

const mozheNull = (x: unknown) => x === null || niz(x);
const mozheDa = (x: unknown) => x === undefined || x === true;
const smetka = (x: unknown) => x === undefined || (obekt(x) && Number.isInteger(x.broi) && (x.suma === null || Number.isFinite(x.suma)));
const sastoyanie = (x: unknown) =>
  obekt(x) && mozheNull(x.posledno) && Number.isInteger(x.nerazbrani) && mozheNull(x.bransh) &&
  mozheNiz(x.predlozheno) && mozheNiz(x.temaPredi) && mozheNiz(x.branshTema) && mozheDa(x.pak) && mozheDa(x.otkazal) && smetka(x.smetka);

/** Запазеният разговор, ако е цял и е на същия профил (или на гост). В него има имена и личен линк. */
export function procheti(profil: string): Razgovor | null {
  try {
    const x: unknown = JSON.parse(sessionStorage.getItem(KLYUCH) ?? "null");
    if (!obekt(x) || x.profil !== profil || !sastoyanie(x.sastoyanie)) return null;
    if (!Array.isArray(x.saobshtenia) || x.saobshtenia.length === 0 || !x.saobshtenia.every(saobshtenie)) return null;
    // Номерата се раздават наново: по тях React различава съобщенията.
    const saobshtenia = (x.saobshtenia as Saobshtenie[]).map((s, i) => ({ ...s, id: i + 1 }));
    return { saobshtenia, sastoyanie: x.sastoyanie as unknown as Sastoyanie };
  } catch {
    return null;
  }
}

export function zapazi(r: Razgovor, profil: string): void {
  try {
    sessionStorage.setItem(KLYUCH, JSON.stringify({ profil, saobshtenia: r.saobshtenia.slice(-NAI_MNOGO), sastoyanie: r.sastoyanie }));
  } catch {
    // пълно или забранено хранилище: разговорът просто не се помни
  }
}

/** Излязъл ли е човекът от профила си или е влязъл друг, разговорът му не остава за следващия на същото устройство. */
export function izchistiChuzhd(profil: string): void {
  try {
    if (sessionStorage.getItem(KLYUCH) !== null && !procheti(profil)) sessionStorage.removeItem(KLYUCH);
  } catch {
    // няма хранилище, няма и какво да се чисти
  }
}
