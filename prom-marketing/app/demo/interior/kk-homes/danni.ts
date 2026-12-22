// Единственият източник на истина за демото: апартаментът в метри, отворите,
// мебелите с реалните им размери, каталогът с марките, трите варианта и въпросникът.
// Всичко е примерно. Планът, 3D-то, проверките и сметката четат оттук.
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
  { id: "300x200", sh: 3.0, d: 2.0, dush: { u: 1.8, v: 0, sh: 1.2, d: 0.9 }, toaletna: { centarV: 1.55 } },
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

// ───────── каталогът (примерни марки, продукти и цени) ─────────

export type Kategoria =
  | "ploskosti"
  | "pod"
  | "boi"
  | "plochki"
  | "sanitaria"
  | "smesiteli"
  | "obkov"
  | "vrati"
  | "lepila";

export const KATEGORII: Record<Kategoria, string> = {
  ploskosti: "Плоскости и фронтове",
  pod: "Ламинат и винил",
  boi: "Бои",
  plochki: "Плочки",
  sanitaria: "Санитария",
  smesiteli: "Смесители и мивки",
  obkov: "Обков",
  vrati: "Интериорни врати",
  lepila: "Лепила, фуги и хидроизолация",
};

export type MarkaId =
  | "egger"
  | "kronospan"
  | "kronotex"
  | "vitex"
  | "kai"
  | "cersanit"
  | "vitra"
  | "grohe"
  | "blum"
  | "porta"
  | "baumit";

export const MARKI: { id: MarkaId; ime: string; kategoria: Kategoria }[] = [
  { id: "egger", ime: "Egger", kategoria: "ploskosti" },
  { id: "kronospan", ime: "Kronospan", kategoria: "ploskosti" },
  { id: "kronotex", ime: "Kronotex", kategoria: "pod" },
  { id: "vitex", ime: "Vitex", kategoria: "boi" },
  { id: "kai", ime: "Kai", kategoria: "plochki" },
  { id: "cersanit", ime: "Cersanit", kategoria: "plochki" },
  { id: "vitra", ime: "Vitra", kategoria: "sanitaria" },
  { id: "grohe", ime: "Grohe", kategoria: "smesiteli" },
  { id: "blum", ime: "Blum", kategoria: "obkov" },
  { id: "porta", ime: "Porta", kategoria: "vrati" },
  { id: "baumit", ime: "Baumit", kategoria: "lepila" },
];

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
  marka: MarkaId;
  ime: string;
  kod: string;
  edinica: string; // как се купува: „пакет“, „кутия“, „лист“, „бр.“, „л. м“, „кутия 5 л“
  cenaZa: string; // за какво е цената: „кв. м“, „л“, „лист“, „бр.“, „л. м“, „комплект“
  ot: number;
  do: number;
  opakovka?: number; // кв. м в пакет/кутия, литри в кутия, кв. м в лист
  razmer?: { sh: number; v: number }; // плочки, в метри
  vid?: Vid;
};

const LIST = 5.796; // лист 2,80 × 2,07 м

