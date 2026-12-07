/**
 * Нашите Facebook страници (07.12.2026). Лийдовете им влизат в нашия CRM и всяка
 * се чете със СОБСТВЕНИЯ си page токен: с токена на друга страница Meta отказва
 * — „(#10) Deny if User has insufficient privileges on the page“ (проверено на
 * формата 3062054670810313 с токена на Pro Marketing LTD, 07.12.2026).
 *
 * Партньорските страници (на клиенти) са отделно — lib/meta/partner-pages.ts.
 * Чист файл: ползват го уебхукът и етикетът „продукт“ (lib/leads/produkt.ts).
 */

/** „Pro Marketing LTD“ — фирмите (AI автоматизации). */
export const PRO_MARKETING_PAGE_ID = "106080979260944";

/** „Ивайло Петев AI“ — програмата „Пари с AI“ (стратегическият разговор). */
export const IVAILO_PAGE_ID = "1363128626893454";

export const NASHI_STRANICI: Readonly<Record<string, string>> = {
  [PRO_MARKETING_PAGE_ID]: "Pro Marketing LTD",
  [IVAILO_PAGE_ID]: "Ивайло Петев AI",
};

export function isNashaStranica(pageId: string | null | undefined): boolean {
  const id = (pageId ?? "").trim();
  return !!id && Object.prototype.hasOwnProperty.call(NASHI_STRANICI, id);
}

/**
 * С токена на коя страница се чете лийдът: наша страница → самата тя; липсваща
 * или непозната → основната (`osnovna` = META_PAGE_ID), както беше досега.
 */
export function stranicaZaToken(pageId: string | null | undefined, osnovna: string): string {
  const id = (pageId ?? "").trim();
  return id && (id === osnovna || isNashaStranica(id)) ? id : osnovna;
}
