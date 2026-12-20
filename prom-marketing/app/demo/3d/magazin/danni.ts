/* Примерните данни на демото. Магазинът, продуктите, цените и обектите са измислени, за да покажат идеята.
   Цените са кръгли, в евро. Продуктите „на тегло“ са с цена за 1 кг. */

export const IME_MAGAZIN = "Вашата месарница";

/** Как се рисува продуктът в 3D картичката (без снимки, само форми). */
export type Vid = "salam" | "nadenitsa" | "parcha" | "kyufteta" | "pastarma" | "slanina";

export type Produkt = {
  id: string;
  ime: string;
  cena: number;
  ed: "kg" | "br";
  vid: Vid;
  /** Основният цвят на месото в рисунката. */
  cvyat: string;
  opis: string;
};

export const PRODUKTI: Produkt[] = [
  { id: "salam", ime: "Домашен салам", cena: 12, ed: "kg", vid: "salam", cvyat: "#b0413e", opis: "Варено-пушен салам за сандвичи. Нарязваме го на тънко." },
  { id: "lukanka", ime: "Луканка", cena: 8, ed: "br", vid: "salam", cvyat: "#7a2a2a", opis: "Сурово-сушена, с черен пипер и кимион." },
  { id: "nadenitsa", ime: "Наденица за скара", cena: 9, ed: "kg", vid: "nadenitsa", cvyat: "#a8553f", opis: "Прясна наденица, готова за скарата." },
  { id: "sudzhuk", ime: "Суджук", cena: 8, ed: "br", vid: "nadenitsa", cvyat: "#6e2522", opis: "Сушен суджук във форма на подкова." },
  { id: "vrat", ime: "Свински врат", cena: 7, ed: "kg", vid: "parcha", cvyat: "#c8615a", opis: "Без кост, нарязан на пържоли по твой избор." },
  { id: "teleshko", ime: "Телешко филе", cena: 20, ed: "kg", vid: "parcha", cvyat: "#a52f35", opis: "Крехко филе за тиган или фурна." },
  { id: "kebapcheta", ime: "Кебапчета", cena: 10, ed: "kg", vid: "kyufteta", cvyat: "#8c4a35", opis: "Подправени по рецептата на магазина." },
  { id: "kyufteta", ime: "Кюфтета", cena: 10, ed: "kg", vid: "kyufteta", cvyat: "#94563c", opis: "Готови за скара или фурна." },
  { id: "pastarma", ime: "Пастърма", cena: 30, ed: "kg", vid: "pastarma", cvyat: "#7d1f24", opis: "Сушено филе, нарязано на тънки листа." },
  { id: "slanina", ime: "Пушена сланина", cena: 14, ed: "kg", vid: "slanina", cvyat: "#c97a62", opis: "Мека, опушена, с червен пипер." },
];

export const P: Record<string, Produkt> = Object.fromEntries(PRODUKTI.map((p) => [p.id, p]));

/** Количество: за продуктите на тегло е в грамове, за останалите е в брой. */
export type Red = { id: string; kol: number };

export type Kutiya = { id: string; ime: string; kratko: string; sastav: Red[]; otstapka: number };

export const KUTII: Kutiya[] = [
  { id: "skara", ime: "Кутия „Скара“", kratko: "За събота в двора, за 4 души.", sastav: [{ id: "kebapcheta", kol: 1000 }, { id: "kyufteta", kol: 1000 }, { id: "nadenitsa", kol: 500 }, { id: "vrat", kol: 1000 }], otstapka: 0.1 },
  { id: "meze", ime: "Кутия „Мезе“", kratko: "Сухи мезета за гости и вино.", sastav: [{ id: "lukanka", kol: 1 }, { id: "sudzhuk", kol: 1 }, { id: "pastarma", kol: 200 }, { id: "slanina", kol: 300 }, { id: "salam", kol: 300 }], otstapka: 0.1 },
  { id: "sedmica", ime: "Кутия „Седмица“", kratko: "Месото за готвене за цялата седмица.", sastav: [{ id: "vrat", kol: 1000 }, { id: "teleshko", kol: 500 }, { id: "kyufteta", kol: 500 }], otstapka: 0.08 },
];

export const K: Record<string, Kutiya> = Object.fromEntries(KUTII.map((k) => [k.id, k]));

/** Обектите на примерната карта. Координатите са в метри по условна мрежа, не са истински. */
export type Obekt = { id: string; ime: string; kakvo: string; opis: string; chasove: [number, number]; x: number; z: number };

export const OBEKTI: Obekt[] = [
  { id: "o1", ime: "Обект 1", kakvo: "Магазинът", opis: "Витрината, кутиите и поръчките за вземане.", chasove: [8, 19], x: -2.2, z: 0.6 },
  { id: "o2", ime: "Обект 2", kakvo: "Щанд на пазара", opis: "Прясно месо и скара в събота и неделя.", chasove: [7, 14], x: 1.6, z: -1.8 },
  { id: "o3", ime: "Обект 3", kakvo: "Цехът и доставките", opis: "Оттук тръгват поръчките до вратата.", chasove: [6, 16], x: 2.4, z: 2.2 },
];

export function evro(n: number) {
  return `${n.toLocaleString("bg-BG", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })} €`;
}

export function kolTekst(p: Produkt, kol: number) {
  if (p.ed === "br") return `${kol} бр.`;
  return kol >= 1000 ? `${(kol / 1000).toLocaleString("bg-BG")} кг` : `${kol} г`;
}

export function cenaRed(r: Red) {
  const p = P[r.id];
  return p.ed === "kg" ? (p.cena * r.kol) / 1000 : p.cena * r.kol;
}

export function cenaKutiya(k: Kutiya) {
  const stara = k.sastav.reduce((s, r) => s + cenaRed(r), 0);
  const nova = Math.round(stara * (1 - k.otstapka));
  return { stara, nova };
}

/** Колко се добавя с едно натискане: 500 г за продуктите на тегло, 1 брой за останалите. */
export function stapka(p: Produkt) {
  return p.ed === "kg" ? 500 : 1;
}
