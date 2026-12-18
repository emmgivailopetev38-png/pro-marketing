/* Демото за Ина (счетоводна кантора). Всички фирми, документи, суми и писма са ПРИМЕРНИ.
   Един масив за всичко: броячите, лентата, програмата, отчетът и писмата се смятат оттук.
   Сумите са в евроцентове, форматът е български: „1 284,16 €“. */

export type FirmaId =
  | "pekarna"
  | "servis"
  | "stroy"
  | "keramika"
  | "dentalen"
  | "kodlab"
  | "kafe"
  | "trans"
  | "agro"
  | "salon"
  | "gradina"
  | "fitnes"
  | "optika"
  | "mebeli"
  | "lipite";

export type Firma = { id: FirmaId; ime: string; kratko: string; bransh: string };

export const FIRMI: Firma[] = [
  { id: "pekarna", ime: "Пекарна „Златен клас“ ЕООД", kratko: "Пекарна „Златен клас“", bransh: "пекарна" },
  { id: "servis", ime: "„Мотор Плюс“ ООД", kratko: "Автосервиз „Мотор Плюс“", bransh: "автосервиз" },
  { id: "stroy", ime: "„Строй Инвест 2010“ ЕООД", kratko: "„Строй Инвест 2010“", bransh: "строителство" },
  { id: "keramika", ime: "„Керамика Дунав“ ЕООД", kratko: "„Керамика Дунав“", bransh: "магазин за плочки" },
  { id: "dentalen", ime: "Дентален кабинет „Усмивка“ ЕООД", kratko: "Дентален кабинет „Усмивка“", bransh: "зъболекарски кабинет" },
  { id: "kodlab", ime: "„Кодлаб Софтуер“ ООД", kratko: "„Кодлаб Софтуер“", bransh: "IT фирма" },
  { id: "kafe", ime: "Кафе „Ъгъла“ ЕООД", kratko: "Кафе „Ъгъла“", bransh: "кафене" },
  { id: "trans", ime: "„Транс Логистик БГ“ ЕООД", kratko: "„Транс Логистик БГ“", bransh: "транспорт" },
  { id: "agro", ime: "„Агро Нива“ ООД", kratko: "„Агро Нива“", bransh: "земеделие" },
  { id: "salon", ime: "Фризьорски салон „Бела“ ЕООД", kratko: "Салон „Бела“", bransh: "фризьорски салон" },
  { id: "gradina", ime: "„Зелена градина“ ЕООД", kratko: "„Зелена градина“", bransh: "цветарски магазин" },
  { id: "fitnes", ime: "„Фитнес Атлас“ ЕООД", kratko: "„Фитнес Атлас“", bransh: "фитнес" },
  { id: "optika", ime: "„Оптика Визия“ ЕООД", kratko: "„Оптика Визия“", bransh: "оптика" },
  { id: "mebeli", ime: "„Мебели Бор“ ЕООД", kratko: "„Мебели Бор“", bransh: "мебели" },
  { id: "lipite", ime: "Къща за гости „Липите“ ЕООД", kratko: "Къща „Липите“", bransh: "къща за гости" },
];

export function firma(id: FirmaId): Firma {
  return FIRMI.find((f) => f.id === id) ?? FIRMI[0];
}

/* ---------- Форматиране ---------- */

const NB = " ";

export function evro(centove: number): string {
  const znak = centove < 0 ? "−" : "";
  const abs = Math.abs(Math.round(centove));
  const cyalo = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, NB);
  const ost = (abs % 100).toString().padStart(2, "0");
  return `${znak}${cyalo},${ost}${NB}€`;
}

/* ---------- Документите ---------- */

export type Iztochnik = "viber" | "imeil" | "snimka" | "banka";

export const IZTOCHNIK: Record<Iztochnik, { ikona: string; ime: string }> = {
  viber: { ikona: "💬", ime: "Viber" },
  imeil: { ikona: "✉️", ime: "имейл" },
  snimka: { ikona: "📸", ime: "снимка" },
  banka: { ikona: "🏦", ime: "банка" },
};

export type Problem = "eik" | "naem";

export type Dokument = {
  id: string;
  iztochnik: Iztochnik;
  firma: FirmaId;
  vid: string;
  dostavchik: string;
  nomer: string;
  data: string;
  osnova: number;
  dds: number;
  chas: string;
  problem?: Problem;
  /** Само за банковото извлечение. */
  dvizhenia?: { vsichki: number; vazani: number };
  /** Само за снимките, които Ина снима сама. */
  snimka?: boolean;
};

