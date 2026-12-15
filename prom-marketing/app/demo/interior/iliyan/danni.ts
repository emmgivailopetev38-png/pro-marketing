// Единственият източник на истина за демото: апартаментът в метри, отворите,
// мебелите с реалните им размери, марките на Илиян и въпросникът.
// Апартаментът и цените са примерни. Планът, 3D-то, проверките и сметката четат оттук.
// Оста x е надясно, оста y е надолу (както на чертеж), таванът е на 2,60 м.

export const TAVAN = 2.6;
export const VISOCHINA_PLOCHKI = 2.4; // плочките в банята стигат до 2,40 м

export type Pravoagalnik = { x0: number; y0: number; x1: number; y1: number };

export type StaiaId =
  | "dnevna"
  | "spalnya"
  | "detska"
  | "koridor"
  | "banya"
  | "kiler";

export type Staia = {
  id: StaiaId;
  ime: string;
  pod: "darvo" | "plochki";
  r: Pravoagalnik;
};

// Банята е в основния вид 3,00 × 2,00 м. При смяна на размера proekt.ts я смалява
// в ъгъла x 6,40 / y 4,20, а мокрото помещение поема освободеното място.
export const STAI: Staia[] = [
  { id: "dnevna", ime: "Дневна с кухня", pod: "darvo", r: { x0: 0, y0: 0, x1: 5.4, y1: 4.2 } },
  { id: "spalnya", ime: "Спалня", pod: "darvo", r: { x0: 5.4, y0: 0, x1: 9.4, y1: 4.2 } },
  { id: "detska", ime: "Детска", pod: "darvo", r: { x0: 0, y0: 4.2, x1: 3.6, y1: 7.4 } },
  { id: "koridor", ime: "Коридор", pod: "darvo", r: { x0: 3.6, y0: 4.2, x1: 6.4, y1: 7.4 } },
  { id: "banya", ime: "Баня с тоалетна", pod: "plochki", r: { x0: 6.4, y0: 4.2, x1: 9.4, y1: 6.2 } },
  { id: "kiler", ime: "Мокро помещение", pod: "plochki", r: { x0: 6.4, y0: 6.2, x1: 9.4, y1: 7.4 } },
];

export const APARTAMENT: Pravoagalnik = { x0: 0, y0: 0, x1: 9.4, y1: 7.4 };

// Отворите. „h“ = хоризонтална стена (y = линия), центърът е по x.
// „v“ = вертикална стена (x = линия), центърът е по y.
// Вратата на дневната е преместена с 10 см наляво (от x 4,40 на 4,30),
// за да не я застъпва кухнята по дясната стена.
export type Otvor = {
  id: string;
  vid: "vrata" | "vhodna" | "prozorec";
  stena: "h" | "v";
  liniya: number;
  c: number;
  sh: number;
  v: number;
  sil: number; // височина на долния ръб (перваз на прозореца)
  mezhdu: [StaiaId, StaiaId | null];
  kam?: StaiaId; // накъде се отваря вратата
  panta?: "nachalo" | "krai"; // пантата при по-малката или по-голямата координата
};

export const OTVORI: Otvor[] = [
  { id: "vhodna", vid: "vhodna", stena: "h", liniya: 7.4, c: 5.0, sh: 0.9, v: 2.05, sil: 0, mezhdu: ["koridor", null], kam: "koridor", panta: "nachalo" },
  { id: "v-dnevna", vid: "vrata", stena: "h", liniya: 4.2, c: 4.3, sh: 0.8, v: 2.0, sil: 0, mezhdu: ["dnevna", "koridor"], kam: "dnevna", panta: "nachalo" },
  { id: "v-spalnya", vid: "vrata", stena: "h", liniya: 4.2, c: 5.95, sh: 0.8, v: 2.0, sil: 0, mezhdu: ["spalnya", "koridor"], kam: "spalnya", panta: "nachalo" },
  { id: "v-detska", vid: "vrata", stena: "v", liniya: 3.6, c: 5.0, sh: 0.8, v: 2.0, sil: 0, mezhdu: ["detska", "koridor"], kam: "detska", panta: "nachalo" },
  { id: "v-banya", vid: "vrata", stena: "v", liniya: 6.4, c: 4.75, sh: 0.8, v: 2.0, sil: 0, mezhdu: ["banya", "koridor"], kam: "banya", panta: "nachalo" },
  { id: "v-kiler", vid: "vrata", stena: "v", liniya: 6.4, c: 6.8, sh: 0.7, v: 2.0, sil: 0, mezhdu: ["kiler", "koridor"], kam: "kiler", panta: "krai" },
  { id: "p-dnevna-1", vid: "prozorec", stena: "h", liniya: 0, c: 1.4, sh: 1.6, v: 1.5, sil: 0.9, mezhdu: ["dnevna", null] },
  { id: "p-dnevna-2", vid: "prozorec", stena: "h", liniya: 0, c: 4.0, sh: 1.6, v: 1.5, sil: 0.9, mezhdu: ["dnevna", null] },
  { id: "p-spalnya", vid: "prozorec", stena: "h", liniya: 0, c: 7.4, sh: 1.4, v: 1.5, sil: 0.9, mezhdu: ["spalnya", null] },
  { id: "p-detska", vid: "prozorec", stena: "v", liniya: 0, c: 5.8, sh: 1.2, v: 1.5, sil: 0.9, mezhdu: ["detska", null] },
];

