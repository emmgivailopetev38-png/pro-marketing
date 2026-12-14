/* Един източник на истина за демото „Фитнесът работи сам“.
   Всички хора, часове и суми са ПРИМЕРНИ. Отчетът вечерта, вратата и краят на
   страницата се смятат само оттук, затова превключвателите се виждат навсякъде. */

export const DEN = "вторник, 15.12";
export const KARTA_EVRO = 40; // примерна цена на месечната карта
export const KARTA_DO = "14.01";

export type Koi = "odobrenie" | "preporaka";
export type Chasove = "06-23" | "24";
export type Napomnyane = 3 | 7;
export type Reshenie = "odobren" | "otkazan" | null;

export type Pravila = { koi: Koi; chasove: Chasove; napomnyane: Napomnyane };

export type Sastoyanie = {
  stapka: number;
  reshenie: Reshenie;
  platil: boolean;
  vlyazal: boolean;
  stefanOpit: boolean;
  stefanPlatil: boolean;
  pravila: Pravila;
  vidyani: number[]; // видените стъпки (отметки ✓)
};

export const NACHALO: Sastoyanie = {
  stapka: 0,
  reshenie: null,
  platil: false,
  vlyazal: false,
  stefanOpit: false,
  stefanPlatil: false,
  pravila: { koi: "odobrenie", chasove: "06-23", napomnyane: 3 },
  vidyani: [0],
};

/* Новият човек от водача. Илюстрация с инициали, без лице. */
export const NOV = { ime: "Мартин К.", inic: "МК", molbaV: "18:31", vlyazalV: "18:42", tel: "08•• ••• 412" };
/* Членът с изтеклата карта (хванатата грешка). */
export const STEFAN = { ime: "Стефан", kratko: "Стефан Д.", iztekla: "12.12", opitV: "19:05" };

export type Chlen = {
  ime: string;
  do: string; // валидна до
  dniDo: number; // колко дни остават от днес
  vlyazalV?: string; // влязъл днес
  platilDnes?: boolean;
};

export const CHLENOVE: Chlen[] = [
  { ime: "Николай С.", do: "09.01", dniDo: 25, vlyazalV: "06:14" },
  { ime: "Христо П.", do: "21.12", dniDo: 6, vlyazalV: "07:02" },
  { ime: "Мария Й.", do: "20.12", dniDo: 5, vlyazalV: "08:30" },
  { ime: "Румен А.", do: "03.01", dniDo: 19, vlyazalV: "12:47" },
  { ime: "Петя Г.", do: "17.12", dniDo: 2, vlyazalV: "17:05" },
  { ime: "Лора К.", do: "14.01", dniDo: 30, vlyazalV: "17:38", platilDnes: true },
  { ime: "Ангел Ц.", do: "14.01", dniDo: 30, vlyazalV: "18:10", platilDnes: true },
  { ime: "Виктор Н.", do: "18.12", dniDo: 3 },
  { ime: "Калоян В.", do: "28.12", dniDo: 13 },
];

/* Ива идва по препоръка на Петя: правилото решава дали чака теб. */
export const IVA = { ime: "Ива Т.", preporaka: "Петя Г." };
/* Калоян опитва в 05:20, преди 06:00: работното време решава дали влиза (и е преди отчета в 21:00). */
export const KASEN = { ime: "Калоян В.", v: "05:20" };
/* Сутрешната молба без снимка, която си отказал. */
export const OTKAZANA_SUTRIN = { ime: "молба без снимка", v: "09:12" };

export type Red = { v: string; tekst: string; vid: "vlez" | "plat" | "stop" | "molba" | "ai" };

