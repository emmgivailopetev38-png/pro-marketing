// Договорът между частите на демото. НЕ СЕ ПРОМЕНЯ без главния строител.
// proekt.ts прави Proekt от Vhod; smetka.ts прави Smetka от Proekt;
// Scena3D.tsx и екраните само четат. Всичко е в метри, x надясно, y надолу
// (както на чертеж), z нагоре от пода. Таванът е TAVAN от danni.ts.

import type {
  MivkaId,
  GotveneId,
  GostiId,
  KlasId,
  KucheId,
  MarkaId,
  Otvor,
  Pravoagalnik,
  StaiaBtn,
  StaiaId,
  VariantId,
  Vid,
} from "./danni";

// ───────── входът: какво е избрал човекът ─────────

export type Vhod = {
  variant: VariantId;
  klas: KlasId; // Essential или Premium
  mivka: MivkaId; // мивката в банята: 50, 60 или 80 см
  gotvene: GotveneId;
  gosti: GostiId;
  kuche: KucheId;
  bezMarki: MarkaId[]; // махнатите отметки на екран „Марки“
};

export const NACHALEN_VHOD: Vhod = {
  variant: "A",
  klas: "essential",
  mivka: "60",
  gotvene: "ponyakoga",
  gosti: "petak",
  kuche: "ne",
  bezMarki: [],
};

// ───────── стаите и стените ─────────

export type ProektStaia = {
  id: StaiaId;
  ime: string;
  pod: "darvo" | "plochki";
  r: Pravoagalnik; // основният правоъгълник (за етикета и камерата)
  chasti: Pravoagalnik[]; // целият под (дневната и банята са с форма на Г)
  plosht: number; // кв. м, изписаната на чертежа (тестът я сверява с chasti)
};

// Отвор в стена, по дължината на стената (абсолютни координати по оста ѝ).
export type StenaOtvor = {
  id: string; // id от OTVORI
  vid: Otvor["vid"];
  ot: number;
  do: number;
  sil: number; // долният ръб над пода
  v: number; // височината на отвора
};

export type Stena = {
  id: string;
  os: "h" | "v"; // h: стената върви по x; v: върви по y
  r: Pravoagalnik; // отпечатъкът в плана, с дебелината
  vid: "vanshna" | "vatreshna";
  otvori: StenaOtvor[];
  // Коя стая гледа всяко лице: „minus“ е към по-малката координата (y за h, x за v).
  lice: { minus: StaiaId | null; plus: StaiaId | null };
};

// ───────── материалите на избрания вариант ─────────

export type MatKlyuch =
  | "pod" // ламинат в сухите стаи
  | "podBanya" // гранитогрес в банята и мокрото помещение
  | "plochkiStena" // фаянс в банята до VISOCHINA_PLOCHKI
  | "boyaStena"
  | "boyaTavan"
  | "akcent" // стената зад леглото: боя или ламперия
  | "frontDolen"
  | "frontGoren"
  | "korpus"
  | "dekor" // гардероби, бюро, нощни шкафчета, ТВ шкаф
  | "plot"
  | "vrata"
  | "metalSmesitel"
  | "metalMebeli" // крака на маса, столове, лампи
  | "keramika" // тоалетна, мивка
  | "staklo"
  | "uredi" // хладилник, фурна, котлон: тъмно стъкло / инокс
  | "ogledalo"
  | "divan"
  | "zavivka"
  | "vazglavnici"
  | "kilim"
  | "zavesi";

export type MaterialInfo = {
  produktId?: string; // ако идва от каталога
  ime: string; // „Ламинат 8 мм AC4 · Дъб светъл“ или „Текстил на дивана“
  marka?: string; // „Kaindl“
  vid: Vid; // как се рисува
};

// ───────── мебели и санитария ─────────

export type MebelVid =
  | "leglo" // с табла откъм гърба, матрак, възглавници, завивка
  | "detskoLeglo"
  | "noshtnoShkafche"
  | "garderob" // фронтове с фуги и дръжки
  | "divan" // седалка, облегалка, подлакътници, възглавници
  | "holnaMasa"
  | "tvShkaf"
  | "trapezMasa" // плот с 4 крака
  | "stol"
  | "biuro"
  | "kuhnyaDolen" // долен модул с плот, цокъл и фронт; podvid = ModulVid
  | "kuhnyaGoren" // горен модул; podvid = GornoVid
  | "kolona" // висока колона; podvid = "hladilnik" | "kolonaFurna"
  | "ostrov" // кухненски остров с плот
  | "toaletna" // стенна, с бутон над нея
  | "mivkaBanya" // шкаф с мивка и смесител
  | "ogledalo"
  | "dush" // ниско корито + стъклен панел + душ система
  | "peralnya"
  | "boiler"
  | "kilim"
  | "lampaVisyashta"
  | "lampaPodova"
  | "rastenie"
  | "kupichki" // купичките на кучето
  | "shkafKoridor"
  | "zakachalka"
  | "polica"
  | "kamina"; // ъглова, триъгълна в плана (по чертежа)

// Накъде гледа лицето на мебела. N = към y 0 (прозорците на дневната),
// S = към по-голямо y, E = към по-голямо x, W = към x 0.
// sh е ширината по лицето, d е дълбочината (от лицето към гърба).
// При N/S отпечатъкът е sh по x и d по y; при E/W е sh по y и d по x.
export type Posoka = "N" | "S" | "E" | "W";