export const PRODUKTI: Produkt[] = [
  // плоскости
  { id: "egger-w1000", marka: "egger", ime: "ПДЧ 18 мм · Премиум бяло", kod: "W1000 ST9", edinica: "лист", cenaZa: "лист", ot: 58.4, do: 71.9, opakovka: LIST, vid: { tip: "plosko", cvyat: "#f1efe9", grub: 0.55 } },
  { id: "kron-0101", marka: "kronospan", ime: "ПДЧ 18 мм · Бяло", kod: "по каталога", edinica: "лист", cenaZa: "лист", ot: 52.7, do: 65.88, opakovka: LIST, vid: { tip: "plosko", cvyat: "#efede6", grub: 0.6 } },
  { id: "egger-u636", marka: "egger", ime: "МДФ фронт · Фиордово зелено", kod: "U636 ST9", edinica: "лист", cenaZa: "лист", ot: 84.2, do: 103.6, opakovka: LIST, vid: { tip: "plosko", cvyat: "#9fae9f", grub: 0.62 } },
  { id: "egger-u961", marka: "egger", ime: "МДФ фронт · Графит черен", kod: "U961 ST2", edinica: "лист", cenaZa: "лист", ot: 168.6, do: 207.38, opakovka: LIST, vid: { tip: "plosko", cvyat: "#3a3d40", grub: 0.58 } },
  { id: "egger-h3734", marka: "egger", ime: "Декор · Орех Дижон натурален", kod: "H3734 ST9", edinica: "лист", cenaZa: "лист", ot: 148.6, do: 185.75, opakovka: LIST, vid: { tip: "dekor", osnova: "#6e4a31", tamno: "#4a2f1f", grub: 0.55 } },
  { id: "egger-h1145", marka: "egger", ime: "Декор · Дъб Бардолино натурален", kod: "H1145 ST10", edinica: "лист", cenaZa: "лист", ot: 111.8, do: 134.16, opakovka: LIST, vid: { tip: "dekor", osnova: "#b98d5d", tamno: "#8f6a43", grub: 0.6 } },
  { id: "egger-h3303", marka: "egger", ime: "Декор · Дъб Хамилтън натурален", kod: "H3303 ST10", edinica: "лист", cenaZa: "лист", ot: 86.9, do: 107.3, opakovka: LIST, vid: { tip: "dekor", osnova: "#cfae84", tamno: "#a8855e", grub: 0.6 } },
  { id: "kron-k001", marka: "kronospan", ime: "Декор · Дъб Крафт светъл", kod: "по каталога", edinica: "лист", cenaZa: "лист", ot: 79.8, do: 98.6, opakovka: LIST, vid: { tip: "dekor", osnova: "#d3b48b", tamno: "#ab8b63", grub: 0.62 } },
  // плотове 38 мм
  { id: "egger-f204", marka: "egger", ime: "Плот 38 мм · Мрамор Карара бял", kod: "F204 ST75", edinica: "л. м", cenaZa: "л. м", ot: 43.6, do: 54.5, vid: { tip: "kamak", osnova: "#eceae6", zhilki: "#b9b8b5", grub: 0.35 } },
  { id: "egger-f244", marka: "egger", ime: "Плот 38 мм · Мрамор Кандела антрацит", kod: "F244 ST76", edinica: "л. м", cenaZa: "л. м", ot: 88.7, do: 106.44, vid: { tip: "kamak", osnova: "#3b3c3e", zhilki: "#77777a", grub: 0.3 } },
  { id: "egger-h3309", marka: "egger", ime: "Плот 38 мм · Дъб Гладстоун пясъчен", kod: "H3309 ST28", edinica: "л. м", cenaZa: "л. м", ot: 63.9, do: 79.88, vid: { tip: "dekor", osnova: "#c79f72", tamno: "#9b764f", grub: 0.5 } },
  // ламинат и винил
  { id: "ktx-lam-a", marka: "kronotex", ime: "Ламинат Exquisit AC4 · 8 мм · Дъб светъл", kod: "по каталога", edinica: "пакет", cenaZa: "кв. м", ot: 14.3, do: 17.3, opakovka: 2.22, vid: { tip: "parket", svetlo: "#e2c9a2", osnova: "#d1b285", tamno: "#b8966a", daskaSh: 0.193, daskaD: 1.38, grub: 0.62 } },
  { id: "ktx-lam-b", marka: "kronotex", ime: "Ламинат Exquisit AC4 · 8 мм · Орех тъмен", kod: "по каталога", edinica: "пакет", cenaZa: "кв. м", ot: 31.6, do: 38.55, opakovka: 2.22, vid: { tip: "parket", svetlo: "#8a6447", osnova: "#6f4d35", tamno: "#553826", daskaSh: 0.193, daskaD: 1.38, grub: 0.58 } },
  { id: "ktx-lam-c", marka: "kronotex", ime: "Ламинат Exquisit AC4 · 8 мм · Дъб натурален", kod: "по каталога", edinica: "пакет", cenaZa: "кв. м", ot: 21.2, do: 26.5, opakovka: 2.22, vid: { tip: "parket", svetlo: "#d4ab79", osnova: "#bd915f", tamno: "#9b7148", daskaSh: 0.193, daskaD: 1.38, grub: 0.6 } },
  { id: "ktx-vin-a", marka: "kronotex", ime: "Винил SPC против драскотини · Дъб светъл", kod: "по каталога", edinica: "пакет", cenaZa: "кв. м", ot: 23.4, do: 29.1, opakovka: 2.16, vid: { tip: "parket", svetlo: "#dfc7a3", osnova: "#cdb08a", tamno: "#b3956f", daskaSh: 0.228, daskaD: 1.22, grub: 0.7 } },
  { id: "ktx-vin-b", marka: "kronotex", ime: "Винил SPC против драскотини · Орех тъмен", kod: "по каталога", edinica: "пакет", cenaZa: "кв. м", ot: 39.4, do: 49.25, opakovka: 2.16, vid: { tip: "parket", svetlo: "#856148", osnova: "#6a4b35", tamno: "#503627", daskaSh: 0.228, daskaD: 1.22, grub: 0.66 } },
  { id: "ktx-vin-c", marka: "kronotex", ime: "Винил SPC против драскотини · Дъб натурален", kod: "по каталога", edinica: "пакет", cenaZa: "кв. м", ot: 30.4, do: 36.78, opakovka: 2.16, vid: { tip: "parket", svetlo: "#d0a877", osnova: "#b98f60", tamno: "#977049", daskaSh: 0.228, daskaD: 1.22, grub: 0.68 } },
  { id: "ktx-podlozhka", marka: "kronotex", ime: "Подложка 2 мм", kod: "по каталога", edinica: "ролка 15 кв. м", cenaZa: "кв. м", ot: 2.35, do: 2.89, opakovka: 15 },
  { id: "ktx-pervaz", marka: "kronotex", ime: "Перваз МДФ бял 58 мм · лайсна 2,40 м", kod: "по каталога", edinica: "лайсна 2,40 м", cenaZa: "л. м", ot: 3.85, do: 4.58, opakovka: 2.4 },
  // бои
  { id: "vitex-grund", marka: "vitex", ime: "Грунд дълбоко проникващ", kod: "по каталога", edinica: "кутия 5 л", cenaZa: "л", ot: 2.42, do: 2.98, opakovka: 5 },
  { id: "vitex-tavan", marka: "vitex", ime: "Латекс за таван · Супер бяло", kod: "по каталога", edinica: "кутия 5 л", cenaZa: "л", ot: 3.74, do: 4.56, opakovka: 5, vid: { tip: "boya", cvyat: "#f6f5f1" } },
  { id: "vitex-a-stena", marka: "vitex", ime: "Латекс мат · Топло бяло", kod: "по каталога", edinica: "кутия 5 л", cenaZa: "л", ot: 4.62, do: 5.5, opakovka: 5, vid: { tip: "boya", cvyat: "#f1ede4" } },
  { id: "vitex-a-akcent", marka: "vitex", ime: "Латекс мат · Бледо зелено", kod: "по каталога", edinica: "кутия 2,5 л", cenaZa: "л", ot: 6.1, do: 7.32, opakovka: 2.5, vid: { tip: "boya", cvyat: "#b7c2ae" } },
  { id: "vitex-b-stena", marka: "vitex", ime: "Латекс мат · Пясъчно сиво", kod: "по каталога", edinica: "кутия 5 л", cenaZa: "л", ot: 6.94, do: 8.33, opakovka: 5, vid: { tip: "boya", cvyat: "#dcd7cf" } },
  { id: "vitex-b-akcent", marka: "vitex", ime: "Латекс мат · Графит", kod: "по каталога", edinica: "кутия 2,5 л", cenaZa: "л", ot: 6.35, do: 7.87, opakovka: 2.5, vid: { tip: "boya", cvyat: "#44494e" } },
  { id: "vitex-c-stena", marka: "vitex", ime: "Латекс мат · Ленено", kod: "по каталога", edinica: "кутия 5 л", cenaZa: "л", ot: 5.86, do: 7.27, opakovka: 5, vid: { tip: "boya", cvyat: "#ece2d2" } },
  { id: "egger-lamperia", marka: "egger", ime: "Ламперия 30 см · Дъб Бардолино", kod: "H1145 · 0,30 × 2,60 м", edinica: "бр.", cenaZa: "бр.", ot: 24.8, do: 30.01, vid: { tip: "lamperia", osnova: "#b98d5d", tamno: "#8f6a43", sh: 0.3 } },
  // плочки
  { id: "cer-a-stena", marka: "cersanit", ime: "Фаянс 30 × 60 · Бял мат", kod: "по каталога", edinica: "кутия 1,44 кв. м", cenaZa: "кв. м", ot: 16.8, do: 19.99, opakovka: 1.44, razmer: { sh: 0.3, v: 0.6 }, vid: { tip: "plochka", cvyat: "#f2f0eb", cvyat2: "#e9e6df", fuga: "#d9d5cc", sh: 0.3, v: 0.6, grub: 0.42 } },
  { id: "kai-a-stena", marka: "kai", ime: "Фаянс 30 × 60 · Бял сатен", kod: "по каталога", edinica: "кутия 1,44 кв. м", cenaZa: "кв. м", ot: 18.4, do: 23, opakovka: 1.44, razmer: { sh: 0.3, v: 0.6 }, vid: { tip: "plochka", cvyat: "#efede7", cvyat2: "#e6e3dc", fuga: "#d6d2c9", sh: 0.3, v: 0.6, grub: 0.32 } },
  { id: "kai-a-pod", marka: "kai", ime: "Гранитогрес 60 × 60 · Цименто светлосив", kod: "по каталога", edinica: "кутия 1,44 кв. м", cenaZa: "кв. м", ot: 21.3, do: 25.77, opakovka: 1.44, razmer: { sh: 0.6, v: 0.6 }, vid: { tip: "plochka", cvyat: "#cfcbc3", cvyat2: "#c4bfb6", fuga: "#b5b0a7", sh: 0.6, v: 0.6, grub: 0.6 } },
  { id: "cer-a-pod", marka: "cersanit", ime: "Гранитогрес 60 × 60 · Стоун светлосив", kod: "по каталога", edinica: "кутия 1,44 кв. м", cenaZa: "кв. м", ot: 19.7, do: 24.03, opakovka: 1.44, razmer: { sh: 0.6, v: 0.6 }, vid: { tip: "plochka", cvyat: "#d2cec7", cvyat2: "#c7c2ba", fuga: "#b8b3aa", sh: 0.6, v: 0.6, grub: 0.62 } },
  { id: "kai-b-stena", marka: "kai", ime: "Фаянс 30 × 60 · Ардезия графит", kod: "по каталога", edinica: "кутия 1,44 кв. м", cenaZa: "кв. м", ot: 41.8, do: 50.16, opakovka: 1.44, razmer: { sh: 0.3, v: 0.6 }, vid: { tip: "plochka", cvyat: "#4b4e52", cvyat2: "#43464a", fuga: "#5c5f62", sh: 0.3, v: 0.6, grub: 0.55 } },
  { id: "cer-b-stena", marka: "cersanit", ime: "Фаянс 30 × 60 · Слейт графит", kod: "по каталога", edinica: "кутия 1,44 кв. м", cenaZa: "кв. м", ot: 38.6, do: 47.09, opakovka: 1.44, razmer: { sh: 0.3, v: 0.6 }, vid: { tip: "plochka", cvyat: "#505357", cvyat2: "#46494d", fuga: "#606366", sh: 0.3, v: 0.6, grub: 0.58 } },
  { id: "cer-b-pod", marka: "cersanit", ime: "Гранитогрес 60 × 60 · Калаката мат", kod: "по каталога", edinica: "кутия 1,44 кв. м", cenaZa: "кв. м", ot: 44.6, do: 53.52, opakovka: 1.44, razmer: { sh: 0.6, v: 0.6 }, vid: { tip: "plochka", cvyat: "#e8e5df", cvyat2: "#dfdbd3", fuga: "#c9c4bb", sh: 0.6, v: 0.6, grub: 0.45, zhilki: "#b8b2a6" } },
  { id: "kai-b-pod", marka: "kai", ime: "Гранитогрес 60 × 60 · Мармо бял", kod: "по каталога", edinica: "кутия 1,44 кв. м", cenaZa: "кв. м", ot: 46.3, do: 56.49, opakovka: 1.44, razmer: { sh: 0.6, v: 0.6 }, vid: { tip: "plochka", cvyat: "#ebe8e2", cvyat2: "#e2ded6", fuga: "#ccc7be", sh: 0.6, v: 0.6, grub: 0.4, zhilki: "#bcb6aa" } },
  { id: "kai-c-stena", marka: "kai", ime: "Фаянс 30 × 60 · Пясъчен мат", kod: "по каталога", edinica: "кутия 1,44 кв. м", cenaZa: "кв. м", ot: 29.4, do: 34.99, opakovka: 1.44, razmer: { sh: 0.3, v: 0.6 }, vid: { tip: "plochka", cvyat: "#e4d6c2", cvyat2: "#dccdb7", fuga: "#cbbba4", sh: 0.3, v: 0.6, grub: 0.5 } },
  { id: "cer-c-stena", marka: "cersanit", ime: "Фаянс 30 × 60 · Беж мат", kod: "по каталога", edinica: "кутия 1,44 кв. м", cenaZa: "кв. м", ot: 27.3, do: 32.49, opakovka: 1.44, razmer: { sh: 0.3, v: 0.6 }, vid: { tip: "plochka", cvyat: "#e2d5c3", cvyat2: "#d9cbb8", fuga: "#c8b9a5", sh: 0.3, v: 0.6, grub: 0.52 } },
  { id: "cer-c-mramor", marka: "cersanit", ime: "Фаянс 30 × 60 · Мрамор Карара", kod: "по каталога", edinica: "кутия 1,44 кв. м", cenaZa: "кв. м", ot: 28.4, do: 33.8, opakovka: 1.44, razmer: { sh: 0.3, v: 0.6 }, vid: { tip: "plochka", cvyat: "#eceae6", cvyat2: "#e4e1dc", fuga: "#cfcbc3", sh: 0.3, v: 0.6, grub: 0.4, zhilki: "#b9b8b5" } },
  { id: "kai-c-mramor", marka: "kai", ime: "Фаянс 30 × 60 · Мрамор Карара", kod: "по каталога", edinica: "кутия 1,44 кв. м", cenaZa: "кв. м", ot: 30.6, do: 36.4, opakovka: 1.44, razmer: { sh: 0.3, v: 0.6 }, vid: { tip: "plochka", cvyat: "#eeece8", cvyat2: "#e6e3de", fuga: "#d0ccc4", sh: 0.3, v: 0.6, grub: 0.38, zhilki: "#b6b5b2" } },
  { id: "kai-c-pod", marka: "kai", ime: "Гранитогрес 60 × 60 · Теракота", kod: "по каталога", edinica: "кутия 1,44 кв. м", cenaZa: "кв. м", ot: 33.6, do: 39.98, opakovka: 1.44, razmer: { sh: 0.6, v: 0.6 }, vid: { tip: "plochka", cvyat: "#b8714f", cvyat2: "#a96548", fuga: "#c9b6a4", sh: 0.6, v: 0.6, grub: 0.68 } },
  { id: "cer-c-pod", marka: "cersanit", ime: "Гранитогрес 60 × 60 · Кото теракота", kod: "по каталога", edinica: "кутия 1,44 кв. м", cenaZa: "кв. м", ot: 31.7, do: 39.63, opakovka: 1.44, razmer: { sh: 0.6, v: 0.6 }, vid: { tip: "plochka", cvyat: "#b47052", cvyat2: "#a4634a", fuga: "#c6b2a0", sh: 0.6, v: 0.6, grub: 0.7 } },
  // лепило, фуга, хидроизолация за плочките
  { id: "baumit-lepilo", marka: "baumit", ime: "Лепило за плочки Flex · 25 кг", kod: "по каталога", edinica: "чувал 25 кг", cenaZa: "кг", ot: 0.61, do: 0.74, opakovka: 25 },
  { id: "baumit-fuga", marka: "baumit", ime: "Фуга за плочки · 2 кг", kod: "по каталога", edinica: "торба 2 кг", cenaZa: "кг", ot: 3.86, do: 4.71, opakovka: 2 },
  { id: "baumit-hidro", marka: "baumit", ime: "Хидроизолация еластична · 14 кг", kod: "по каталога", edinica: "кофа 14 кг", cenaZa: "кг", ot: 2.94, do: 3.58, opakovka: 14 },
  // санитария
  { id: "vitra-wc", marka: "vitra", ime: "Стенна тоалетна Rim-ex · 36 × 54 см", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 168.4, do: 208.82, vid: { tip: "keramika", cvyat: "#f7f7f4" } },
  { id: "vitra-ramka", marka: "vitra", ime: "Структура за вграждане с бутон, хром", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 186.4, do: 233 },
  { id: "vitra-ramka-mesing", marka: "vitra", ime: "Структура за вграждане с бутон, месинг мат", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 231.7, do: 288.4 },
  { id: "vitra-mivka-80", marka: "vitra", ime: "Мивка 80 × 46 см с шкаф", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 289.6, do: 361.2 },
  { id: "vitra-mivka-60", marka: "vitra", ime: "Мивка 60 × 46 см с шкаф", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 214.7, do: 257.64 },
  { id: "vitra-mivka-50", marka: "vitra", ime: "Мивка 50 × 40 см с шкаф", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 158.2, do: 188.26 },
  { id: "vitra-ogledalo-60", marka: "vitra", ime: "Огледало с LED 60 × 80 см", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 92.3, do: 113.53 },
  { id: "vitra-ogledalo-50", marka: "vitra", ime: "Огледало с LED 50 × 70 см", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 78.4, do: 93.3 },
  { id: "vitra-korito-120", marka: "vitra", ime: "Ниско корито 120 × 90 см", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 172.6, do: 214.02 },
  { id: "vitra-korito-90", marka: "vitra", ime: "Ниско корито 90 × 90 см", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 118.3, do: 140.78 },
  { id: "vitra-staklo-90", marka: "vitra", ime: "Стъклен панел 8 мм · 90 см", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 236.5, do: 290.9 },
  { id: "vitra-staklo-70", marka: "vitra", ime: "Стъклен панел 8 мм · 70 см", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 189.9, do: 236.4 },
  // смесители и кухненска мивка
  { id: "grohe-a-mivka", marka: "grohe", ime: "Смесител за мивка Eurosmart · хром", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 96.4, do: 115.68, vid: { tip: "metal", cvyat: "#d6d8da", grub: 0.12 } },
  { id: "grohe-a-dush", marka: "grohe", ime: "Душ система Euphoria 260 · хром", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 318, do: 397.5 },
  { id: "grohe-a-kuhnya", marka: "grohe", ime: "Кухненски смесител Minta · хром", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 142.8, do: 169.93 },
  { id: "grohe-b-mivka", marka: "grohe", ime: "Смесител за мивка Essence · месинг мат", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 214, do: 256.8, vid: { tip: "metal", cvyat: "#c2a274", grub: 0.38 } },
  { id: "grohe-b-dush", marka: "grohe", ime: "Душ система Rainshower · месинг мат", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 584.3, do: 729 },
  { id: "grohe-b-kuhnya", marka: "grohe", ime: "Кухненски смесител Essence · месинг мат", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 286.4, do: 352.1 },
  { id: "grohe-c-mivka", marka: "grohe", ime: "Смесител за мивка Essence · мед мат", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 209.3, do: 249.07, vid: { tip: "metal", cvyat: "#b98a6a", grub: 0.4 } },
  { id: "grohe-c-dush", marka: "grohe", ime: "Душ система Rainshower · мед мат", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 571.9, do: 713.6 },
  { id: "grohe-c-kuhnya", marka: "grohe", ime: "Кухненски смесител Essence · мед мат", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 279.6, do: 344.8 },
  { id: "grohe-k700", marka: "grohe", ime: "Кухненска мивка K700 · гранит", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 189, do: 224.91 },
  // обков
  { id: "blum-panta", marka: "blum", ime: "Панта Clip top Blumotion", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 6.85, do: 8.56 },
  { id: "blum-legrabox", marka: "blum", ime: "Чекмедже Legrabox, комплект", kod: "по каталога", edinica: "комплект", cenaZa: "комплект", ot: 58.4, do: 70.66 },
  // врати
  { id: "porta-a", marka: "porta", ime: "Врата Fit с каса · CPL бяло", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 189.2, do: 236.5, vid: { tip: "plosko", cvyat: "#f2f0ea", grub: 0.5 } },
  { id: "porta-b", marka: "porta", ime: "Врата Fit с каса · CPL орех", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 389, do: 466.8, vid: { tip: "dekor", osnova: "#6e4a31", tamno: "#4a2f1f", grub: 0.5 } },
  { id: "porta-c", marka: "porta", ime: "Врата Fit с каса · CPL дъб", kod: "по каталога", edinica: "бр.", cenaZa: "бр.", ot: 267.5, do: 326.35, vid: { tip: "dekor", osnova: "#c49a6a", tamno: "#9c7650", grub: 0.5 } },
];

