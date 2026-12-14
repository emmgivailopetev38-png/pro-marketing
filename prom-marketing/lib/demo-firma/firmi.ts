import type { Bransh, Firma } from "./tipove";

/* Фирмите с личен линк /demo/firma/<slug>.
   Засега е файл. По-късно редовете ще идват от таблица demo_firmi (машината
   demo-plovdiv-firmi ги добавя при подготовката).
   Тук стоят само ПРИМЕРНИ фирми с очевидно измислени имена. Истински фирми не се пишат на ръка.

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
