/* Един източник на истина за демото „Откъде дойдоха поръчките“ (fitnesdobavki.bg).
   Всички поръчки, суми и похарчено са ПРИМЕРНИ. Таблото, SEO листът, видеото и отчетът
   в понеделник се смятат само оттук, затова всяко „Одобри“ се вижда навсякъде.
   Имената на продуктите са от публичния сайт на магазина (неговата стока). */

export const SEDMICA = "7–13.12";
export const OTCHET_DEN = "понеделник, 14.12";

export type IzId = "fb" | "google" | "direkt" | "imeil";
export type PrId = "plant" | "kreatin" | "kazein" | "bcaa" | "pump" | "d3" | "zinc" | "fastak" | "artic" | "thermo";

export const IZTOCHNICI: { id: IzId; ime: string; kratko: string; ikona: string; plateno: boolean }[] = [
  { id: "google", ime: "Google търсене", kratko: "Google", ikona: "🔎", plateno: false },
  { id: "direkt", ime: "Директно и стари клиенти", kratko: "Директно", ikona: "🔁", plateno: false },
  { id: "fb", ime: "Facebook реклама", kratko: "Facebook", ikona: "📣", plateno: true },
  { id: "imeil", ime: "Имейл", kratko: "Имейл", ikona: "✉️", plateno: false },
];

export const PRODUKTI: Record<PrId, { ime: string; kat: string }> = {
  plant: { ime: "Applied Nutrition Critical Plant Protein, 1800 g", kat: "Протеини" },
  kreatin: { ime: "Activlab CS Creatine Monohydrate, 300 g", kat: "Креатин" },
  kazein: { ime: "Myprotein Micellar Casein, 900 g", kat: "Протеини" },
  bcaa: { ime: "Applied Nutrition BCAA Amino-Hydrate, 450 g", kat: "Аминокиселини" },
  pump: { ime: "Applied Nutrition Pump 3G Pre-Workout, 375 g", kat: "Спортни добавки" },
  d3: { ime: "Myprotein Vitamin D3, 180 капсули", kat: "Витамини" },
  zinc: { ime: "Myprotein Zinc and Magnesium, 90 капсули", kat: "Минерали" },
  fastak: { ime: "Myprotein Natural Peanut Butter, 1000 g", kat: "Храни" },
  artic: { ime: "Gym Beam Articular Drink, 390 g", kat: "Стави" },
  thermo: { ime: "Activlab Thermo Shape 2.0, 180 капсули", kat: "Изгаряне на мазнини" },
};

/* ЕДИНИЯТ масив: поръчки за седмицата по източник и продукт (примерно).
   harch = похарчено за реклама на този продукт (само при Facebook). */
export type Red = { iz: IzId; pr: PrId; porachki: number; oborot: number; harch: number };

export const PORACHKI: Red[] = [
  { iz: "fb", pr: "pump", porachki: 6, oborot: 231.4, harch: 22.4 },
  { iz: "fb", pr: "thermo", porachki: 5, oborot: 148.9, harch: 38.9 },
  { iz: "fb", pr: "plant", porachki: 3, oborot: 177.6, harch: 18.9 },
  { iz: "fb", pr: "kreatin", porachki: 2, oborot: 51.8, harch: 8.2 },
  { iz: "google", pr: "plant", porachki: 7, oborot: 414.2, harch: 0 },
  { iz: "google", pr: "kazein", porachki: 5, oborot: 246.5, harch: 0 },
  { iz: "google", pr: "artic", porachki: 4, oborot: 103.6, harch: 0 },
  { iz: "google", pr: "d3", porachki: 4, oborot: 47.6, harch: 0 },
  { iz: "google", pr: "bcaa", porachki: 3, oborot: 98.7, harch: 0 },
  { iz: "direkt", pr: "kreatin", porachki: 9, oborot: 233.1, harch: 0 },
  { iz: "direkt", pr: "plant", porachki: 6, oborot: 355.2, harch: 0 },
  { iz: "direkt", pr: "zinc", porachki: 4, oborot: 63.8, harch: 0 },
  { iz: "direkt", pr: "fastak", porachki: 3, oborot: 44.7, harch: 0 },
  { iz: "imeil", pr: "kazein", porachki: 3, oborot: 147.9, harch: 0 },
  { iz: "imeil", pr: "fastak", porachki: 2, oborot: 29.8, harch: 0 },
  { iz: "imeil", pr: "d3", porachki: 2, oborot: 23.8, harch: 0 },
];

