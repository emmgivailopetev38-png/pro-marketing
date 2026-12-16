/* Всички текстове и числа на демото. Отчетът в 8:00 се смята от масива OBAZHDANIYA
   и от превключвателите (PRAVILA), затова числата на страницата не могат да се разминат. */

/** Публичният демо агент в ElevenLabs (allowlist за promarketing.pw, без подпис). */
export const AGENT_ID = "agent_1001m9xcwpjtf1c8ggs6tqdqeqhv";
/** Таванът на живия разговор (агентът има и свой таван 180 s). */
export const TAVAN_SEK = 180;

export const PODSKAZKI = [
  "Колко е Нова година за двама за три дни?",
  "Имате ли стая за 20 февруари?",
  "Искам да говоря с човек",
];

export const KONTAKT = {
  ime: "Ивайло Петев",
  telefon: "0877 399 963",
  tel: "tel:+359877399963",
  viber: "viber://chat?number=%2B359877399963",
};

/* ── Примерният разговор (23:40) ── */
export type Replika = { ot: "ai" | "gost"; tekst: string };

export const PRIMER: Replika[] = [
  { ot: "ai", tekst: "Здравейте! Тук е AI асистентът на Парк Хотел Пловдив. Разговорът се записва. С какво да Ви помогна?" },
  { ot: "gost", tekst: "Здравейте, търсим стая за Нова година. Двама сме, за три дни." },
  {
    ot: "ai",
    tekst:
      "Чудесно. За двойна стандартна стая тридневният пакет е 696 евро, за цялата стая. Вътре са новогодишната вечеря в ресторант „Лаута“ с DJ парти, закуските, брънчът на първи януари и Релакс клубът. Стандартна ли искате, или да Ви кажа и за делукс?",
  },
  { ot: "gost", tekst: "А делукс колко е?" },
  { ot: "ai", tekst: "Двойна делукс е 717 евро за трите дни. На какво име да запиша запитването?" },
  { ot: "gost", tekst: "Мария Петрова." },
  { ot: "ai", tekst: "Благодаря, Мария. Да Ви потърсим ли на номера, от който звъните?" },
  { ot: "gost", tekst: "Да, на този." },
  {
    ot: "ai",
    tekst:
      "Записах: Мария Петрова, двойна делукс, Нова година, три дни, двама души. Колега от рецепцията ще Ви потвърди свободните стаи утре сутрин. Приятна вечер!",
  },
];

export const PRIMER_KARTA: [string, string][] = [
  ["Име", "Мария Петрова"],
  ["Какво", "Нова година, 3 дни"],
  ["Стая", "двойна делукс"],
  ["Гости", "2 души"],
  ["Телефон", "номерът, от който е звъняла"],
  ["Следва", "обаждане от рецепцията утре сутрин"],
];

/* ── Какво поема асистентът ── */
export const POEMA: { ikona: string; zaglavie: string; tekst: string }[] = [
  { ikona: "🛏", zaglavie: "Стаи и свободни дати", tekst: "Казва какви стаи имате и записва датите и броя гости." },
  { ikona: "🎆", zaglavie: "Нова година и празници", tekst: "Знае пакетите и какво има вътре във всеки." },
  { ikona: "🎤", zaglavie: "Зали и събития", tekst: "Конференция, фирмено парти, банкет. Записва и праща към продажбите." },
  { ikona: "🍽", zaglavie: "Ресторант „Лаута“ и Релакс клуб", tekst: "Часовете, лятната градина, сауната и масажите." },
  { ikona: "🌍", zaglavie: "Гости на английски, немски, руски", tekst: "Минава сам на езика на госта." },
  { ikona: "⚠️", zaglavie: "Оплаквания", tekst: "Веднага до Вас, с номера на стаята и какво е станало." },
];

/* ── Какво се променя в деня на хотела ── */
export const PROMYANA: { koga: string; dnes: string; sAi: string }[] = [
  {
    koga: "Гост звъни в 23:40",
    dnes: "Рецепцията е заета с гост на гишето. Телефонът звъни, после спира.",
    sAi: "Асистентът вдига, казва колко струва пакетът и записва запитването.",
  },
  {
    koga: "Три обаждания наведнъж",
    dnes: "Вдига се едното. Другите двама госта чакат или затварят.",
    sAi: "И тримата чуват отговор веднага.",
  },
  {
    koga: "Звъни чужденец",
    dnes: "Зависи кой е на смяна и какъв език говори.",
    sAi: "Асистентът минава на неговия език.",
  },
  {
    koga: "Сутрин в 8:00",
    dnes: "Никой не знае кой е звънял през нощта.",
    sAi: "Имате отчет: кой е звънял, за какво и какво му е обещано.",
  },
];

