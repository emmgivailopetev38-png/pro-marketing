import type { Sabitie } from "@/components/demo-kit";

/* Денят в магазина. SABITIA е единственият масив: броячите, камерите, дневникът и отчетът се смятат от него. Всичко е примерно. */

/** Влезли през входа по часове, от 7 до 20 ч. Събитията взимат бройката си оттук. */
export const PO_CHASOVE = [24, 58, 71, 66, 83, 97, 62, 55, 69, 98, 121, 87, 41];
const vlezliDo = (chas: string) => {
  const [h, m] = chas.split(":").map(Number);
  return PO_CHASOVE.reduce((a, n, i) => a + (i + 7 < h ? n : i + 7 === h ? Math.floor((n * m) / 60) : 0), 0);
};

/** Приемането в 08:20: фактурата срещу прочетеното с мобилното устройство. */
export const PRIEMANE = [
  { ime: "Мляко 1 л", faktura: 48, procheteno: 48 },
  { ime: "Кисело мляко 400 г", faktura: 60, procheteno: 56 },
  { ime: "Масло 125 г", faktura: 40, procheteno: 40 },
  { ime: "Извара 500 г", faktura: 20, procheteno: 18 },
];
export const RAZLIKI = PRIEMANE.filter((x) => x.faktura !== x.procheteno);
export const LIPSVAT = RAZLIKI.reduce((a, x) => a + x.faktura - x.procheteno, 0);

export type Kadar = { opashka: number; dostavka: boolean; zona: "Хляб" | "Топла точка" | "Плодове" };
type Dnes = Sabitie & {
  koi: "🤖 агентът" | "👤 ти" | "👥 офисът" | "📷 камерата";
  vlezli: number;
  zayavki?: number;
  razliki?: number;
  reviziya?: number;
  zadacha?: number;
  prodadeni?: number;
  utre?: number;
  kadar?: Kadar;
  dnevnik?: string;
};

const DOSTAVCHITSI = 5;
const OPASHKA = 7;
const den = (chas: string, koi: Dnes["koi"], ikona: string, tekst: string, oshte: Partial<Dnes> = {}): Dnes => ({ chas, koi, ikona, tekst, ms: 2350, vlezli: vlezliDo(chas), ...oshte });

export const SABITIA: Dnes[] = [
  den("22:05", "🤖 агентът", "🌙", `Агентът готви заявките за утре към ${DOSTAVCHITSI} доставчици.`, { vlezli: 0 }),
  den("07:00", "🤖 агентът", "📋", `${DOSTAVCHITSI} заявки чакат твоето одобрение.`),
  den("07:12", "👤 ти", "✅", `Одобри ${DOSTAVCHITSI} заявки. Чак сега влязоха в складовата програма.`, { zayavki: DOSTAVCHITSI, dnevnik: `Емо одобри ${DOSTAVCHITSI} заявки` }),
  den("08:04", "📷 камерата", "🚚", "На рампата пристигна доставка. Приемането за този доставчик се отвори само.", { kadar: { opashka: 2, dostavka: true, zona: "Хляб" } }),
  den("08:20", "👥 офисът", "🔴", `Прочетеното не съвпада с фактурата на ${RAZLIKI.length} реда. Липсват ${LIPSVAT} бр.`, { razliki: RAZLIKI.length, vid: "greshka", ms: 3000 }),
  den("08:31", "👥 офисът", "📄", "Документът за заприхождаване е подготвен, офисът го потвърждава.", { zadacha: 1, dnevnik: "Офисът потвърди приемането" }),
  den("09:12", "👤 ти", "🏷️", "Пусна промоцията на кашкавала на сайта и в приложението.", { dnevnik: "Емо пусна промоция „Кашкавал 400 г“" }),
  den("11:40", "📷 камерата", "🧍", `${OPASHKA} души чакат на касите. Управителят получи: „Отвори каса 3“.`, { vid: "chovek", kadar: { opashka: OPASHKA, dostavka: false, zona: "Топла точка" } }),
  den("13:00", "🤖 агентът", "🍲", "Менюто на топлата точка е на сайта и в приложението."),
  den("15:10", "👥 офисът", "🧀", "Ревизия на група „Млечни“: 3 артикула с разлика. Има задача за офиса.", { reviziya: 3, zadacha: 1, vid: "greshka" }),
  den("17:30", "🤖 агентът", "📈", "От промоцията на кашкавала са продадени 31 бр.", { prodadeni: 31, kadar: { opashka: 4, dostavka: false, zona: "Плодове" } }),
  den("20:00", "🤖 агентът", "📊", "Отчетът за деня е готов. Утре идват 4 доставчици.", { utre: 4 }),
];