// Дебелини на стените. Външните са изцяло извън апартамента, а стените около
// банята са от другата страна, така че банята е точно колкото е на плана.
export const STENA_VANSHNA = 0.25;
export const STENA_VATRESHNA = 0.12;
export const STENA_BANYA = 0.1;

// ───────── мебели и санитария (реални размери в метри) ─────────

export const RAZMERI = {
  toaletna: { sh: 0.36, d: 0.54 },
  mivki: [
    { sh: 0.8, d: 0.46 },
    { sh: 0.6, d: 0.46 },
    { sh: 0.5, d: 0.4 },
  ],
  peralnya: { sh: 0.6, d: 0.6, v: 0.85 },
  boiler: { r: 0.225, v: 0.78 },
  leglo: { sh: 1.6, d: 2.0 },
  detskoLeglo: { sh: 0.9, d: 2.0 },
  divan: { sh: 2.2, d: 0.95 },
  stol: { sh: 0.45, d: 0.5 },
  garderobD: 0.6,
  kuhnyaD: 0.6,
  gorniD: 0.35,
  plot: 0.038,
  cokal: 0.15,
  korpusV: 0.72,
  gorniNadPlota: 0.55,
  hladilnik: { sh: 0.6, d: 0.65, v: 2.0 },
};

// Нужни отстояния (проверките на мащаба се смятат от тях).
export const OTSTOYANIA = {
  predToaletna: 0.6,
  predToaletnaUdobno: 0.7,
  predPeralnya: 0.7,
  mivkaDoVratata: 0.1,
  kraiLegloto: 0.9,
  kuhnyaOstrov: 1.2,
};

// Щрангът (сифонът на мивката) е на 1,37 м от горния ъгъл по стената с вратата.
export const STRANG_V = 1.37;

// ───────── банята в три размера ─────────

export type BanyaId = "300x200" | "240x180" | "180x160";

export type Banya = {
  id: BanyaId;
  sh: number;
  d: number;
  belezhka?: string;
  // Душът и тоалетната в локални координати (u от x 6,40 надясно, v от y 4,20 надолу).
  dush: { u: number; v: number; sh: number; d: number };
  toaletna: { centarV: number }; // на дясната стена, гледа наляво
};