/* Лентата „Какво стана днес“, подредена по час. */
export function lenta(s: Sastoyanie): Red[] {
  const r: Red[] = [];
  for (const c of CHLENOVE) {
    /* подновяването е преди влизането: вратата пуска само активна карта */
    if (c.platilDnes) r.push({ v: c.vlyazalV ?? "", tekst: `${c.ime} поднови картата от линка`, vid: "plat" });
    if (c.vlyazalV) r.push({ v: c.vlyazalV, tekst: `${c.ime} влезе`, vid: "vlez" });
  }
  r.push({ v: OTKAZANA_SUTRIN.v, tekst: `Отказа ${OTKAZANA_SUTRIN.ime}`, vid: "stop" });
  if (s.pravila.koi === "preporaka") {
    r.push({ v: "10:06", tekst: `${IVA.ime} пусната сама: препоръка от ${IVA.preporaka}`, vid: "ai" });
    r.push({ v: "10:41", tekst: `${IVA.ime} влезе`, vid: "vlez" });
  } else {
    r.push({ v: "10:20", tekst: `Одобри ${IVA.ime} (препоръка от ${IVA.preporaka})`, vid: "molba" });
    r.push({ v: "10:41", tekst: `${IVA.ime} влезе`, vid: "vlez" });
  }
  r.push({ v: "10:24", tekst: `${IVA.ime} плати картата`, vid: "plat" });
  if (s.reshenie === "odobren") r.push({ v: "18:33", tekst: `Одобри ${NOV.ime}`, vid: "molba" });
  if (s.reshenie === "otkazan") r.push({ v: "18:33", tekst: `Отказа ${NOV.ime}`, vid: "stop" });
  if (s.platil) r.push({ v: "18:35", tekst: `${NOV.ime} плати картата`, vid: "plat" });
  if (s.vlyazal) r.push({ v: NOV.vlyazalV, tekst: `${NOV.ime} влезе`, vid: "vlez" });
  if (s.stefanOpit) r.push({ v: STEFAN.opitV, tekst: `${STEFAN.kratko}: изтекла карта, вратата не отвори, отиде му линк`, vid: "stop" });
  if (s.stefanPlatil) {
    r.push({ v: "19:07", tekst: `${STEFAN.kratko} поднови от линка`, vid: "plat" });
    r.push({ v: "19:08", tekst: `${STEFAN.kratko} влезе`, vid: "vlez" });
  }
  if (s.pravila.chasove === "24") r.push({ v: KASEN.v, tekst: `${KASEN.ime} влезе`, vid: "vlez" });
  else r.push({ v: KASEN.v, tekst: `${KASEN.ime}: извън часовете, не е пуснат`, vid: "stop" });
  return r.sort((a, b) => a.v.localeCompare(b.v));
}

export type Otchet = {
  vlezli: number;
  platili: number;
  suma: number;
  izticat: Chlen[];
  otkazani: number;
  izvanChasa: number;
  samiPoPreporaka: number;
};

export function otchet(s: Sastoyanie): Otchet {
  const l = lenta(s);
  const platili = l.filter((x) => x.vid === "plat").length;
  return {
    vlezli: l.filter((x) => x.vid === "vlez").length,
    platili,
    suma: platili * KARTA_EVRO,
    izticat: CHLENOVE.filter((c) => c.dniDo <= s.pravila.napomnyane).sort((a, b) => a.dniDo - b.dniDo),
    otkazani: 1 + (s.reshenie === "otkazan" ? 1 : 0),
    izvanChasa: s.pravila.chasove === "24" ? 0 : 1,
    samiPoPreporaka: s.pravila.koi === "preporaka" ? 1 : 0,
  };
}

export type Stapka = { id: string; glava: Glava; zaglavie: string; tekst: string };
export type Glava = "molbi" | "vrata" | "pravila" | "otchet";

export const GLAVI: { id: Glava; ime: string; zaKogo: string }[] = [
  { id: "molbi", ime: "Молби", zaKogo: "ти, на телефона" },
  { id: "vrata", ime: "Вратата", zaKogo: "членовете, на входа" },
  { id: "pravila", ime: "Кого пускам", zaKogo: "ти, веднъж" },
  { id: "otchet", ime: "Отчет", zaKogo: "ти, в 21:00" },
];

export const STAPKI: Stapka[] = [
  { id: "molba", glava: "molbi", zaglavie: "Нов човек пуска молба", tekst: "Отваря линка от сайта или от Facebook, пише името си и си прави селфи. Натисни „Изпрати молбата“." },
  { id: "odobri", glava: "molbi", zaglavie: "Молбата идва на твоя телефон", tekst: "Виждаш снимката и решаваш ти. Един бутон: „Одобри“ или „Откажи“." },
  { id: "plashta", glava: "molbi", zaglavie: "Плаща и получава картата", tekst: "Плаща с карта от телефона. Картата с QR код влиза в телефона му веднага." },
  { id: "vrata", glava: "vrata", zaglavie: "Вратата го пуска", tekst: "Показва QR кода на четеца. Вратата светва зелено и отваря." },
  { id: "greshka", glava: "vrata", zaglavie: "Изтеклата карта не отваря", tekst: "Системата му праща линк за подновяване. Плаща от телефона и влиза, без да ти звъни." },
  { id: "pravila", glava: "pravila", zaglavie: "Правилата ги решаваш ти", tekst: "Смени някое правило и виж как се променя отчетът вечерта." },
  { id: "otchet", glava: "otchet", zaglavie: "Вечерта: отчетът на деня", tekst: "В 21:00 на телефона ти: кой влезе, кой плати, на кого изтича картата." },
];