const sbor = (m: readonly Dnes[], k: "zayavki" | "razliki" | "reviziya" | "zadacha" | "prodadeni" | "utre") => m.reduce((a, x) => a + (x[k] ?? 0), 0);

/** Всички числа на страницата идват оттук. */
export const smetni = (m: readonly Dnes[]) => ({
  vlezli: m.at(-1)?.vlezli ?? 0,
  zayavki: sbor(m, "zayavki"),
  pri: sbor(m, "razliki"),
  reviziya: sbor(m, "reviziya"),
  razliki: sbor(m, "razliki") + sbor(m, "reviziya"),
  zadachi: sbor(m, "zadacha"),
  prodadeni: sbor(m, "prodadeni"),
  utre: sbor(m, "utre"),
});
export const VSICHKO = smetni(SABITIA);
export const KADRI = SABITIA.flatMap((x) => (x.kadar ? [{ chas: x.chas, vlezli: x.vlezli, ...x.kadar }] : []));
export const DNEVNIK: Sabitie[] = SABITIA.flatMap((x) => (x.dnevnik ? [{ chas: x.chas, tekst: x.dnevnik }] : []));

/* Промоцията: артикулите са примерни, без марки. `dni` е за колко дни стига стоката при промоция. */
export const ARTIKULI = [
  { ime: "Кашкавал 400 г", ikona: "🧀", tsena: 6.49, promo: "5,29", ima: 46, dobavi: 24, ed: "бр." },
  { ime: "Банани, кг", ikona: "🍌", tsena: 1.79, promo: "1,39", ima: 85, dobavi: 36, ed: "кг" },
  { ime: "Пилешко филе, кг", ikona: "🍗", tsena: 7.29, promo: "5,99", ima: 38, dobavi: 20, ed: "кг" },
  { ime: "Кафе 250 г", ikona: "☕", tsena: 4.59, promo: "3,69", ima: 52, dobavi: 24, ed: "бр." },
  { ime: "Олио 1 л", ikona: "🌻", tsena: 2.19, promo: "1,79", ima: 94, dobavi: 60, ed: "бр." },
  { ime: "Домати, кг", ikona: "🍅", tsena: 2.99, promo: "2,29", ima: 64, dobavi: 30, ed: "кг" },
];
export const DOKOGA = [
  { id: "dnes", ime: "днес", nadpis: "само днес" },
  { id: "nedelya", ime: "до неделя", nadpis: "до неделя" },
  { id: "sedem", ime: "7 дни", nadpis: "до 20.01" },
];
export const YASTIYA = [
  { ime: "Мусака", ikona: "🥘", tsena: 3.4 },
  { ime: "Пиле с ориз", ikona: "🍗", tsena: 3.9 },
  { ime: "Таратор", ikona: "🥒", tsena: 1.6 },
];
export const evro = (x: number) => `${x.toFixed(2).replace(".", ",")} €`;

/* Кой какво вижда */
export type Rolya = "ti" | "ofis" | "kasa";
export const ROLI: { id: Rolya; ime: string }[] = [
  { id: "ti", ime: "Ти" },
  { id: "ofis", ime: "Офисът" },
  { id: "kasa", ime: "Касиер" },
];
export const PRAVA: { ime: string; koi: Rolya[] }[] = [
  { ime: "Заявки", koi: ["ti", "ofis"] },
  { ime: "Приемане на стока", koi: ["ti", "ofis"] },
  { ime: "Ревизии", koi: ["ti", "ofis"] },
  { ime: "Промоции и меню", koi: ["ti", "ofis", "kasa"] },
  { ime: "Маржове и цени", koi: ["ti"] },
  { ime: "Камери", koi: ["ti"] },
  { ime: "Другите ти фирми", koi: ["ti"] },
];
