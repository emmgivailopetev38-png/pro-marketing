/* Инструментите на демото: таблицата за офертите, „Кажи му“, „Помни“ и водачът.
   Цените и текстовете са ПРИМЕРНИ. */

import type { Biznes, Post, Scena } from "./danni";

/* ---------- Таблицата с услуги и цени за ремонтите (примерни) ---------- */

export const USLUGI = [
  { id: "kartene", ime: "Къртене на плочки", ed: "м²", cena: 9.5 },
  { id: "hidro", ime: "Хидроизолация", ed: "м²", cena: 12.8 },
  { id: "plochki", ime: "Лепене на плочки", ed: "м²", cena: 24 },
  { id: "vik", ime: "ВиК точки", ed: "бр.", cena: 38 },
  { id: "sanitaria", ime: "Монтаж на санитария", ed: "к-т", cena: 145 },
] as const;

/** Офертата за баня по квадратурата на пода (примерно смятане). */
export function ofertaBanya(m2: number) {
  const steni = Math.round(m2 * 3.2 * 10) / 10;
  const kolichestva: Record<(typeof USLUGI)[number]["id"], number> = {
    kartene: Math.round((m2 + steni) * 10) / 10,
    hidro: Math.round((m2 + 2) * 10) / 10,
    plochki: Math.round((m2 + steni) * 10) / 10,
    vik: 4,
    sanitaria: 1,
  };
  const redove = USLUGI.map((u) => ({ ...u, kol: kolichestva[u.id], suma: Math.round(kolichestva[u.id] * u.cena * 100) / 100 }));
  return { redove, obshto: Math.round(redove.reduce((s, r) => s + r.suma, 0) * 100) / 100 };
}

/* ---------- „Кажи му с едно изречение“ ---------- */

const STAI: { re: RegExp; scena: Scena; ime: string; usluga: string; red: string }[] = [
  { re: /бан/i, scena: "banya", ime: "Баня", usluga: "Ремонт на баня", red: "Правим бани от–до: къртене, ВиК, хидроизолация, плочки." },
  { re: /кухн/i, scena: "kuhnya", ime: "Кухня", usluga: "Ремонт на кухня", red: "Правим кухнята заедно с ел. точките, ВиК и плочките." },
  { re: /ламинат|паркет|под/i, scena: "pod", ime: "Под", usluga: "Подови настилки", red: "Ламинат, паркет и изравняване на пода." },
  { re: /боя|шпакл|стен|таван/i, scena: "stena", ime: "Стени", usluga: "Шпакловка и боя", red: "Шпакловка, боя и окачени тавани." },
  { re: /апартамент|жилище|къща/i, scena: "apartament", ime: "Апартамент", usluga: "Цялостен ремонт", red: "Една бригада от къртенето до ключа." },
];

const STUDIO: { re: RegExp; scena: Scena; ime: string }[] = [
  { re: /букв|табел|надпис/i, scena: "bukvi", ime: "Обемни букви" },
  { re: /визитк/i, scena: "vizitki", ime: "Визитки" },
  { re: /календар/i, scena: "kalendar", ime: "Календари" },
  { re: /тефтер|бележник/i, scena: "tefteri", ime: "Тефтери" },
  { re: /картичк|щендер/i, scena: "kartichki", ime: "Картички" },
  { re: /лого|идентичност/i, scena: "logo", ime: "Лого" },
];

export type NovPost = Post & { scena: Scena };

/** Прави пост от едно изречение. Ремонти: кратко, към една услуга. Агенцията: готов дизайн и истинска снимка. */
export function otIzrechenie(red: string, b: Biznes, n: number): NovPost {
  const chist = red.trim().replace(/\s+/g, " ").replace(/[.!]+$/, "");
  const parvo = chist.charAt(0).toUpperCase() + chist.slice(1);
  const baza = { tip: "post" as const, id: `nov-${b}-${n}`, biznes: b, den: "пт 18.12", chas: "18:00", snimka: "" };
  if (b === "remonti") {
    const s = STAI.find((x) => x.re.test(chist)) ?? STAI[4];
    const m2 = chist.match(/(\d+(?:[.,]\d+)?)\s*(?:м2|м²|кв)/i)?.[1];
    return {
      ...baza,
      scena: s.scena,
      nadpis: m2 ? `${s.ime}, ${m2} м²` : `${s.ime}, готово`,
      kuka: `${parvo}.`,
      tekst: `${s.red} Пиши ни квадратурата и ти пращаме оферта.`,
      kratko: "Пиши ни квадратурата и ти пращаме оферта.",
      usluga: s.usluga,
    };
  }
  const s = STUDIO.find((x) => x.re.test(chist)) ?? STUDIO[5];
  return {
    ...baza,
    scena: s.scena,
    nadpis: s.ime,
    kuka: `${parvo}.`,
    tekst: `Снимахме ги в студиото, на живо. Пиши ни бройката и ти пращаме проба.`,
    kratko: "Пиши ни бройката и ти пращаме проба.",
  };
}

export const PRIMER_IZRECHENIE: Record<Biznes, string> = {
  remonti: "Завършихме баня в Лозенец, 4 м²",
  agencia: "Готови са новите календари за 2027",
};

/* ---------- Какво помни (казваш го веднъж) ---------- */

export const POMNI: Record<Biznes, string[]> = {
  remonti: [
    "Основният дизайн: твоят шаблон, бяла лента и лого в ъгъла.",
    "Постът е кратък, точен и води към една услуга.",
    "Таблицата с услуги и цени, за офертите.",
    "Снимките идват от папката с обектите.",
  ],
  agencia: [
    "Само готовите ви дизайни и истинските снимки от студиото.",
    "AI картинка в пост за агенцията не минава.",
    "Услугите: печат, обемни букви, визитки, лога, календари, тефтери, картички.",
    "Основният дизайн: черна лента и вашето лого.",
  ],
};

/* ---------- Водачът: права пътека от 7 стъпки ---------- */

export type Stapka = "papka" | "sedmica" | "kaji" | "pravila" | "saobshtenia" | "reklama" | "otchet" | "oferti";

export const VODACH: { ekran: Stapka; ime: string; podskazka: string }[] = [
  { ekran: "papka", ime: "Папката", podskazka: "Горе избираш бизнеса. Натисни „Пусни снимките“ и гледай как асистентът подрежда седмицата." },
  { ekran: "sedmica", ime: "Седмицата", podskazka: "5 снимки в твоя дизайн, с текст, ден и час. Смени горе бизнеса и виж разликата." },
  { ekran: "kaji", ime: "Кажи му", podskazka: "Напиши с едно изречение какво свършихте днес. Постът излиза готов, ти натискаш „Одобри“." },
  { ekran: "pravila", ime: "Какво минава само", podskazka: "Ти решаваш кое тръгва само и кое чака теб. Седмицата се сменя веднага." },
  { ekran: "saobshtenia", ime: "Съобщенията", podskazka: "Отговаря и казва, че е AI асистент. Каквото не разбере, го дава на теб." },
  { ekran: "reklama", ime: "Рекламата", podskazka: "Черновата чака твоето „Одобри“. Виж кой ред спря асистентът и защо." },
  { ekran: "otchet", ime: "Отчетът", podskazka: "Понеделник, 8:00: какво излезе, колко запитвания и кое ги донесе." },
];