export type Mebel = {
  id: string;
  vid: MebelVid;
  staia: StaiaId;
  x: number; // центърът на отпечатъка в плана
  y: number;
  sh: number;
  d: number;
  v: number; // височина
  z: number; // долният ръб над пода (горните шкафове, огледалото, бойлерът)
  lice: Posoka;
  podvid?: string;
  mat: MatKlyuch; // основният материал
  mat2?: MatKlyuch; // втори материал (плот, текстил, крака)
};

// ───────── размерите в 3D и в плана ─────────

export type Kota = {
  id: string;
  a: [number, number]; // начало в плана
  b: [number, number]; // край в плана
  z: number; // на каква височина да стои в 3D
  tekst: string; // „3,00 м“
  grupa: "banya" | "stai" | "kashta";
};

export type Etiket = {
  id: string;
  tekst: string; // „Врата 80 × 200 см“, „Тоалетна 36 × 54 см“
  poz: [number, number, number]; // x, y в плана и z
  grupa: "banya" | "stai";
};

// ───────── проверката на мащаба и решенията на агента ─────────

export type Proverka = {
  id: string;
  tekst: string; // „Тоалетна 36 × 54 см · пред нея 70 см свободно“
  podrobno: string; // „нужни са 60 см“
  ok: boolean;
};

export type Popravka = {
  tekst: string; // „Първо сложих мивка 80 см. До вратата оставаше 2 см. Смених я на 60 см.“
};

// Един ред „Агентът смени: …“ за всеки отговор и за банята.
export type Belezhki = {
  gotvene: string;
  gosti: string;
  kuche: string;
  banya: string;
  marki: string[]; // коя марка с коя е сменена при махната отметка
};

export type Proekt = {
  vhod: Vhod;
  stai: ProektStaia[];
  steni: Stena[];
  otvori: Otvor[];
  mebeli: Mebel[];
  materiali: Record<MatKlyuch, MaterialInfo>;
  akcentStena: { stenaId: string; strana: "minus" | "plus"; dalzh: number } | null; // dalzh: широчината в стаята
  koti: Kota[];
  etiketi: Etiket[];
  proverki: Proverka[];
  popravki: Popravka[];
  belezhki: Belezhki;
  peralnyaVKilera: boolean; // пералнята е в П.пом.
  plosht: number; // сборът на помещенията, кв. м (по чертежа)
};

// ───────── сметката ─────────

export type SmetkaGrupa = "podove" | "steni" | "banya" | "kuhnya" | "mebeli" | "vrati" | "izpalnenie";
export type BrokerRed = "materiali" | "kuhnyaMebeli" | "banya" | "izpalnenie";

export type SmetkaRed = {
  id: string;
  grupa: SmetkaGrupa;
  broker: BrokerRed;
  ime: string;
  marka?: string;
  kod?: string;
  kade: string; // „Дневна, спалня 1, коридор“
  kolichestvo: number; // в мерната единица на цената
  edinica: string; // „кв. м“, „л“, „бр.“, „л. м“, „лист“
  kupuvane?: string; // „33 пакета по 2,22 кв. м“
  kakSmetnato: string[]; // редовете на „Как е сметнато“
  ot: number; // примерна сума в €
  do: number;
};

export type Smetka = {
  variant: VariantId;
  klas: KlasId;
  redove: SmetkaRed[];
  grupi: { id: SmetkaGrupa; ime: string; ot: number; do: number }[];
  broker: { id: BrokerRed; ime: string; ot: number; do: number }[];
  materiali: { ot: number; do: number };
  izpalnenie: { ot: number; do: number };
  obshto: { ot: number; do: number };
  plosht: number;
  veranda: number; // кв. м по чертежа, извън сметката
  // Площите точно както ги изреди Илиян: стени, тавани, настилки, плочки, плоскости в кухнята (кв. м, нето).
  ploshti: { steni: number; tavani: number; podove: number; plochki: number; ploskostiKuhnya: number };
};

// ───────── 3D сцената (Scena3D.tsx, зарежда се мързеливо) ─────────

export type Scena3DRezhim = "otgore" | "razhodka";

export type Scena3DApi = {
  // JPEG dataURL на текущия изглед с надпис „🤖 AI дизайн · примерно“ в ъгъла.
  snimka: () => string | null;
  // Кадър от готова гледна точка (за листа на брокера), без да мърда камерата на човека.
  snimkaOt: (kade: StaiaBtn | "otgore") => string | null;
  // Няколко кадъра наведнъж в стила на даден вариант (листът за брокера говори за варианта,
  // не за „Топла класика“); сцената се връща в стила, в който я гледа човекът.
  snimkiOt: (kade: (StaiaBtn | "otgore")[], stil: VariantId) => (string | null)[];
};

export type Scena3DProps = {
  proekt: Proekt;
  rezhim: Scena3DRezhim;
  // Полет до стая. n расте при всяко натискане, за да полети пак до същата.
  cel: { staia: StaiaBtn; n: number } | null;
  razmeri: boolean; // „📏 Размери“
  video: "spryano" | "varvi" | "pauza"; // „▶ Видео разходка“
  onVideoKrai: () => void;
  onGotovo: () => void; // първият кадър е нарисуван
  onGreshka: () => void; // няма WebGL или контекстът падна
  onApi?: (api: Scena3DApi | null) => void;
  className?: string;
  // Как изглежда 3D-то: "klasika" = по рендерите на клиента (по подразбиране),
  // или стилът на избрания вариант. Сметката и материалите в офертата не зависят от него.
  stil?: "klasika" | VariantId;
};
