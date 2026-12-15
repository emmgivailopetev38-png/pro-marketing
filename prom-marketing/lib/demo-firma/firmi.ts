import type { Bransh, Firma } from "./tipove";

/* Фирмите с личен линк /demo/firma/<slug>.
   Засега е файл. По-късно редовете ще идват от таблица demo_firmi (машината
   demo-plovdiv-firmi ги добавя при подготовката).
   Първите три са ПРИМЕРНИ, с очевидно измислени имена. Истинските фирми влизат на партиди,
   само след проверка на сайта им (име, бранш, град), и страницата им е noindex.

   Важно: името на фирмата се показва САМО от този списък. Нищо от адреса
   (slug, параметри) не се показва като текст, за да не може някой да
   напише свое съдържание в страницата. */

export const FIRMI: readonly Firma[] = [
  {
    slug: "test-schetovodstvo",
    ime: "Примерна счетоводна кантора",
    bransh: "schetovodstvo",
    grad: "Пловдив",
    nablyudenie: "Пример: на сайта приемат документи по имейл.",
    contactId: null,
  },
  {
    slug: "test-magazin",
    ime: "Примерен онлайн магазин",
    bransh: "magazin",
    grad: "Русе",
    nablyudenie: "Пример: на сайта няма чат, само контактна форма.",
    contactId: null,
  },
  {
    slug: "test-advokat",
    ime: "Примерна адвокатска кантора",
    bransh: "advokat",
    grad: "София",
    nablyudenie: "Пример: работно време на сайта до 18:00.",
    contactId: null,
  },
  // Кампания „3 ниши“, първата партида (проверени на сайтовете им 15.12.2026).
  {
    slug: "schetovodstvo-vasilevi-vt",
    ime: "Счетоводна кантора Василеви",
    bransh: "schetovodstvo",
    grad: "Велико Търново",
    nablyudenie: "освен счетоводството предлагате ТРЗ и личен състав",
    contactId: null,
  },
  {
    slug: "schetovodstvo-etalon-burgas",
    ime: "Еталон Акаунтинг ЕООД",
    bransh: "schetovodstvo",
    grad: "Бургас",
    nablyudenie: "освен счетоводството и заплатите помагате и с регистрация на фирми",
    contactId: null,
  },
  {
    slug: "schetovodstvo-korekt-varna",
    ime: "Счетоводна къща Корект ООД",
    bransh: "schetovodstvo",
    grad: "Варна",
    nablyudenie: "предлагате комплексно абонаментно счетоводство",
    contactId: null,
  },
  {
    slug: "schetovodstvo-accountax-ruse",
    ime: "Счетоводна кантора AccounTax",
    bransh: "schetovodstvo",
    grad: "Русе",
    nablyudenie: "освен счетоводството поемате и персонала и заплатите",
    contactId: null,
  },
  {
    slug: "schetovodstvo-kovachev-varna",
    ime: "Счетоводна къща Ковачев",
    bransh: "schetovodstvo",
    grad: "Варна",
    nablyudenie: "предлагате и регистрация на ЕООД",
    contactId: null,
  },
  {
    slug: "magazin-1001stoki-gabrovo",
    ime: "1001stoki.bg",
    bransh: "magazin",
    grad: "Габрово",
    nablyudenie: "доставката е безплатна при поръчка над 40 €",
    contactId: null,
  },
  {
    slug: "magazin-andi-pandi",
    ime: "Andi Pandi",
    bransh: "magazin",
    grad: "Кюстендил",
    nablyudenie: "шиете футболни екипи по поръчка и еднакви дрехи за цялото семейство",
    contactId: null,
  },
  {
    slug: "advokat-davidkova-kitanova-varna",
    ime: "Адвокатска кантора „Давидкова и Китанова“",
    bransh: "advokat",
    grad: "Варна",
    nablyudenie: "кантората работи от понеделник до петък до 18:00",
    contactId: null,
  },
  {
    slug: "advokat-toncheva-burgas",
    ime: "Адвокатска кантора „Евелина Тончева и Партньори“",
    bransh: "advokat",
    grad: "Бургас",
    nablyudenie: "консултациите, на място и онлайн, са само след предварително записан час",
    contactId: null,
  },
  {
    slug: "advokat-ivanov-plovdiv",
    ime: "Адвокатска кантора „Иван Иванов“",
    bransh: "advokat",
    grad: "Пловдив",
    nablyudenie: "работното време на кантората е от 9:00 до 18:00, а събота и неделя са почивни",
    contactId: null,
  },
  {
    slug: "advokat-stoykov-stara-zagora",
    ime: "Адвокатска кантора „Стоян Стойков“",
    bransh: "advokat",
    grad: "Стара Загора",
    nablyudenie: "кантората работи по изпълнително производство, недвижими имоти, трудово и семейно право",
    contactId: null,
  },
];

const DOPUSTIM_SLUG = /^[a-z0-9-]{1,80}$/;

/** Фирмата за този slug или null. Непознат или странен slug → null (общият вид). */
export function namiFirma(slug: string | null | undefined): Firma | null {
  if (!slug) return null;
  let s: string;
  try {
    s = decodeURIComponent(slug).trim().toLowerCase();
  } catch {
    return null;
  }
  if (!DOPUSTIM_SLUG.test(s)) return null;
  return FIRMI.find((f) => f.slug === s) ?? null;
}

export type Izgled = {
  /** null = общият вид с превключвателя на трите лица. */
  firma: Firma | null;
  nachalnoLice: Bransh;
};

/** Какво вижда човекът за този адрес. */
export function izgledZa(slug: string | null | undefined): Izgled {
  const firma = namiFirma(slug);
  return { firma, nachalnoLice: firma?.bransh ?? "schetovodstvo" };
}

/** Единственият призив. Slug-ът в линка е от списъка, никога от адреса. */
export function linkZapisvane(firma: Firma | null): string {
  const osnova = "/booking?utm_source=demo-firma";
  return firma ? `${osnova}&k=${encodeURIComponent(firma.slug)}` : osnova;
}