/* ── Как се учи ── */
export const UCHI: { zaglavie: string; tekst: string }[] = [
  { zaglavie: "Знае хотела", tekst: "От сайта Ви и от Вашите документи: стаите, пакетите за празниците, паркинга и правилата на хотела." },
  { zaglavie: "Текстовете сменяте сами", tekst: "Нов пакет за 8 март го добавяте Вие и асистентът го казва още същия ден." },
  { zaglavie: "Същият номер", tekst: "Връзва се с телефона на хотела. С програмата за резервации също, ако тя позволява връзка." },
  { zaglavie: "Всяка седмица отчет", tekst: "Разговорите, въпросите без отговор и какво да се донастрои." },
];

/* ── Превключвателите: кога предава на човек ── */
export type PraviloId = "oplakvane" | "zala" | "nosht";

export const PRAVILA: { id: PraviloId; ime: string; nachalno: boolean }[] = [
  { id: "oplakvane", ime: "Оплакване → веднага на управителя", nachalno: true },
  { id: "zala", ime: "Зала и събитие → на отдел продажби", nachalno: true },
  { id: "nosht", ime: "След 23:00 → само записва, рецепцията звъни сутрин", nachalno: true },
];

export type Pravila = Record<PraviloId, boolean>;
export const NACHALNI_PRAVILA = Object.fromEntries(PRAVILA.map((p) => [p.id, p.nachalno])) as Pravila;

/* ── Нощта: 11 примерни обаждания. От тях се смята отчетът в 8:00. ── */
type Tema = "staya" | "zala" | "oplakvane" | "vapros" | "chovek";
export type Obazhdane = { chas: string; tema: Tema; nosht: boolean; ng?: boolean; ezik?: "de"; opis: string };

export const OBAZHDANIYA: Obazhdane[] = [
  { chas: "18:47", tema: "staya", nosht: false, opis: "Двойна стая за „двайсети“. Асистентът попита: „Двайсети февруари ли?“" },
  { chas: "19:20", tema: "vapros", nosht: false, opis: "Има ли паркинг. Отговор: безплатен, до запълване." },
  { chas: "19:58", tema: "staya", nosht: false, ng: true, opis: "Нова година, двама, стандартна стая." },
  { chas: "20:15", tema: "chovek", nosht: false, opis: "Въпрос за фактура. Поиска човек." },
  { chas: "21:06", tema: "zala", nosht: false, opis: "Зала за 40 души, фирмено парти през януари." },
  { chas: "21:40", tema: "vapros", nosht: false, ezik: "de", opis: "На немски: до колко работи ресторантът. Отговор: до 23:00." },
  { chas: "22:05", tema: "chovek", nosht: false, opis: "Забравен шал в ресторанта. Поиска човек." },
  { chas: "23:10", tema: "oplakvane", nosht: true, opis: "Шум от бара, стая 201." },
  { chas: "23:40", tema: "staya", nosht: true, ng: true, opis: "Мария Петрова, Нова година, двойна делукс." },
  { chas: "00:52", tema: "staya", nosht: true, ng: true, opis: "Нова година, двама, делукс или стандартна." },
  { chas: "06:55", tema: "staya", nosht: true, opis: "Стая за 2 нощи през март." },
];

/** Какво е станало с обаждането при тези правила. */
export function marshrut(o: Obazhdane, p: Pravila): { tekst: string; kamChovek: boolean } {
  if (o.tema === "oplakvane") {
    return p.oplakvane
      ? { tekst: "предадено веднага на Вас", kamChovek: true }
      : { tekst: "записано за рецепцията", kamChovek: false };
  }
  if (o.tema === "zala") {
    return p.zala
      ? { tekst: "при отдел продажби", kamChovek: true }
      : { tekst: "записано за рецепцията", kamChovek: false };
  }
  if (o.nosht && !p.nosht) return { tekst: "прехвърлено на нощната рецепция", kamChovek: true };
  if (o.tema === "chovek") return { tekst: "прехвърлено на рецепцията", kamChovek: true };
  if (o.tema === "vapros") return { tekst: "отговорено", kamChovek: false };
  return { tekst: o.nosht ? "записано, рецепцията звъни сутрин" : "запитването е записано", kamChovek: false };
}

