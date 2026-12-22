// Данните на демото: къщата по чертежа на Илиян (danni-kashta.ts), мебелите
// с реалните им размери, марките му и въпросникът. Цените и количествата на
// артикул са примерни. Планът, 3D-то, проверките и сметката четат оттук.

export {
  TAVAN,
  VISOCHINA_PLOCHKI,
  STAI,
  STENI,
  OTVORI,
  KONTUR,
  KASHTA,
  VERANDA,
  NAVES,
  ZP_CHERTEZH,
  KOTI_KASHTA,
  STENA_VANSHNA,
  STENA_VATRESHNA,
  type Pravoagalnik,
  type StaiaId,
  type Staia,
  type StenaDef,
  type Otvor,
} from "./danni-kashta";

// ───────── мебели и санитария (реални размери в метри) ─────────

export const RAZMERI = {
  toaletna: { sh: 0.36, d: 0.54 },
  peralnya: { sh: 0.6, d: 0.6, v: 0.85 },
  boiler: { r: 0.225, v: 0.78 },
  leglo: { sh: 1.6, d: 2.0 },
  divan: { d: 0.9 },
  stol: { sh: 0.45, d: 0.5 },
  garderobD: 0.6,
  kuhnyaD: 0.6,
  gorniD: 0.35,
  plot: 0.038,
  cokal: 0.15,
  korpusV: 0.72,
  gorniNadPlota: 0.55,
  hladilnik: { sh: 0.6, d: 0.65, v: 2.0 },
  dush: { sh: 0.9, d: 0.9 },
  mivkaWc: { sh: 0.4, d: 0.3 },
};

// Нужни отстояния (проверките на мащаба се смятат от тях).
export const OTSTOYANIA = {
  predToaletna: 0.6,
  toaletnaOtStena: 0.38, // от средата на тоалетната до стената отстрани
  mivkaDoToaletna: 0.15,
  mivkaDoKriloto: 0.05,
  predPeralnya: 0.7,
  kraiLegloto: 0.6,
  kuhnyaOstrov: 1.05,
  pateka: 0.9,
};

// ───────── мивката в банята: изборът на екран „Мащаб“ ─────────
// Банята е по чертежа. Агентът слага мивката на северната стена между
// крилото на вратата и тоалетната и проверява дали влиза.

export type MivkaId = "50" | "60" | "80";

export const MIVKI: { id: MivkaId; sh: number; d: number }[] = [
  { id: "50", sh: 0.5, d: 0.4 },
  { id: "60", sh: 0.6, d: 0.46 },
  { id: "80", sh: 0.8, d: 0.46 },
];

// ───────── въпросникът ─────────

export type GotveneId = "pochti_ne" | "ponyakoga" | "vseki_den";
export type GostiId = "ryadko" | "petak";
export type KucheId = "ne" | "da";

export const VAPROSI = {
  gotvene: {
    vapros: "Готвите ли вкъщи?",
    otgovori: [
      { id: "pochti_ne", tekst: "Почти не" },
      { id: "ponyakoga", tekst: "Понякога" },
      { id: "vseki_den", tekst: "Всеки ден" },
    ] as { id: GotveneId; tekst: string }[],
  },
  gosti: {
    vapros: "Идват ли често гости?",
    otgovori: [
      { id: "ryadko", tekst: "Рядко" },
      { id: "petak", tekst: "Всеки петък" },
    ] as { id: GostiId; tekst: string }[],
  },
  kuche: {
    vapros: "Имате ли куче?",
    otgovori: [
      { id: "ne", tekst: "Не" },
      { id: "da", tekst: "Да" },
    ] as { id: KucheId; tekst: string }[],
  },
};

// Попълнените примери във въпросника (само показани).
export const VAPROSI_PRIMERI: { vapros: string; otgovor: string }[] = [
  { vapros: "Колко души сте?", otgovor: "3: двама възрастни и едно дете" },
  { vapros: "Работи ли някой от вкъщи?", otgovor: "Да, един човек, 3 дни в седмицата" },
  { vapros: "Вечеряте ли заедно?", otgovor: "Всяка вечер, на масата" },
  { vapros: "Какво НЕ харесвате?", otgovor: "Лъскави фронтове и студена бяла светлина" },
];