/** Документите, дошли от снощи. Пускат се в лентата един по един. */
export const DOKUMENTI: Dokument[] = [
  { id: "d1", iztochnik: "viber", firma: "pekarna", vid: "Фактура · брашно", dostavchik: "Мелница „Добруджа“ ООД", nomer: "0000018342", data: "03.12.2026", osnova: 107013, dds: 21403, chas: "07:41" },
  { id: "d2", iztochnik: "imeil", firma: "servis", vid: "Фактура · авточасти", dostavchik: "„Авточасти Експрес“ ЕООД", nomer: "0000004415", data: "04.12.2026", osnova: 48650, dds: 9730, chas: "07:41" },
  { id: "d3", iztochnik: "snimka", firma: "trans", vid: "Касова бележка · гориво", dostavchik: "Бензиностанция „Път 5“", nomer: "0028817", data: "08.12.2026", osnova: 3117, dds: 623, chas: "07:42" },
  { id: "d4", iztochnik: "banka", firma: "kodlab", vid: "Извлечение · ноември", dostavchik: "Банката на „Кодлаб“", nomer: "11/2026", data: "30.11.2026", osnova: 0, dds: 0, chas: "07:42", dvizhenia: { vsichki: 14, vazani: 12 } },
  { id: "d5", iztochnik: "imeil", firma: "stroy", vid: "Фактура · бетон", dostavchik: "„Бетон Център“ ЕООД", nomer: "0000007760", data: "07.12.2026", osnova: 341280, dds: 68256, chas: "07:43" },
  { id: "d6", iztochnik: "viber", firma: "salon", vid: "Фактура · козметика", dostavchik: "„Козметик Трейд“ ООД", nomer: "0000002291", data: "05.12.2026", osnova: 21875, dds: 4375, chas: "07:43" },
  { id: "d7", iztochnik: "snimka", firma: "keramika", vid: "Фактура · куриер", dostavchik: "„Бърз куриер“ ЕООД", nomer: "0000931177", data: "08.12.2026", osnova: 1242, dds: 248, chas: "07:44", problem: "eik" },
  { id: "d8", iztochnik: "imeil", firma: "dentalen", vid: "Фактура · телефон", dostavchik: "„Телеком Плюс“ ЕАД", nomer: "4200186613", data: "01.12.2026", osnova: 4658, dds: 932, chas: "07:44" },
  { id: "d9", iztochnik: "viber", firma: "kafe", vid: "Фактура · наем", dostavchik: "„Имоти Център“ ООД", nomer: "0000000412", data: "01.12.2026", osnova: 80000, dds: 16000, chas: "07:45", problem: "naem" },
];

/** Трите примерни снимки за „📸 Снимай фактура“. */
export const SNIMKI: (Dokument & { vidSnimka: "belezhka" | "faktura" | "tok"; etiket: string })[] = [
  { id: "s1", vidSnimka: "belezhka", etiket: "Касова бележка за гориво", iztochnik: "snimka", firma: "trans", vid: "Касова бележка · гориво", dostavchik: "Бензиностанция „Път 5“", nomer: "0029104", data: "09.12.2026", osnova: 5182, dds: 1036, chas: "07:52", snimka: true },
  { id: "s2", vidSnimka: "faktura", etiket: "Фактура за плочки", iztochnik: "snimka", firma: "keramika", vid: "Фактура · стока", dostavchik: "„Плочки Импорт“ ООД", nomer: "0000005038", data: "09.12.2026", osnova: 214560, dds: 42912, chas: "07:52", snimka: true },
  { id: "s3", vidSnimka: "tok", etiket: "Фактура за ток", iztochnik: "snimka", firma: "mebeli", vid: "Фактура · ток", dostavchik: "„Ток Север“ АД", nomer: "3101772640", data: "02.12.2026", osnova: 32745, dds: 6549, chas: "07:52", snimka: true },
];

/** Къде AI предполага, че е фактурата без ЕИК, и защо. */
export const EIK_PREDPOLOZHENIE: { firma: FirmaId; zashto: string } = {
  firma: "keramika",
  zashto: "Същият куриер има 4 фактури към „Керамика Дунав“ за ноември.",
};

export const NAEM_MINAL = 78000;

export const PROBLEM_TEKST: Record<Problem, string> = {
  eik: "Няма ЕИК на получателя. Не я въвеждам, питам теб.",
  naem: `Наемът е ${evro(96000)}, а за ноември беше ${evro(NAEM_MINAL)}. Провери договора.`,
};

export type Reshenie = null | "da" | "ne";
export type Status = "vavedeno" | "chaka" | "pita" | "proveri" | "otlozheno";

export const STATUS_TEKST: Record<Status, string> = {
  vavedeno: "Въведено ✓",
  chaka: "Чака твоето ✓",
  pita: "Пита те",
  proveri: "Провери",
  otlozheno: "Оставено",
};

