/* Данните на Марков 1991. Всичко е от markov1991.com към 16.12.2026 (sait-tekst.txt в папката на офертата).
   Цените са в евро с ДДС. Продуктите „по тегло“ се претеглят и цената е ориентировъчна (≈). */

export const IMG = "/demo/markov-1991";

export type Kategoriya = "susheni" | "shpekove" | "pusheni" | "kolbasi" | "presno" | "pekarna";

export const KATEGORII: { id: Kategoriya; ime: string }[] = [
  { id: "susheni", ime: "Сурово-сушени" },
  { id: "shpekove", ime: "Шпекове и сланини" },
  { id: "pusheni", ime: "Пушени" },
  { id: "kolbasi", ime: "Колбаси" },
  { id: "presno", ime: "Прясно месо и скара" },
  { id: "pekarna", ime: "Пекарна" },
];

export type Produkt = {
  id: string;
  ime: string;
  kat: Kategoriya;
  /** Цена в евро: за брой/тарелка или за 1 кг. */
  cena: number;
  ed: "br" | "kg" | "tarelka";
  /** Мин. и стъпка в грамове (за продуктите на тегло). */
  min?: number;
  stapka?: number;
  snimka?: string;
  opis: string;
  samoKaravana?: boolean;
  varviS?: string[];
  otziv?: { ime: string; tekst: string };
};

const t = (min: number, stapka: number) => ({ ed: "kg" as const, min, stapka });

