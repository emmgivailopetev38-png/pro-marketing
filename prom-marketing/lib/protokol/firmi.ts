import type { VazelVid } from "./sadarzhanie";

/**
 * Фирмите, за които има персонализирано демо на /demo/protokol/<slug>.
 * Нова фирма = нов ред в FIRMI: изпълнителят в протокола, бланката на PDF-а,
 * цветовете, техниците и примерните обекти идват само оттук.
 *
 * ⚠️ Обектите са ПРИМЕРНИ (ЕИК 123456789, example.com) — в демото няма данни
 * на истински клиенти. Подписи на хора не се измислят: техникът и клиентът
 * се подписват сами на екрана.
 */

export type Tehnik = { id: string; ime: string; rolya: string; telefon: string };

export type VazelDanni = { broi: number; marka: string; mesto: string };

export type Obekt = {
  id: string;
  /** Името на обекта в протокола. */
  ime: string;
  vazlozhitel: string;
  eik: string;
  adres: string;
  litseZaKontakt: string;
  telefon: string;
  email: string;
  dogovor: string;
  tsentrala: string;
  imaPozharogasitelna: boolean;
  tsentralaPozharogasitelna: string;
  vazli: Record<VazelVid, VazelDanni>;
};

export type Firma = {
  slug: string;
  /** Кратко — в шапката на приложението („ТИСОФТ НЕТ · Протоколи“). */
  kratko: string;
  /** Пълно — в протокола („от представители на фирма …“). */
  ime: string;
  /** Под името в знака и в бланката. */
  slogan: string;
  grad: string;
  adres: string;
  eik: string;
  dds: string;
  telefon: string;
  email: string;
  /** Другите услуги — за „Как ще работи при вас“. */
  drugiUslugi: string;
  /** Знакът — „tisoft“ или null (неутрален знак с място за логото). */
  logo: "tisoft" | null;
  /** osnoven — шапка и основните бутони; akcent — знакът и тънките линии (не за бутони). */
  tema: { osnoven: string; akcent: string };
  /** Персонализираните демота не влизат в индекса. */
  personalizirana: boolean;
  tehnitsi: Tehnik[];
  obekti: Obekt[];
};

type Marki = { administrativna: [string, string]; targovski: [string, string, string]; sklad: [string, string, string] };

/** Три примерни обекта; централите и марките са по техниката на фирмата. */
function primerniObekti(grad: string, m: Marki): Obekt[] {
  return [
    {
      id: "administrativna-sgrada",
      ime: "Административна сграда (пример)",
      vazlozhitel: "„Примерна Администрация“ ЕООД",
      eik: "123456789",
      adres: `гр. ${grad}, ул. „Примерна“ 1`,
      litseZaKontakt: "Мария Иванова",
      telefon: "0888 000 001",
      email: "obekt1@example.com",
      dogovor: "01/2026 (пример)",
      tsentrala: m.administrativna[0],
      imaPozharogasitelna: false,
      tsentralaPozharogasitelna: "",
      vazli: {
        PT: { broi: 4, marka: m.administrativna[1], mesto: "котелно, кухненски бокс" },
        POD: { broi: 38, marka: m.administrativna[1], mesto: "етажи 1–3, коридори и офиси" },
        SV: { broi: 6, marka: m.administrativna[1], mesto: "стълбища, фасада" },
        RB: { broi: 8, marka: m.administrativna[1], mesto: "изходи и стълбища" },
      },
    },
    {
      id: "targovski-obekt",
      ime: "Търговски обект (пример)",
      vazlozhitel: "„Примерен Търговец“ ООД",
      eik: "987654321",
      adres: `гр. ${grad}, бул. „Примерен“ 25`,
      litseZaKontakt: "Георги Петров",
      telefon: "0888 000 002",
      email: "obekt2@example.com",
      dogovor: "02/2026 (пример)",
      tsentrala: m.targovski[0],
      imaPozharogasitelna: true,
      tsentralaPozharogasitelna: m.targovski[2],
      vazli: {
        PT: { broi: 6, marka: m.targovski[1], mesto: "склад, техническо помещение" },
        POD: { broi: 24, marka: m.targovski[1], mesto: "търговска зала, офис" },
        SV: { broi: 4, marka: m.targovski[1], mesto: "зала, вход" },
        RB: { broi: 5, marka: m.targovski[1], mesto: "изходи" },
      },
    },
    {
      id: "skladova-baza",
      ime: "Складова база (пример)",
      vazlozhitel: "„Примерна Логистика“ АД",
      eik: "111222333",
      adres: `гр. ${grad}, Промишлена зона, ул. „Примерна“ 7`,
      litseZaKontakt: "Стоян Димитров",
      telefon: "0888 000 003",
      email: "obekt3@example.com",
      dogovor: "03/2026 (пример)",
      tsentrala: m.sklad[0],
      imaPozharogasitelna: true,
      tsentralaPozharogasitelna: m.sklad[2],
      vazli: {
        PT: { broi: 10, marka: m.sklad[1], mesto: "рампи, зарядно на мотокари" },
        POD: { broi: 16, marka: m.sklad[1], mesto: "офиси, сървърно" },
        SV: { broi: 8, marka: m.sklad[1], mesto: "складови хали, фасада" },
        RB: { broi: 12, marka: m.sklad[1], mesto: "изходи; ЛД в халите" },
      },
    },
  ];
}