/** Крайният статус на документ. Един източник за лентата, програмата и отчета. */
export function status(d: Dokument, samSi: boolean, reshenie: Reshenie): Status {
  if (d.problem === "naem") return "proveri";
  if (d.problem === "eik") {
    if (reshenie === null) return "pita";
    if (reshenie === "ne") return "otlozheno";
  }
  return samSi ? "vavedeno" : "chaka";
}

export function firmaNaDok(d: Dokument, reshenie: Reshenie): FirmaId {
  return d.problem === "eik" && reshenie === "da" ? EIK_PREDPOLOZHENIE.firma : d.firma;
}

export type Broyki = { vavedeni: number; chakat: number; zaTeb: number; vsichki: number };

export function prebroi(docs: Dokument[], samSi: boolean, reshenie: Reshenie): Broyki {
  const b: Broyki = { vavedeni: 0, chakat: 0, zaTeb: 0, vsichki: docs.length };
  for (const d of docs) {
    const s = status(d, samSi, reshenie);
    if (s === "vavedeno") b.vavedeni += 1;
    else if (s === "chaka") b.chakat += 1;
    else if (s === "pita" || s === "proveri") b.zaTeb += 1;
  }
  return b;
}

/** Всички документи за деня: от снощи плюс снимките, които Ина е снимала в демото. */
export function vsichkiDok(snimani: string[]): Dokument[] {
  return [...DOKUMENTI, ...SNIMKI.filter((s) => snimani.includes(s.id))];
}

export function poIztochnik(docs: Dokument[]): Record<Iztochnik, number> {
  const r: Record<Iztochnik, number> = { viber: 0, imeil: 0, snimka: 0, banka: 0 };
  for (const d of docs) r[d.iztochnik] += 1;
  return r;
}

/** Фирмите, които още не са пратили документи за ноември. */
export const BEZ_DOKUMENTI: FirmaId[] = ["salon", "optika", "lipite"];
export const BEZ_DOKUMENTI_KAKVO: Record<string, string> = {
  salon: "липсва банковото извлечение",
  optika: "липсват фактурите за продажби",
  lipite: "няма нищо за ноември",
};

/* ---------- НАП: задълженията след ДДС (примерни) ---------- */

export type Zadalzhenie = {
  firma: FirmaId;
  dds: "plashtane" | "vazstanovyavane" | "nula";
  suma: number;
  srok?: string;
  /** Още нещо, което AI е видял в НАП за фирмата. */
  oshte?: { tekst: string; suma: number; srok: string };
};

export const ZADALZHENIA: Zadalzhenie[] = [
  { firma: "pekarna", dds: "plashtane", suma: 114620, srok: "14.12" },
  { firma: "servis", dds: "plashtane", suma: 41285, srok: "14.12" },
  { firma: "stroy", dds: "vazstanovyavane", suma: 231840 },
  { firma: "keramika", dds: "plashtane", suma: 302766, srok: "14.12" },
  { firma: "kodlab", dds: "nula", suma: 0 },
  { firma: "trans", dds: "plashtane", suma: 28410, srok: "14.12", oshte: { tekst: "Осигуровки за ноември", suma: 191237, srok: "25.12" } },
  { firma: "kafe", dds: "plashtane", suma: 63749, srok: "14.12", oshte: { tekst: "Неплатен остатък от октомври", suma: 1820, srok: "14.12" } },
  { firma: "agro", dds: "vazstanovyavane", suma: 94106 },
];

export const DDS_TEKST: Record<Zadalzhenie["dds"], string> = {
  plashtane: "ДДС за плащане",
  vazstanovyavane: "ДДС за възстановяване",
  nula: "ДДС: нула",
};

export function obobshtiNap() {
  return {
    plashtane: ZADALZHENIA.filter((z) => z.dds === "plashtane").length,
    vazst: ZADALZHENIA.filter((z) => z.dds === "vazstanovyavane").length,
    nula: ZADALZHENIA.filter((z) => z.dds === "nula").length,
    oshte: ZADALZHENIA.filter((z) => z.oshte).length,
  };
}

/** Персоналното писмо до фирмата, написано от задълженията ѝ. */
export function pismoNap(z: Zadalzhenie): string {
  const f = firma(z.firma);
  const red =
    z.dds === "plashtane"
      ? `ДДС за плащане е ${evro(z.suma)}. Моля, платете го до ${z.srok}.`
      : z.dds === "vazstanovyavane"
        ? `Имате ДДС за възстановяване: ${evro(z.suma)}. Не трябва да плащате нищо.`
        : "ДДС за месеца е нула. Не трябва да плащате нищо.";
  const oshte = z.oshte
    ? `\n\nОще едно: ${z.oshte.tekst.toLowerCase()}, ${evro(z.oshte.suma)}, до ${z.oshte.srok}.`
    : "";
  return `Здравейте,\n\nПодадох ДДС декларацията на ${f.ime} за ноември. ${red}${oshte}\n\nАко имате въпрос, пишете ми.\n\nПоздрави,\nИна`;
}