export const PRODUKTI: Produkt[] = [
  { id: "lukanka", ime: "Луканка", kat: "susheni", cena: 10, ed: "br", snimka: "p-lukanka", opis: "Сурово сушена, от свинско и говеждо, с черен пипер и кимион. Отвън е с бяла благородна плесен.", varviS: ["petrohan", "tsarska-slanina"] },
  { id: "sudzhuk", ime: "Суджук", kat: "susheni", cena: 10, ed: "br", snimka: "p-sudzhuk", opis: "Във форма на подкова, с кимион и черен пипер. Зрее и се суши бавно.", varviS: ["lukanka", "sushen-vrat"] },
  { id: "petrohan", ime: "Петрохан", kat: "susheni", cena: 10, ed: "br", snimka: "p-petrohan", opis: "Свинско и телешко с чубрица. Леко опушен, мезе за вино.", varviS: ["lukanka", "sudzhuk"] },
  { id: "sushen-vrat", ime: "Сушен врат (пастърма)", kat: "susheni", cena: 40, ...t(200, 100), snimka: "p-sushen-vrat", opis: "Сушен свински врат. Нарязва се на тънко, за бира или вино.", varviS: ["lukanka", "tsarska-slanina"] },
  { id: "susheno-file", ime: "Сушено филе (пастърма)", kat: "susheni", cena: 40, ...t(200, 100), snimka: "p-susheno-file", opis: "Пастърма от филе, претеглена и нарязана за теб.", varviS: ["sushen-vrat", "lukanka"] },
  { id: "delikatesen-shpek", ime: "Деликатесен шпек", kat: "shpekove", cena: 20, ...t(200, 100), snimka: "p-shpek", opis: "Шпек с мраморен срез и парченца сланина. Различава се от шпековия салам по подправките.", varviS: ["zagrebski-shpek", "lukanka"] },
  { id: "zagrebski-shpek", ime: "Загребски шпек", kat: "shpekove", cena: 20, ...t(200, 100), snimka: "p-zagrebski-shpek", opis: "Шпек на тънки шайби, за сандвичи и мезета.", varviS: ["delikatesen-shpek", "tsarska-slanina"] },
  { id: "shpekov-salam", ime: "Шпеков салам", kat: "shpekove", cena: 20, ...t(200, 100), snimka: "p-shpekov-salam", opis: "Варено-пушен, от обезкостено свинско. Вкусът на детството.", varviS: ["delikatesen-shpek", "lukanka"] },
  { id: "rumanski-shpek", ime: "Румънски шпек", kat: "shpekove", cena: 20, ...t(200, 100), snimka: "p-shpek", opis: "Шпек от смляно месо със сланина и подправки, сушен.", varviS: ["srabski-shpek"] },
  { id: "srabski-shpek", ime: "Сръбски шпек", kat: "shpekove", cena: 20, ...t(200, 100), snimka: "p-shpek", opis: "Шпек с мек и пикантен вкус. Реже се на тънко.", varviS: ["rumanski-shpek"] },
  { id: "tsarska-slanina", ime: "Царска сланина", kat: "shpekove", cena: 17, ...t(200, 100), snimka: "p-pushena-slanina", opis: "Пушена сланина, мека и пивка. С червен пипер или шарена сол.", varviS: ["lukanka", "sushen-vrat"], otziv: { ime: "Tihomir Todorov", tekst: "Взех си царска сланина – приготвена е просто уникално." } },
  { id: "dimlyano-meso", ime: "Димляно месо", kat: "pusheni", cena: 20, ...t(200, 100), snimka: "p-dimlyano-meso", opis: "Опушено по традиционен начин. Нарязано на тънко за мезе.", varviS: ["pusheni-buzi", "tsarska-slanina"] },
  { id: "pusheni-buzi", ime: "Пушени бузи (гуанчале)", kat: "pusheni", cena: 20, ...t(200, 100), snimka: "p-pusheni-buzi", opis: "Хем месо, хем сланина. За карбонара, яхнии и боб.", varviS: ["dimlyano-meso"] },
  { id: "varena-nadenitsa", ime: "Варена наденица", kat: "kolbasi", cena: 16, ...t(200, 100), snimka: "p-varena-nadenitsa", opis: "Готова за ядене. За закуска, сандвич или запечена на тиган.", varviS: ["hamburgski-salam"] },
  { id: "salam-kamchia", ime: "Салам „Камчия“", kat: "kolbasi", cena: 10, ...t(200, 100), snimka: "p-salam-kamchia", opis: "Салам за всеки ден, за сандвича в училище и на работа.", varviS: ["varena-nadenitsa"] },
  { id: "hamburgski-salam", ime: "Хамбургски салам", kat: "kolbasi", cena: 16, ...t(200, 100), snimka: "p-hamburgski-salam", opis: "Малотраен салам за сандвичи. Пази се в хладилник.", varviS: ["salam-kamchia"] },
  { id: "babe", ime: "Бабе", kat: "kolbasi", cena: 8, ...t(200, 100), snimka: "p-babe", opis: "По стара рецепта: карантия, ориз и подправки в естествено черво. Особено около Коледа.", varviS: ["bahur"] },
  { id: "bahur", ime: "Бахур", kat: "kolbasi", cena: 8, ...t(200, 100), snimka: "p-bahur", opis: "Пече се или се вари и се поднася топъл. За зимните празници.", varviS: ["babe"] },
  { id: "kebapche", ime: "Кебапче", kat: "presno", cena: 7, ed: "tarelka", snimka: "p-kebapche", opis: "С кориандър, кимион и черен пипер. Тарелка 700 г.", varviS: ["kyufte", "surova-nadenitsa"] },
  { id: "kyufte", ime: "Кюфте", kat: "presno", cena: 7, ed: "tarelka", snimka: "p-kyufte", opis: "Подправено по рецептата на месарницата. Тарелка 700 г.", varviS: ["kebapche", "karnache"] },
  { id: "karnache", ime: "Кърначе", kat: "presno", cena: 7, ed: "tarelka", snimka: "p-karnache", opis: "Голямо, завито и кръгло. Тарелка 700 г.", varviS: ["kebapche", "kyufte"] },
  { id: "surova-nadenitsa", ime: "Сурова наденица", kat: "presno", cena: 7.4, ...t(500, 250), snimka: "p-surova-nadenitsa", opis: "За скара на дървени въглища.", varviS: ["kebapche", "svinski-vrat"] },
  { id: "kayma", ime: "Кайма", kat: "presno", cena: 6, ...t(500, 250), snimka: "p-kayma", opis: "За мусака, пълнени чушки, кюфтета и сосове.", varviS: ["kebapche"] },
  { id: "svinski-vrat", ime: "Свински врат без кост", kat: "presno", cena: 5.2, ...t(500, 250), opis: "Сочен, за пържоли на скара, печено и гювеч. Нарязва се след поръчката.", varviS: ["surova-nadenitsa", "kebapche"] },
  { id: "teleshko-bon-file", ime: "Телешко бон филе", kat: "presno", cena: 19, ...t(500, 250), samoKaravana: true, opis: "Най-крехкото телешко, за стекове и медальони.", varviS: ["svinski-vrat"] },
  { id: "pileshko-file", ime: "Пилешко филе", kat: "presno", cena: 6.4, ...t(500, 250), samoKaravana: true, opis: "Постно и бързо за готвене. За скара, тиган и шишчета.", varviS: ["svinski-vrat"] },
];

/** Пекарната няма онлайн цени на сайта им: показваме асортимента без цена. */
export const PEKARNA = [
  "Бял и типов хляб с квас",
  "Ръжен и пълнозърнест хляб",
  "Многозърнест и царевичен хляб",
  "Селска питка с хрупкава коричка",
  "Баници, милинки и погачи",
  "Козунаци и домашни сладки",
];