export const evro = (n: number) =>
  `${n.toLocaleString("bg-BG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
export const evroCyalo = (n: number) => `${Math.round(n).toLocaleString("bg-BG")} €`;

const sbor = (r: Red[], k: "porachki" | "oborot" | "harch") => r.reduce((a, x) => a + x[k], 0);

export type IzSbor = { id: IzId; ime: string; kratko: string; ikona: string; porachki: number; oborot: number; harch: number; izrechenie: string };

export function poIztochnik(): IzSbor[] {
  return IZTOCHNICI.map((iz) => {
    const r = PORACHKI.filter((x) => x.iz === iz.id);
    const porachki = sbor(r, "porachki");
    const oborot = sbor(r, "oborot");
    const harch = sbor(r, "harch");
    const top = [...r].sort((a, b) => b.porachki - a.porachki)[0];
    let izrechenie = "";
    if (iz.id === "fb") izrechenie = `От всеки 10 € във Facebook се върнаха около ${evroCyalo((oborot / harch) * 10)} оборот.`;
    if (iz.id === "google") izrechenie = `${porachki} поръчки от хора, които те намериха в Google. Без платен клик.`;
    if (iz.id === "direkt") izrechenie = `Стари клиенти, които сами пишат адреса. Най-често се връщат за ${kratkoIme(top.pr)}.`;
    if (iz.id === "imeil") izrechenie = `${porachki} поръчки от едно писмо до старите клиенти.`;
    return { ...iz, porachki, oborot, harch, izrechenie };
  }).sort((a, b) => b.oborot - a.oborot);
}

export function kratkoIme(pr: PrId) {
  return PRODUKTI[pr].ime.split(",")[0].replace(/^(Applied Nutrition|Activlab CS|Activlab|Myprotein|Gym Beam) /, "");
}

export type PrSbor = { pr: PrId; ime: string; kat: string; porachki: number; oborot: number; harch: number };

export function poProdukt(iz: IzId): PrSbor[] {
  return PORACHKI.filter((x) => x.iz === iz)
    .map((x) => ({ pr: x.pr, ime: PRODUKTI[x.pr].ime, kat: PRODUKTI[x.pr].kat, porachki: x.porachki, oborot: x.oborot, harch: x.harch }))
    .sort((a, b) => b.oborot - a.oborot);
}

export function obshto() {
  return { porachki: sbor(PORACHKI, "porachki"), oborot: sbor(PORACHKI, "oborot"), harch: sbor(PORACHKI, "harch") };
}

/* Предложението за седмицата: от най-слабата към най-силната реклама във Facebook. */
export function predlozhenie() {
  const fb = PORACHKI.filter((x) => x.harch > 0).map((x) => ({ ...x, vrashta: x.oborot / x.harch }));
  fb.sort((a, b) => a.vrashta - b.vrashta);
  const slab = fb[0];
  const silen = fb[fb.length - 1];
  return {
    ot: kratkoIme(slab.pr),
    kam: kratkoIme(silen.pr),
    otNa10: evroCyalo(slab.vrashta * 10),
    kamNa10: evroCyalo(silen.vrashta * 10),
    suma: 20,
  };
}

/* SEO: страниците и статията за тази седмица (примерно). */
export type SeoId = "s-plant" | "s-kazein" | "s-artic" | "s-statia";
export type SeoRed = {
  id: SeoId;
  vid: "stranica" | "statia";
  kade: string;
  problem: string;
  staro: string;
  novoZ: string;
  novoO: string;
  spryano?: string;
};

export const SEO: SeoRed[] = [
  {
    id: "s-artic",
    vid: "stranica",
    kade: "Gym Beam Articular Drink, 390 g",
    problem: "Няма описание",
    staro: "Gym Beam Articular Drink, 390 Grams",
    novoZ: "Articular Drink 390 g · колаген и витамин C за активни хора",
    novoO: "Напитка на прах с колаген и витамин C. Разбърква се във вода. Състав и вкусове на страницата.",
    spryano: "„лекува болките в ставите“",
  },
  {
    id: "s-plant",
    vid: "stranica",
    kade: "Applied Nutrition Critical Plant Protein, 1800 g",
    problem: "Няма описание",
    staro: "Applied Nutrition Critical Plant Protein, 1800 Grams",
    novoZ: "Растителен протеин 1800 g · Critical Plant Protein",
    novoO: "Протеин на растителна основа, без суроватка. За след тренировка и между храненията. Доставка в цялата страна.",
  },
  {
    id: "s-kazein",
    vid: "stranica",
    kade: "Myprotein Micellar Casein, 900 g",
    problem: "Слабо заглавие",
    staro: "Myprotein Micellar Casein, 900 Grams",
    novoZ: "Казеин за вечерта · Myprotein Micellar Casein 900 g",
    novoO: "Бавно усвояващ се протеин, който много хора пият преди сън. Вкусове и състав на страницата.",
  },
  {
    id: "s-statia",
    vid: "statia",
    kade: "Блог",
    problem: "Нова статия",
    staro: "",
    novoZ: "Креатин монохидрат: колко грама на ден и кога да го пиеш",
    novoO: "Около 900 думи, 4 подзаглавия, връзки към 3 продукта от магазина. Пише се по въпроса, който хората търсят в Google.",
  },
];

export type Rezhim = "spryanoChaka" | "vsichkoChaka";

export type Sastoyanie = {
  stapka: number;
  vidyani: number[];
  izbran: IzId | null;
  rezhim: Rezhim;
  odobreniSeo: SeoId[];
  videoOdobreno: boolean;
};

export const NACHALO: Sastoyanie = {
  stapka: 0,
  vidyani: [0],
  izbran: null,
  rezhim: "spryanoChaka",
  odobreniSeo: [],
  videoOdobreno: false,
};

export function chakaTeb(s: Sastoyanie, r: SeoRed) {
  if (s.odobreniSeo.includes(r.id)) return false;
  return s.rezhim === "vsichkoChaka" || Boolean(r.spryano);
}

export function chakat(s: Sastoyanie) {
  const seo = SEO.filter((r) => chakaTeb(s, r)).length;
  return { seo, video: s.videoOdobreno ? 0 : 1, obshto: seo + (s.videoOdobreno ? 0 : 1) };
}

export function otchet(s: Sastoyanie) {
  const iz = poIztochnik();
  const o = obshto();
  const opraveni = SEO.filter((r) => r.vid === "stranica" && !chakaTeb(s, r)).length;
  const statia = SEO.find((r) => r.vid === "statia")!;
  return { iz, o, opraveni, stranici: SEO.filter((r) => r.vid === "stranica").length, statiaKachena: !chakaTeb(s, statia), ch: chakat(s), p: predlozhenie() };
}

/* Видеото: раскадровка от снимката на продукта (CSS, без файл). */
export const VIDEO = {
  pr: "pump" as PrId,
  format: "9:16 · 0:15 · Reels и TikTok",
  kadri: [
    { t: "0:00", nadpis: "Последната серия е най-тежката", vid: "kuka" },
    { t: "0:04", nadpis: "Pump 3G · 375 g", vid: "produkt" },
    { t: "0:08", nadpis: "Пре-уъркаут от Applied Nutrition", vid: "detail" },
    { t: "0:12", nadpis: "🌐 fitnesdobavki.bg", vid: "krai" },
  ],
};

export const GLAVI = [
  { id: "tablo", ime: "Поръчките", zaKogo: "ти, сутринта" },
  { id: "seo", ime: "SEO", zaKogo: "страниците на магазина" },
  { id: "video", ime: "Видеа", zaKogo: "Reels и TikTok" },
  { id: "otchet", ime: "Отчет", zaKogo: "ти, понеделник 8:00" },
] as const;

export type GlavaId = (typeof GLAVI)[number]["id"];

export const STAPKI: { id: string; glava: GlavaId; zaglavie: string; tekst: string }[] = [
  { id: "vhod", glava: "tablo", zaglavie: "Отваряш едно табло", tekst: "Цялата седмица на магазина на един екран. Поръчките, оборотът и колко отиде за реклама." },
  { id: "iztochnici", glava: "tablo", zaglavie: "Откъде дойдоха поръчките", tekst: "Натисни Facebook и виж какво е продал." },
  { id: "produkti", glava: "tablo", zaglavie: "Кои продукти продаде", tekst: "Таблото се пренарежда по продукти. Сменяй източника отгоре и гледай как се сменя списъкът." },
  { id: "seo", glava: "seo", zaglavie: "Страници за оправяне", tekst: "Асистентът е подготвил нови заглавия и описания. Едното е спряно и чака теб. Натисни „Одобри“." },
  { id: "pravila", glava: "seo", zaglavie: "Какво минава само", tekst: "Ти решаваш кое минава само и кое чака теб. Смени го и виж как се сменя броят горе." },
  { id: "video", glava: "video", zaglavie: "Видео от снимката на продукта", tekst: "15 секунди за Reels и TikTok, направени от снимката на Pump 3G. Качва се след твоето „Одобри“." },
  { id: "otchet", glava: "otchet", zaglavie: "Отчетът в понеделник, 8:00", tekst: "Какво донесе поръчките, какво е оправено и едно предложение за седмицата." },
];
