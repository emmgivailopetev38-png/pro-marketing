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