export function produkt(id: string): Produkt {
  const p = PRODUKTI.find((x) => x.id === id);
  if (!p) throw new Error(`Няма продукт ${id}`);
  return p;
}

export function marka(id: MarkaId) {
  const m = MARKI.find((x) => x.id === id);
  if (!m) throw new Error(`Няма марка ${id}`);
  return m;
}

// ───────── трите варианта ─────────

export type VariantId = "A" | "B" | "C";

// Списъците са по предпочитание: агентът взима първия продукт от разрешена марка.
export type Variant = {
  id: VariantId;
  ime: string;
  stil: string;
  podDarvo: string;
  podVinil: string;
  boyaStena: string;
  akcent: string; // боя или ламперия за стената зад леглото
  frontDolen: string;
  frontGoren: string;
  korpus: string[];
  dekorMebeli: string[];
  plot: string;
  plochkiStena: string[];
  plochkiPod: string[];
  smesitelMivka: string;
  smesitelDush: string;
  smesitelKuhnya: string;
  ramkaWc: string;
  vrata: string;
  tekstil: { divan: string; zavivka: string; vazglavnici: string; kilim: string; zavesi: string };
  metalMebeli: string;
  zaDizainera: string[];
  mostra: string[]; // 4 цвята за малката мостра
};

export const VARIANTI: Variant[] = [
  {
    id: "A",
    ime: "Топъл дъб",
    stil: "топъл: естествен дъб, ленено бяло, бледо зелено",
    podDarvo: "ktx-lam-c",
    podVinil: "ktx-vin-c",
    boyaStena: "vitex-c-stena",
    akcent: "vitex-a-akcent",
    frontDolen: "egger-u636",
    frontGoren: "egger-w1000",
    korpus: ["egger-w1000", "kron-0101"],
    dekorMebeli: ["egger-h3303", "kron-k001"],
    plot: "egger-h3309",
    plochkiStena: ["cer-a-stena", "kai-a-stena"],
    plochkiPod: ["kai-a-pod", "cer-a-pod"],
    smesitelMivka: "grohe-a-mivka",
    smesitelDush: "grohe-a-dush",
    smesitelKuhnya: "grohe-a-kuhnya",
    ramkaWc: "vitra-ramka",
    vrata: "porta-a",
    tekstil: { divan: "#cfc2ac", zavivka: "#f2ece0", vazglavnici: "#aebba5", kilim: "#e0d3bc", zavesi: "#f1eadc" },
    metalMebeli: "#2b2b2a",
    zaDizainera: ["Цветът на фугата в банята", "Дръжките на кухнята", "Осветлението над масата"],
    mostra: ["#bd915f", "#ece2d2", "#9fae9f", "#cfc2ac"],
  },
  {
    id: "B",
    ime: "Графит и орех",
    stil: "модерен: тъмен орех, графит, матов месинг",
    podDarvo: "ktx-lam-b",
    podVinil: "ktx-vin-b",
    boyaStena: "vitex-b-stena",
    akcent: "vitex-b-akcent",
    frontDolen: "egger-u961",
    frontGoren: "egger-h3734",
    korpus: ["egger-w1000", "kron-0101"],
    dekorMebeli: ["egger-h3734"],
    plot: "egger-f244",
    plochkiStena: ["kai-b-stena", "cer-b-stena"],
    plochkiPod: ["cer-b-pod", "kai-b-pod"],
    smesitelMivka: "grohe-b-mivka",
    smesitelDush: "grohe-b-dush",
    smesitelKuhnya: "grohe-b-kuhnya",
    ramkaWc: "vitra-ramka-mesing",
    vrata: "porta-b",
    tekstil: { divan: "#4b4f53", zavivka: "#e7e3dc", vazglavnici: "#b08a5a", kilim: "#77726b", zavesi: "#d8d3cb" },
    metalMebeli: "#b59a6b",
    zaDizainera: ["Месингът: мат или сатен", "Фугата при графитените плочки", "Осветлението над острова и масата"],
    mostra: ["#6f4d35", "#dcd7cf", "#3a3d40", "#c2a274"],
  },
  {
    id: "C",
    ime: "Неокласика",
    stil: "неокласика: бели стени с рамки от лайсни, мрамор, светъл дъб, бежово",
    podDarvo: "ktx-lam-a",
    podVinil: "ktx-vin-a",
    boyaStena: "vitex-a-stena",
    akcent: "vitex-c-stena",
    frontDolen: "egger-w1000",
    frontGoren: "egger-w1000",
    korpus: ["egger-w1000", "kron-0101"],
    dekorMebeli: ["egger-w1000", "kron-0101"],
    plot: "egger-f204",
    plochkiStena: ["cer-c-mramor", "kai-c-mramor"],
    plochkiPod: ["cer-b-pod", "kai-b-pod"],
    smesitelMivka: "grohe-b-mivka",
    smesitelDush: "grohe-b-dush",
    smesitelKuhnya: "grohe-b-kuhnya",
    ramkaWc: "vitra-ramka-mesing",
    vrata: "porta-a",
    tekstil: { divan: "#d6c9b4", zavivka: "#f3eee4", vazglavnici: "#cdbfa6", kilim: "#e6dfd2", zavesi: "#f4f0e8" },
    metalMebeli: "#2b2b2a",
    zaDizainera: ["Тонът на лайсните и стените", "Фугата при мрамора", "Релсовите спотове и LED по тавана"],
    mostra: ["#d1b285", "#f1ede4", "#ebe8e2", "#d6c9b4"],
  },
];