function dumaRazgovor(n: number) {
  return n === 1 ? "1 разговор" : `${n} разговора`;
}

/** Редовете на сутрешния отчет. */
export function otchet(p: Pravila): string[] {
  const vsichki = OBAZHDANIYA.length;
  const stai = OBAZHDANIYA.filter((o) => o.tema === "staya");
  const ng = stai.filter((o) => o.ng).length;
  const nemski = OBAZHDANIYA.filter((o) => o.ezik === "de").length;
  const kamRecepcia = OBAZHDANIYA.filter(
    (o) => o.tema !== "oplakvane" && o.tema !== "zala" && marshrut(o, p).kamChovek,
  ).length;
  const noshtniStai = stai.filter((o) => o.nosht).length;

  const redove = [
    `Добро утро! Снощи и тази нощ: ${vsichki} обаждания, всички с отговор.`,
    `${stai.length} запитвания за стая (${ng} за Нова година), 1 за зала за 40 души, ${nemski} гост от Германия на немски.`,
    `${dumaRazgovor(kamRecepcia)} предадени на рецепцията.`,
    p.oplakvane
      ? "1 оплакване: шум от бара в 201, предадено на Вас в 23:11."
      : "1 оплакване: шум от бара в 201, записано за рецепцията.",
    p.zala ? "Залата за 40 души е при отдел продажби." : "Залата за 40 души чака рецепцията.",
  ];
  if (p.nosht) redove.push(`${noshtniStai} запитвания от нощта: рецепцията им звъни след 9:00.`);
  return redove;
}

/** Един ред под всеки превключвател: какво сменя в отчета. */
export function efekt(id: PraviloId, p: Pravila): string {
  const klyuch =
    id === "oplakvane" ? "оплакване" : id === "zala" ? "Залата" : p.nosht ? "от нощта" : "предадени на рецепцията";
  return otchet(p).find((r) => r.includes(klyuch)) ?? "";
}

export const HVANATA_GRESHKA =
  "Гост каза „двайсети“, без месец. Асистентът попита „Двайсети февруари ли?“ и записа правилно.";

/* ── Въпроси ── */
export const VAPROSI: { v: string; o: string }[] = [
  { v: "Ще звучи ли като робот?", o: "Чухте го сами. Гласът е български и говори на „Вие“." },
  { v: "Казва ли, че е AI?", o: "Да, в първото изречение. Така е по закон и гостите го приемат." },
  { v: "Ако не знае отговора?", o: "Не измисля. Записва въпроса и казва, че колега ще се обади." },
  { v: "Ако гостът иска човек?", o: "Прехвърля на рецепцията или записва за обратно обаждане, както решите." },
  { v: "На какви езици говори?", o: "Български, английски, немски и руски. Минава сам на езика, на който говори гостът." },
  { v: "Прави ли резервация сам?", o: "Записва запитването. Потвърждава рецепцията, докато не решите друго." },
  {
    v: "Номерът на хотела сменя ли се?",
    o: "Не. Асистентът поема обажданията на същия номер или само тези, на които никой не вдига.",
  },
];

/* ── Предложението на новата страница (цените са казани от Ивайло на срещата 16.12.2026) ── */
/** Онлайн офертата (№ 2026-077 в CRM-а, страница + PDF). Ако стане "…/TODO", бутонът не се показва. */
export const OFERTA_URL = "https://promarketing.pw/oferta/xaeg739ck7";
/** Малкият ред под общата сума. */
export const OFERTA_BELEZHKA =
  "Минутите и телефонният номер на call агента се плащат по реален разход на доставчика. AI абонаментите не са включени.";
/** Начинът на плащане (Ивайло, 16.12.2026). Показва се под общата сума, над OFERTA_BELEZHKA. */
export const OFERTA_PLASHTANE = "Плащане: 50 % предварително при старта и 50 % в началото на втория месец.";