export type ModulVid =
  | "hladilnik"
  | "kolonaFurna"
  | "mivka"
  | "sadomiyalna"
  | "furna"
  | "chekmedzheta"
  | "shkaf"
  | "kotlon"
  | "hladilnikPodPlot";

export type GornoVid = "shkaf" | "absorbator" | "mikrovalnova" | "nishto";

// Кухнята е по чертежа: Г-образна, по източната стена на дневната (мивката
// под прозореца, котлонът в южния край) и по северната стена (хладилникът),
// с остров пред нея. Въпросът „Готвите ли вкъщи?“ сменя модулите и острова.
export type Kuhnya = {
  opisanie: string;
  iztok: { vid: ModulVid; sh: number }[]; // по източната стена, от юг (котлона) на север
  sever: { vid: ModulVid; sh: number }[]; // по северната стена, от ъгъла на запад
  gorni: { vid: GornoVid; sh: number }[]; // над южния край, от юг на север (прозорецът остава чист)
  ostrov: { sh: number; d: number } | null; // sh е по дължината (север–юг)
};

// Кухнята е Г-образна, както на чертежа: източният ред 3,05 м (с ъгъла) и северният
// 2,85 м от ъгъла на запад (с хладилника на мястото на „F“), общо 5,90 л. м.
// Отговорът на „Готвите ли вкъщи?“ сменя модулите и острова, дължината остава по чертежа.
const GORNI: Kuhnya["gorni"] = [
  { vid: "absorbator", sh: 0.6 },
  { vid: "shkaf", sh: 0.3 },
];
export const KUHNI: Record<GotveneId, Kuhnya> = {
  pochti_ne: {
    opisanie: "Г-образна кухня по чертежа, без остров",
    iztok: [
      { vid: "kotlon", sh: 0.6 },
      { vid: "shkaf", sh: 0.6 },
      { vid: "mivka", sh: 0.8 },
      { vid: "shkaf", sh: 0.6 },
      { vid: "shkaf", sh: 0.45 },
    ],
    sever: [
      { vid: "shkaf", sh: 0.42 },
      { vid: "hladilnik", sh: 0.6 },
      { vid: "shkaf", sh: 0.6 },
      { vid: "shkaf", sh: 0.6 },
      { vid: "shkaf", sh: 0.63 },
    ],
    gorni: GORNI,
    ostrov: null,
  },
  ponyakoga: {
    opisanie: "Г-образна кухня с остров",
    iztok: [
      { vid: "kotlon", sh: 0.6 },
      { vid: "furna", sh: 0.6 },
      { vid: "mivka", sh: 0.8 },
      { vid: "sadomiyalna", sh: 0.6 },
      { vid: "shkaf", sh: 0.45 },
    ],
    sever: [
      { vid: "shkaf", sh: 0.42 },
      { vid: "hladilnik", sh: 0.6 },
      { vid: "chekmedzheta", sh: 0.6 },
      { vid: "shkaf", sh: 0.6 },
      { vid: "shkaf", sh: 0.63 },
    ],
    gorni: GORNI,
    ostrov: { sh: 1.2, d: 0.8 },
  },
  vseki_den: {
    opisanie: "Г-образна кухня с колона за фурна и голям остров",
    iztok: [
      { vid: "kotlon", sh: 0.6 },
      { vid: "chekmedzheta", sh: 0.6 },
      { vid: "mivka", sh: 0.8 },
      { vid: "sadomiyalna", sh: 0.6 },
      { vid: "shkaf", sh: 0.45 },
    ],
    sever: [
      { vid: "shkaf", sh: 0.42 },
      { vid: "hladilnik", sh: 0.6 },
      { vid: "kolonaFurna", sh: 0.6 },
      { vid: "chekmedzheta", sh: 0.6 },
      { vid: "shkaf", sh: 0.63 },
    ],
    gorni: GORNI,
    ostrov: { sh: 1.6, d: 0.9 },
  },
};