export function variant(id: VariantId): Variant {
  const v = VARIANTI.find((x) => x.id === id);
  if (!v) throw new Error(`Няма вариант ${id}`);
  return v;
}

// ───────── изпълнение (труд): примерни ставки от–до ─────────

export const TRUD = {
  demontazh: { ime: "Демонтаж и извозване на стари настилки и мазилки", ot: 14.2, do: 17.75, za: "кв. м" },
  zamazka: { ime: "Изравнителна замазка на подовете", ot: 12.6, do: 14.99, za: "кв. м" },
  elektro: { ime: "Нова ел. инсталация (контакти и осветление)", ot: 38.2, do: 47.37, za: "точка" },
  vik: { ime: "Нова ВиК инсталация (баня, кухня, пералня)", ot: 96, do: 117.12, za: "точка" },
  shpaklovka: { ime: "Шпакловка, грунд и боя на стени и тавани", ot: 12.9, do: 15.61, za: "кв. м" },
  pod: { ime: "Полагане на ламинат с подложка", ot: 7.4, do: 9.18, za: "кв. м" },
  podVinil: { ime: "Полагане на винил SPC", ot: 8.6, do: 10.75, za: "кв. м" },
  pervaz: { ime: "Монтаж на перваз", ot: 3.1, do: 3.75, za: "л. м" },
  plochki: { ime: "Полагане на плочки", ot: 26.4, do: 31.68, za: "кв. м" },
  sanitaria: { ime: "Монтаж на санитария и смесители", ot: 52, do: 65, za: "бр." },
  vrati: { ime: "Монтаж на интериорни врати", ot: 54, do: 65.88, za: "бр." },
  kuhnya: { ime: "Изработка и монтаж на кухнята", ot: 318, do: 397.5, za: "л. м" },
  mebeli: { ime: "Изработка и монтаж на гардероби и мебели", ot: 168, do: 199.92, za: "л. м" },
  lamperia: { ime: "Монтаж на ламперия", ot: 23.6, do: 28.32, za: "кв. м" },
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
  dnevna: { poz: [4.45, 1.95], gleda: [0.9, 1.6] },
  kuhnya: { poz: [2.7, 2.2], gleda: [5.2, 2.35] },
  spalnya: { poz: [8.55, 3.75], gleda: [6.3, 1.2] },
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