export const FIRMI: Record<string, Firma> = {
  tisoft: {
    slug: "tisoft",
    kratko: "ТИСОФТ НЕТ",
    ime: "„ТИСОФТ НЕТ“ ООД",
    slogan: "системи за сигурност · Силистра",
    grad: "Силистра",
    adres: "гр. Силистра, ул. „Тутракан“ 1",
    eik: "118558106",
    dds: "BG118558106",
    telefon: "086 822 127",
    email: "tisoftnet@abv.bg",
    drugiUslugi: "СОТ и алармени системи, видеонаблюдение, контрол на достъпа и работното време",
    logo: "tisoft",
    tema: { osnoven: "#0B2545", akcent: "#D62828" },
    personalizirana: true,
    tehnitsi: [
      { id: "tihomir-titev", ime: "Тихомир Титев", rolya: "управител", telefon: "0888 325 382" },
      { id: "ivan-ivanov", ime: "Иван Иванов", rolya: "управител", telefon: "0894 613 739" },
    ],
    // Пожароизвестяването им е UniPOS и Teletek (по техните каталози).
    obekti: primerniObekti("Силистра", {
      administrativna: ["Teletek IRIS", "Teletek"],
      targovski: ["UniPOS FS5200", "UniPOS", "UniPOS, гасителен панел (пример)"],
      sklad: ["Teletek SIMPO", "Teletek", "Teletek, гасене в сървърното (пример)"],
    }),
  },
};

/** Общото демо на /demo/protokol — неутрално, без име на истинска фирма. */
export const OBSHTA_FIRMA: Firma = {
  slug: "obshto",
  kratko: "Вашата фирма",
  ime: "„Вашата фирма“ ООД",
  slogan: "тук стои логото ви",
  grad: "Силистра",
  adres: "",
  eik: "",
  dds: "",
  telefon: "",
  email: "",
  drugiUslugi: "СОТ, видеонаблюдение и контрол на достъпа",
  logo: null,
  tema: { osnoven: "#1F2937", akcent: "#D62828" },
  personalizirana: false,
  tehnitsi: [
    { id: "tehnik-1", ime: "Техник 1 (пример)", rolya: "техник", telefon: "" },
    { id: "tehnik-2", ime: "Техник 2 (пример)", rolya: "техник", telefon: "" },
  ],
  obekti: primerniObekti("Силистра", {
    administrativna: ["Teletek IRIS", "Teletek"],
    targovski: ["UniPOS FS5200", "UniPOS", "UniPOS, гасителен панел (пример)"],
    sklad: ["Bosch FPA-1200", "Bosch", "Bosch, гасене в сървърното (пример)"],
  }),
};

export function nameriFirma(slug: string | null | undefined): Firma | null {
  if (!slug) return null;
  if (slug === OBSHTA_FIRMA.slug) return OBSHTA_FIRMA;
  return Object.prototype.hasOwnProperty.call(FIRMI, slug) ? FIRMI[slug] : null;
}

/** „Тихомир Титев“ → „Тихомир“ (за „Добре дошли, …“). */
export function sobstvenoIme(ime: string): string {
  const parvo = ime.trim().split(/\s+/)[0] ?? "";
  return /\(пример\)/.test(ime) ? ime.replace(/\s*\(пример\)\s*/, "").trim() : parvo;
}

/** Етикетът в картона на лийда („👀 Отвори демото (…)“). */
export function protokolEtiket(slug?: string): string {
  const f = slug ? nameriFirma(slug) : null;
  return f && f.personalizirana ? `Протоколи · ${f.kratko}` : "Протоколи (пожароизвестяване)";
}