// Масата е по чертежа: за 6 души. „Рядко“ я смалява до 4 места.
export const MASI: Record<GostiId, { sh: number; d: number; mesta: number }> = {
  ryadko: { sh: 1.4, d: 0.85, mesta: 4 },
  petak: { sh: 1.8, d: 0.9, mesta: 6 },
};
// Центърът на масата по чертежа.
export const MASA_CENTAR: [number, number] = [3.39, 8.1];
// Островът и камината по чертежа: средата на острова по y и страната на камината.
export const OSTROV_Y = 8.7;
export const KAMINA = 1.4;

// ───────── марките на Илиян (текстът му от 13.12, по категории) ─────────
// Където в категорията има две марки, първата е за Essential, втората за Premium
// (подреждането е примерно, той не е казал кое е кое). Където е една, същата марка
// дава по-евтин и по-скъп артикул. Каталогът е в katalog.ts, вариантите в varianti.ts.

export type KlasId = "essential" | "premium";

export const KLASOVE: { id: KlasId; ime: string; opis: string }[] = [
  { id: "essential", ime: "Essential", opis: "среден клас" },
  { id: "premium", ime: "Premium", opis: "по-висок клас" },
];
// Третото ниво от таблото му: без число, само ред в таблицата.
export const SIGNATURE = { ime: "Signature", tekst: "по индивидуален проект" };

export type Kategoria =
  | "pod"
  | "plochki"
  | "boi"
  | "tapeti"
  | "dograma"
  | "dekoracii"
  | "ploskosti"
  | "mehanizmi"
  | "meka"
  | "banya"
  | "vrati"
  | "uredi";

export const KATEGORII: Record<Kategoria, string> = {
  pod: "Подове, ламинат",
  plochki: "Плочки",
  boi: "Бои",
  tapeti: "Тапети",
  dograma: "Дограма",
  dekoracii: "Дървени декорации",
  ploskosti: "Плоскости за мебели",
  mehanizmi: "Механизми",
  meka: "Мека мебел и спални",
  banya: "Обзавеждане за баня",
  vrati: "Интериорни врати",
  uredi: "Електроуреди",
};

export type MarkaId =
  | "kaindl"
  | "keros"
  | "leko"
  | "tikkurila"
  | "toni-bart"
  | "rehau"
  | "jaf"
  | "kronospan"
  | "egger"
  | "balkan-yug"
  | "blum"
  | "karmen"
  | "banya-stil"
  | "nov-stil"
  | "erkado"
  | "veto";

// vSmetkata: false = марката е негова, но количествата ѝ още не се смятат в демото.
export const MARKI: { id: MarkaId; ime: string; kategoria: Kategoria; vSmetkata: boolean }[] = [
  { id: "kaindl", ime: "Kaindl", kategoria: "pod", vSmetkata: true },
  { id: "keros", ime: "Keros", kategoria: "plochki", vSmetkata: true },
  { id: "leko", ime: "Леко", kategoria: "boi", vSmetkata: true },
  { id: "tikkurila", ime: "Tikkurila", kategoria: "boi", vSmetkata: true },
  { id: "toni-bart", ime: "Toni Bart", kategoria: "tapeti", vSmetkata: true },
  { id: "jaf", ime: "JAF Bulgaria", kategoria: "dekoracii", vSmetkata: true },
  { id: "kronospan", ime: "Kronospan", kategoria: "ploskosti", vSmetkata: true },
  { id: "egger", ime: "Egger", kategoria: "ploskosti", vSmetkata: true },
  { id: "balkan-yug", ime: "Балкан Юг", kategoria: "mehanizmi", vSmetkata: true },
  { id: "blum", ime: "Blum", kategoria: "mehanizmi", vSmetkata: true },
  { id: "banya-stil", ime: "Баня Стил", kategoria: "banya", vSmetkata: true },
  { id: "nov-stil", ime: "Нов Стил", kategoria: "vrati", vSmetkata: true },
  { id: "erkado", ime: "Erkado", kategoria: "vrati", vSmetkata: true },
  { id: "rehau", ime: "Rehau", kategoria: "dograma", vSmetkata: false },
  { id: "karmen", ime: "Кармен", kategoria: "meka", vSmetkata: false },
  { id: "veto", ime: "VETO", kategoria: "uredi", vSmetkata: false },
];

