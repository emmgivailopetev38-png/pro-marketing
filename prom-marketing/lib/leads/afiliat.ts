import { eRuchenLiid } from "./ruchen";

/**
 * Лийд, записан от афилиейт в профила му (/afiliat, 22.12.2026). Чист файл без импорти
 * от сървъра: ползват го и правилата на екипа, и писмата, и Ели.
 *
 * `afiliat` е в белия списък на екипа (IZTOCHNICI_ZA_EKIPA). `afiliat_test` е от пробен
 * профил и остава извън него: екипът не го вижда.
 */
export const AFILIAT_IZVOR = "afiliat";
export const AFILIAT_TEST_IZVOR = "afiliat_test";
/** Типът активност „Препоръчан от …“ / „Дошъл през линка на …“. */
export const AFILIAT_AKTIVNOST = "afiliat";
export const AFILIAT_ETIKET = "🤝 Афилиейт";
/** metadata.kind на „📝 Бележка за бизнеса“ от афилиейта: по него картата на екипа я показва като бележка. */
export const AFILIAT_BELEZHKA_KIND = "belezhka";

/** Линкът към снимките на бележка от афилиейт (metadata.url), само ако е наш адрес. */
export function afiliatSnimkiLink(metadata: Record<string, unknown> | null | undefined): string | null {
  const url = metadata?.kind === AFILIAT_BELEZHKA_KIND ? metadata.url : null;
  return typeof url === "string" && /^https:\/\/promarketing\.pw\/afiliat\/snimki\/[0-9a-f-]{36}$/i.test(url) ? url : null;
}

export function eAfiliatLiid(source: string | null | undefined): boolean {
  const s = (source ?? "").trim();
  return s === AFILIAT_IZVOR || s === AFILIAT_TEST_IZVOR;
}

/**
 * Човекът не е попълвал наша форма: някой го е вписал (екипът на ръка или афилиейт).
 * Затова не получава поредиците с писма, Ели не му звъни сама и не се праща към Meta (CAPI).
 */
export function bezAvtomatiki(source: string | null | undefined): boolean {
  return eRuchenLiid(source) || eAfiliatLiid(source);
}

/** „🤝 Афилиейт · Янчо Петров, Пловдив“ */
export function afiliatIzvorLabel(a: { ime?: string | null; grad?: string | null } | null | undefined): string {
  const koi = [a?.ime?.trim(), a?.grad?.trim()].filter(Boolean).join(", ");
  return koi ? `${AFILIAT_ETIKET} · ${koi}` : AFILIAT_ETIKET;
}