export const PISMO_EDINNA_TOCHKA =
  "Здравейте,\n\nИма ново изискване: опълномощаване за единната точка. Подготвих документа за вашата фирма и ви го пращам с това писмо.\n\nПрегледайте го и ми кажете кога ви е удобно да го подпишем.\n\nПоздрави,\nИна";

/* ---------- Пощата по фирми (примерни писма) ---------- */

export type Imeil = {
  id: string;
  firma: FirmaId | "drugi";
  tema: string;
  chas: string;
  iska: string;
  /** Чернова на отговор в нейния стил. Без чернова: AI е свършил работата сам. */
  chernova?: string;
  svarshil?: string;
};

export const IMEILI: Imeil[] = [
  { id: "m1", firma: "stroy", tema: "Фактури за ноември и 2 договора", chas: "08:02", iska: "Праща 6 фактури. Пита дали двата договора с подизпълнители влизат в ноември.", chernova: "Здравейте,\n\nПолучих фактурите, вече са в документите за ноември. За договорите ми пратете и протоколите към тях. Тогава ще ви кажа в кой месец влизат.\n\nПоздрави,\nИна" },
  { id: "m2", firma: "pekarna", tema: "Нов работник от 5 януари", chas: "08:11", iska: "Иска трудов договор за нов работник от 5 януари.", chernova: "Здравейте,\n\nПратете ми копие от личната карта на човека и длъжността. До петък подготвям договора.\n\nПоздрави,\nИна" },
  { id: "m3", firma: "servis", tema: "Извлечение за ноември", chas: "08:15", iska: "Праща банковото извлечение. Нищо не пита.", svarshil: "Извлечението е в документите за ноември ✓" },
  { id: "m4", firma: "kodlab", tema: "Фактура към клиент в Германия", chas: "08:23", iska: "Пита как да издаде фактура към фирма в Германия.", chernova: "Здравейте,\n\nПратете ми данните на фирмата в Германия и какво им продавате. Ще ви кажа точно какво да пише на фактурата.\n\nПоздрави,\nИна" },
  { id: "m5", firma: "kafe", tema: "Сменяме касовия апарат", chas: "08:40", iska: "Сменят касовия апарат и питат какво трябва да направят.", chernova: "Здравейте,\n\nДнес ще проверя какво се подава при смяната и ще ви пратя списък стъпка по стъпка.\n\nПоздрави,\nИна" },
  { id: "m6", firma: "trans", tema: "Пътни листове ноември", chas: "08:47", iska: "Праща пътните листове за ноември.", svarshil: "Пътните листове са при документите за ноември ✓" },
  { id: "m7", firma: "dentalen", tema: "Въпрос за отпуската", chas: "09:02", iska: "Пита колко дни отпуск остават на асистентката.", chernova: "Здравейте,\n\nЗа 2026 г. ѝ остават 6 дни. Ако иска да ги ползва до края на годината, пратете ми молбата.\n\nПоздрави,\nИна" },
  { id: "m8", firma: "pekarna", tema: "Фактура от мелницата", chas: "09:05", iska: "Препраща фактурата за брашното.", svarshil: "Вече е въведена от Viber. Двойна, не я въвеждам пак ✓" },
  { id: "m9", firma: "drugi", tema: "Отстъпка за абонамент", chas: "09:10", iska: "Реклама. Не е от клиент.", svarshil: "Преместена в „Други“ ✓" },
];

export function papki(): { id: FirmaId | "drugi"; ime: string; broi: number }[] {
  const red: (FirmaId | "drugi")[] = [];
  for (const m of IMEILI) if (!red.includes(m.firma)) red.push(m.firma);
  return red.map((id) => ({
    id,
    ime: id === "drugi" ? "Други" : firma(id).kratko,
    broi: IMEILI.filter((m) => m.firma === id).length,
  }));
}

/* ---------- Фактурите на кантората на 1-во число (примерни) ---------- */

export type FakturaKantora = { firma: FirmaId; suma: number; dobaveno?: string };

export const FAKTURI_KANTORA: FakturaKantora[] = FIRMI.map((f, i) => {
  const sumi = [18000, 15000, 38000, 22000, 16000, 26000, 15000, 30000, 24000, 12000, 12000, 15000, 12000, 18000, 14000];
  return { firma: f.id, suma: sumi[i] ?? 15000 };
}).map((f) =>
  f.firma === "kafe"
    ? { ...f, suma: f.suma + 4000, dobaveno: "2 нови трудови договора през ноември. Добавих ред „Допълнителни услуги“. Провери." }
    : f,
);

export function sborFakturi(): number {
  return FAKTURI_KANTORA.reduce((s, f) => s + f.suma, 0);
}