export const P = Object.fromEntries(PRODUKTI.map((p) => [p.id, p])) as Record<string, Produkt>;

export const DOSTAVKA = { cena: 6.9, bezplatnaNad: 75, minPoruchka: 10 };

export const KONTAKT = {
  miroslav: { ime: "Мирослав Марков", rolya: "Търговски отдел, поръчки", tel: "+359 889 947 852", href: "tel:+359889947852" },
  georgi: { ime: "Георги Марков", rolya: "Технолог", tel: "+359 888 677 360", href: "tel:+359888677360" },
  imeil: "info@markov1991.com",
  adres: "ул. „Георги Димитров“ 58, с. Студено буче 3480, обл. Монтана",
};

export type Obekt = {
  id: string;
  ime: string;
  kade: string;
  opis: string;
  chasove?: [number, number];
  lat: number;
  lng: number;
  uput: string;
  tel: { tekst: string; href: string };
};

export const OBEKTI: Obekt[] = [
  { id: "magazin", ime: "Магазин, цех и пекарна", kade: "с. Студено буче", opis: "ул. „Георги Димитров“ 58. Прясно месо, колбасите от цеха и хлябът от пещта.", chasove: [8, 20], lat: 43.458533, lng: 23.1907272, uput: "https://www.google.com/maps/dir/?api=1&destination=43.458533,23.1907272", tel: { tekst: "Обади се", href: KONTAKT.miroslav.href } },
  { id: "skara", ime: "Скара на жар и кафе", kade: "с. Студено буче", opis: "На около 150 м от магазина. Скара на дървени въглища, салати и кафе за път.", lat: 43.457778, lng: 23.1922895, uput: "https://www.google.com/maps/dir/?api=1&destination=43.457778,23.1922895", tel: { tekst: "Обади се", href: KONTAKT.georgi.href } },
  { id: "blagovo", ime: "Каравана и скара", kade: "с. Благово, обл. Монтана", opis: "Скара и продуктите на месарницата. Тук вземаш и онлайн поръчката си.", chasove: [8, 20], lat: 43.3523049, lng: 23.2176229, uput: "https://www.google.com/maps/dir/?api=1&destination=43.3523049,23.2176229", tel: { tekst: "Обади се", href: KONTAKT.georgi.href } },
  { id: "sofia", ime: "Каравана и скара", kade: "София", opis: "Скара на жар, колбаси и деликатеси. Пункт за вземане на онлайн поръчки.", chasove: [8, 20], lat: 42.677025, lng: 23.2855175, uput: "https://www.google.com/maps/dir/?api=1&destination=42.677025,23.2855175", tel: { tekst: "Обади се", href: KONTAKT.georgi.href } },
];

export const GOOGLE = {
  kashta: "https://www.google.com/maps/place/?q=place_id:ChIJpSitMArLVEcRclbHIS9O-qQ",
  skara:
    "https://www.google.com/maps/place/%D0%9C%D0%B0%D0%B3%D0%B0%D0%B7%D0%B8%D0%BD+%D0%B8+%D0%A1%D0%BA%D0%B0%D1%80%D0%B0+%D0%BC%D0%B5%D1%81%D0%B0%D1%80%D1%81%D0%BA%D0%B0+%D0%BA%D1%8A%D1%89%D0%B0+%D0%9C%D0%B0%D1%80%D0%BA%D0%BE%D0%B2+1991/@43.457778,23.1922895,17z",
};

export const ISHLEME_MESO = [
  { id: "svinsko", ime: "Свинско", cena: 6.14 },
  { id: "ovche", ime: "Овче", cena: 9.2 },
  { id: "teleshko", ime: "Телешко", cena: 8.18 },
  { id: "konsko", ime: "Конско", cena: 8.18 },
  { id: "divech", ime: "Дивеч", cena: 9.71 },
];
export const ISHLEME_IZDELIA = ["Луканка", "Суджук", "Чоризо", "Шпеков салам", "Кренвирш", "Бахур", "Сушено филе", "Сушено бон филе"];

export function evro(n: number) {
  return n.toLocaleString("bg-BG", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
}

export function grama(g: number) {
  return g >= 1000 ? `${(g / 1000).toLocaleString("bg-BG")} кг` : `${g} г`;
}

export function edinica(p: Produkt) {
  if (p.ed === "kg") return `${evro(p.cena)}/кг`;
  if (p.ed === "tarelka") return `${evro(p.cena)} · тарелка 700 г`;
  return `${evro(p.cena)} · 1 брой`;
}