// Кой клас дава марката: в категория с две марки първата е Essential, втората Premium.
export function klasNaMarka(id: MarkaId): KlasId | "dvata" {
  const m = MARKI.find((x) => x.id === id);
  if (!m) return "dvata";
  const v = MARKI.filter((x) => x.kategoria === m.kategoria);
  if (v.length < 2) return "dvata";
  return v[0].id === id ? "essential" : "premium";
}

// Как изглежда продуктът в 3D-то и на плана.
export type Vid =
  | { tip: "boya"; cvyat: string }
  | { tip: "parket"; svetlo: string; osnova: string; tamno: string; daskaSh: number; daskaD: number; grub: number }
  | { tip: "plochka"; cvyat: string; cvyat2: string; fuga: string; sh: number; v: number; grub: number; zhilki?: string }
  | { tip: "dekor"; osnova: string; tamno: string; grub: number }
  | { tip: "plosko"; cvyat: string; grub: number }
  | { tip: "kamak"; osnova: string; zhilki: string; grub: number }
  | { tip: "lamperia"; osnova: string; tamno: string; sh: number }
  | { tip: "metal"; cvyat: string; grub: number }
  | { tip: "keramika"; cvyat: string };

export type Produkt = {
  id: string;
  marka?: MarkaId; // без марка: в системата я добавяш ти
  ime: string;
  kod?: string; // само сигурните кодове
  edinica: string; // как се купува: „пакет“, „кутия“, „лист“, „бр.“, „л. м“, „кутия 5 л“
  cenaZa: string; // за какво е цената: „кв. м“, „л“, „лист“, „бр.“, „л. м“, „ролка“
  ot: number;
  do: number;
  opakovka?: number; // кв. м в пакет/кутия, литри в кутия, кв. м в лист
  razmer?: { sh: number; v: number }; // плочки, в метри
  vid?: Vid;
  premium?: string; // по-скъпият артикул за Premium
};

export { PRODUKTI } from "./katalog";
export { VARIANTI, DRUGI_STILOVE, variant, type Variant, type VariantId } from "./varianti";
import { PRODUKTI as P } from "./katalog";

export function produkt(id: string): Produkt {
  const p = P.find((x) => x.id === id);
  if (!p) throw new Error(`Няма продукт ${id}`);
  return p;
}

export function marka(id: MarkaId) {
  const m = MARKI.find((x) => x.id === id);
  if (!m) throw new Error(`Няма марка ${id}`);
  return m;
}

export const BEZ_MARKA = "марката я добавяш ти";
export const imeMarka = (p: Produkt): string => (p.marka ? marka(p.marka).ime : BEZ_MARKA);

// ───────── изпълнение (труд): примерни ставки от–до ─────────

export const TRUD = {
  elektro: { ime: "Ел. инсталация (контакти и осветление)", ot: 38.2, do: 47.37, za: "точка" },
  vik: { ime: "ВиК инсталация (баня, WC, кухня, пералня)", ot: 96, do: 117.12, za: "точка" },
  shpaklovka: { ime: "Шпакловка, грунд и боя на стени и тавани", ot: 12.9, do: 15.61, za: "кв. м" },
  pod: { ime: "Полагане на ламинат с подложка", ot: 7.4, do: 9.18, za: "кв. м" },
  podVinil: { ime: "Полагане на водоустойчив ламинат", ot: 8.6, do: 10.75, za: "кв. м" },
  pervaz: { ime: "Монтаж на перваз", ot: 3.1, do: 3.75, za: "л. м" },
  plochki: { ime: "Полагане на плочки", ot: 26.4, do: 31.68, za: "кв. м" },
  sanitaria: { ime: "Монтаж на санитария и смесители", ot: 52, do: 65, za: "бр." },
  vrati: { ime: "Монтаж на интериорни врати", ot: 54, do: 65.88, za: "бр." },
  kuhnya: { ime: "Изработка и монтаж на кухнята", ot: 318, do: 397.5, za: "л. м" },
  mebeli: { ime: "Изработка и монтаж на гардероби и мебели", ot: 168, do: 199.92, za: "л. м" },
  lamperia: { ime: "Монтаж на ламперия", ot: 23.6, do: 28.32, za: "кв. м" },
  tapet: { ime: "Лепене на тапет", ot: 9.8, do: 12.4, za: "кв. м" },
  pochistvane: { ime: "Почистване накрая", ot: 2.35, do: 2.89, za: "кв. м" },
};

