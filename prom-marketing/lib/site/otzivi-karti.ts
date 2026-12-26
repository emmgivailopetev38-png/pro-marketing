/**
 * „Отзиви по възражение“ (27.12.2026): текстови анонимни отзиви (цитат-карти) за „📚 Материали“.
 * Търговецът чува възражение, намира картата и копира цитата за Viber.
 *
 * Данните са в otzivi-karti.json. Пълни ги вносителят извън хранилището (rabotni/crm-karti.mjs).
 * ⛔ Хранилището е публично: в картите няма имена, фирми, градове, телефони и id-та на срещи.
 * Без "server-only": ползва го и клиентският компонент OtziviKarti.
 */
import danni from "./otzivi-karti.json";
import { SRESHTI_PODPIS, adresKlip } from "./otzivi-sreshti";

/** Възраженията, в реда на бутоните. */
export const VAZRAZHENIA = {
  skapo: "Скъпо е",
  nyamam_vreme: "Нямам време",
  pri_men_nyama: "При мен няма да стане",
  ne_razbiram: "Не разбирам от техника",
  lagali_sa_me: "Лъгали са ме",
  shte_pomislya: "Ще помисля",
  strah_ot_ai: "Страх от AI",
  reklamata_ne_nosi: "Рекламата не носи",
  sravnyavam: "Ще сравня с друга фирма",
  ne_vi_poznavam: "Не ви познавам",
  nyama: "Без възражение",
} as const;

export const USLUGI = {
  glasov_agent: "Гласов агент",
  crm: "CRM и документи",
  reklama: "Реклама",
  video: "Видео и мрежи",
  sait: "Сайт",
  obuchenie: "Обучение",
  avtomatizacia: "Автоматизации",
  rabota_s_nas: "Работата с нас",
  drugo: "Друго",
} as const;

export const ETAPI = {
  predi_sreshta: "преди среща",
  sled_demo: "след демо",
  predi_plashtane: "след оферта",
  sled_start: "вече е клиент",
} as const;

export const VIDOVE = {
  klient: "клиент",
  akademia: "курсист",
  reakcia: "реакция на първа среща",
} as const;

export const BRANSHOVE = [
  "финанси", "счетоводство", "право", "имоти", "строителство", "магазин", "онлайн магазин", "онлайн търговия",
  "хотел", "ресторант", "салон", "клиника", "терапия", "сервиз", "производство", "обучение", "онлайн платформа",
  "търговия", "услуги",
] as const;

export const IZTOCHNICI = ["sreshta", "imeil", "saobshtenie", "video"] as const;

export type Vazrazhenie = keyof typeof VAZRAZHENIA;
export type Usluga = keyof typeof USLUGI;
export type KartaVid = keyof typeof VIDOVE;

export interface OtzivKarta {
  id: string;
  vid: KartaVid;
  /** от BRANSHOVE или „друго: <две думи>“ */
  bransh: string;
  usluga: Usluga;
  vazrazhenie: Vazrazhenie;
  etap: keyof typeof ETAPI;
  /** едно изречение за търговеца */
  koga: string;
  /** 2–6 думи от цитата */
  zaglavie: string;
  /** дословният цитат, до 280 знака */
  tekst: string;
  /** един неутрален ред кой говори */
  kontekst: string;
  sila: number;
  /** id на клип от otzivi-sreshti.json */
  video: string | null;
  iztochnik: (typeof IZTOCHNICI)[number];
  /** „ГГГГ-ММ“ */
  mesec: string;
}

export const MAX_TEKST = 280;
export const OTZIVI_KARTI = danni as OtzivKarta[];

/** Филтърът за вида: клиентите и курсистите заедно, реакциите отделно. */
export type VidFiltar = "klienti" | "reakcii";

export interface KartiFiltar {
  vazrazhenie?: Vazrazhenie | null;
  usluga?: Usluga | null;
  vid?: VidFiltar | null;
  tarsi?: string;
}

/** Всяка дума от търсенето трябва да я има някъде в картата. */
function savpada(k: OtzivKarta, tarsi: string): boolean {
  const vsichko = [k.zaglavie, k.tekst, k.kontekst, k.bransh].join(" ").toLocaleLowerCase("bg");
  return tarsi.toLocaleLowerCase("bg").split(/\s+/).filter(Boolean).every((duma) => vsichko.includes(duma));
}

/** Картите по филтъра, най-силните отгоре. */
export function filtriraiKarti(karti: OtzivKarta[], f: KartiFiltar): OtzivKarta[] {
  return karti
    .filter((k) => !f.vazrazhenie || k.vazrazhenie === f.vazrazhenie)
    .filter((k) => !f.usluga || k.usluga === f.usluga)
    .filter((k) => !f.vid || (k.vid === "reakcia") === (f.vid === "reakcii"))
    .filter((k) => savpada(k, f.tarsi ?? ""))
    .sort((a, b) => b.sila - a.sila);
}

/** Най-силните, до 2 на един и същ бранш + вид, за да не са от един човек. */
export function topKarti(karti: OtzivKarta[], broi = 10): OtzivKarta[] {
  const vzeti = new Map<string, number>();
  return [...karti]
    .sort((a, b) => b.sila - a.sila)
    .filter((k) => {
      const kluch = `${k.bransh}|${k.vid}`;
      const n = vzeti.get(kluch) ?? 0;
      vzeti.set(kluch, n + 1);
      return n < 2;
    })
    .slice(0, broi);
}

/** Стойностите с поне една карта, в реда на речника, с броя им. */
export function broyach<K extends string>(rechnik: Record<K, string>, stoinosti: K[]): Array<{ kluch: K; ime: string; broi: number }> {
  return (Object.keys(rechnik) as K[])
    .map((kluch) => ({ kluch, ime: rechnik[kluch], broi: stoinosti.filter((s) => s === kluch).length }))
    .filter((x) => x.broi > 0);
}

/** Съобщението за Viber: кой говори, цитатът, клипът (ако има) и подписът. Без въпрос накрая. */
export function tekstZaKopirane(k: OtzivKarta): string {
  return [k.kontekst, `„${k.tekst}“`, ...(k.video ? ["", adresKlip(k.video)] : []), SRESHTI_PODPIS].join("\n");
}