export const BANI: Banya[] = [
  { id: "300x200", sh: 3.0, d: 2.0, belezhka: "от разговора ни", dush: { u: 1.8, v: 0, sh: 1.2, d: 0.9 }, toaletna: { centarV: 1.55 } },
  { id: "240x180", sh: 2.4, d: 1.8, dush: { u: 1.5, v: 0, sh: 0.9, d: 0.9 }, toaletna: { centarV: 1.35 } },
  { id: "180x160", sh: 1.8, d: 1.6, dush: { u: 0.9, v: 0.7, sh: 0.9, d: 0.9 }, toaletna: { centarV: 0.4 } },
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

export type Kuhnya = {
  dalzhina: number;
  opisanie: string;
  moduli: { vid: ModulVid; sh: number }[]; // отдолу нагоре по стената (от вратата към прозореца)
  gorni: { vid: GornoVid; sh: number }[]; // над модулите без колоните
  ostrov: { sh: number; d: number } | null;
};

export const KUHNI: Record<GotveneId, Kuhnya> = {
  pochti_ne: {
    dalzhina: 1.8,
    opisanie: "кухненски бокс 1,80 м с котлон и микровълнова",
    moduli: [
      { vid: "hladilnikPodPlot", sh: 0.6 },
      { vid: "mivka", sh: 0.6 },
      { vid: "kotlon", sh: 0.6 },
    ],
    gorni: [
      { vid: "mikrovalnova", sh: 0.6 },
      { vid: "shkaf", sh: 0.6 },
      { vid: "absorbator", sh: 0.6 },
    ],
    ostrov: null,
  },
  ponyakoga: {
    dalzhina: 3.0,
    opisanie: "кухня 3,00 м",
    moduli: [
      { vid: "hladilnik", sh: 0.6 },
      { vid: "chekmedzheta", sh: 0.4 },
      { vid: "mivka", sh: 0.8 },
      { vid: "sadomiyalna", sh: 0.6 },
      { vid: "furna", sh: 0.6 },
    ],
    gorni: [
      { vid: "shkaf", sh: 0.4 },
      { vid: "shkaf", sh: 0.8 },
      { vid: "shkaf", sh: 0.6 },
      { vid: "absorbator", sh: 0.6 },
    ],
    ostrov: null,
  },
  vseki_den: {
    dalzhina: 3.6,
    opisanie: "кухня 3,60 м с остров",
    moduli: [
      { vid: "hladilnik", sh: 0.6 },
      { vid: "kolonaFurna", sh: 0.6 },
      { vid: "mivka", sh: 0.8 },
      { vid: "sadomiyalna", sh: 0.6 },
      { vid: "chekmedzheta", sh: 0.4 },
      { vid: "shkaf", sh: 0.6 },
    ],
    gorni: [
      { vid: "shkaf", sh: 0.8 },
      { vid: "shkaf", sh: 0.6 },
      { vid: "shkaf", sh: 0.4 },
      { vid: "shkaf", sh: 0.6 },
    ],
    ostrov: { sh: 1.8, d: 0.9 },
  },
};

export const MASI: Record<GostiId, { sh: number; d: number; mesta: number }> = {
  ryadko: { sh: 1.6, d: 0.9, mesta: 4 },
  petak: { sh: 2.2, d: 1.0, mesta: 8 },
};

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
  demontazh: { ime: "Демонтаж и извозване на стари настилки и мазилки", ot: 14.2, do: 17.75, za: "кв. м" },
  zamazka: { ime: "Изравнителна замазка на подовете", ot: 12.6, do: 14.99, za: "кв. м" },
  elektro: { ime: "Нова ел. инсталация (контакти и осветление)", ot: 38.2, do: 47.37, za: "точка" },
  vik: { ime: "Нова ВиК инсталация (баня, кухня, пералня)", ot: 96, do: 117.12, za: "точка" },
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

export type StaiaBtn = "dnevna" | "kuhnya" | "spalnya" | "detska" | "banya";

export const STAI_BUTONI: { id: StaiaBtn; ime: string }[] = [
  { id: "dnevna", ime: "Дневна" },
  { id: "kuhnya", ime: "Кухня" },
  { id: "spalnya", ime: "Спалня" },
  { id: "detska", ime: "Детска" },
  { id: "banya", ime: "Баня" },
];

// Точки в плана (x, y) за разходката: къде стои човекът и накъде гледа.
export const GLEDNI_TOCHKI: Record<StaiaBtn, { poz: [number, number]; gleda: [number, number] }> = {
  dnevna: { poz: [4.3, 3.05], gleda: [0.9, 1.3] },
  kuhnya: { poz: [2.05, 2.7], gleda: [5.2, 2.0] },
  spalnya: { poz: [6.05, 3.2], gleda: [8.9, 1.6] },
  detska: { poz: [3.1, 5.1], gleda: [0.6, 6.6] },
  banya: { poz: [6.72, 4.68], gleda: [8.6, 5.5] },
};

// Пътят на видео разходката: през вратите, без да минава през стени.
export const VIDEO_PAT: { poz: [number, number]; gleda: [number, number] }[] = [
  { poz: [5.0, 7.0], gleda: [5.0, 4.0] },
  { poz: [4.6, 5.4], gleda: [4.3, 3.0] },
  { poz: [4.35, 4.5], gleda: [3.8, 2.6] },
  { poz: [4.3, 3.2], gleda: [1.0, 1.4] },
  { poz: [3.55, 2.25], gleda: [5.3, 2.0] },
  { poz: [4.2, 3.1], gleda: [5.2, 4.9] },
  { poz: [4.35, 4.5], gleda: [5.9, 5.0] },
  { poz: [5.95, 4.75], gleda: [6.2, 2.4] },
  { poz: [6.2, 3.1], gleda: [9.0, 1.6] },
  { poz: [5.95, 4.6], gleda: [7.2, 4.8] },
  { poz: [6.75, 4.72], gleda: [8.6, 5.6] },
  { poz: [5.6, 5.3], gleda: [3.0, 5.1] },
  { poz: [3.75, 5.0], gleda: [1.0, 6.0] },
  { poz: [2.5, 5.4], gleda: [0.3, 6.2] },
];