// Норми, по които агентът смята (в системата ги задаваш ти).
export const NORMI = {
  firaLaminat: 0.08,
  firaPlochki: 0.1,
  firaPloskosti: 0.15,
  pervazFira: 0.05,
  boyaKvMNaLitarZaSloi: 10,
  grundKvMNaLitar: 12,
  sloeveBoya: 2,
  elektroKvMNaTochka: 2.5,
  elektroNaStaia: 2,
  elektroKuhnya: 6,
};

// ───────── камерата: гледни точки и видео разходката ─────────

export type StaiaBtn = "dnevna" | "kuhnya" | "spalnya1" | "spalnya2" | "banya";

export const STAI_BUTONI: { id: StaiaBtn; ime: string }[] = [
  { id: "dnevna", ime: "Дневна" },
  { id: "kuhnya", ime: "Кухня" },
  { id: "spalnya1", ime: "Спалня 1" },
  { id: "spalnya2", ime: "Спалня 2" },
  { id: "banya", ime: "Баня" },
];

// Точки в плана (x, y) за разходката: къде стои човекът и накъде гледа.
export const GLEDNI_TOCHKI: Record<StaiaBtn, { poz: [number, number]; gleda: [number, number] }> = {
  dnevna: { poz: [5.2, 7.2], gleda: [1.0, 8.6] },
  kuhnya: { poz: [3.6, 7.05], gleda: [8.0, 8.3] },
  spalnya1: { poz: [4.4, 2.7], gleda: [2.4, 0.8] },
  spalnya2: { poz: [5.5, 2.7], gleda: [7.6, 0.8] },
  banya: { poz: [6.72, 4.86], gleda: [7.8, 3.95] },
};

// Пътят на видео разходката: пред входа → антрето → дневната с камината →
// кухнята → коридора → спалня 2 → банята, през вратите, без да минава през стени.
export const VIDEO_PAT: { poz: [number, number]; gleda: [number, number] }[] = [
  { poz: [-2.2, 4.6], gleda: [3.0, 4.64] },
  { poz: [-0.4, 4.64], gleda: [3.0, 4.64] },
  { poz: [1.3, 4.64], gleda: [4.2, 4.64] },
  { poz: [3.0, 4.62], gleda: [3.9, 5.9] },
  { poz: [3.9, 4.8], gleda: [3.9, 6.6] },
  { poz: [3.9, 5.75], gleda: [3.9, 8.2] },
  { poz: [3.95, 6.6], gleda: [2.0, 8.6] },
  { poz: [4.3, 7.2], gleda: [0.9, 8.9] },
  { poz: [4.9, 7.9], gleda: [8.0, 8.1] },
  { poz: [4.4, 7.2], gleda: [3.9, 5.0] },
  { poz: [3.9, 6.2], gleda: [3.9, 4.4] },
  { poz: [3.9, 5.1], gleda: [5.2, 4.55] },
  { poz: [4.9, 4.55], gleda: [6.4, 4.55] },
  { poz: [5.48, 4.45], gleda: [5.48, 3.0] },
  { poz: [5.48, 3.55], gleda: [5.6, 1.4] },
  { poz: [5.75, 2.95], gleda: [7.5, 0.7] },
  { poz: [5.48, 3.5], gleda: [5.48, 5.0] },
  { poz: [5.55, 4.55], gleda: [7.0, 4.55] },
  { poz: [6.55, 4.6], gleda: [7.8, 4.0] },
];
