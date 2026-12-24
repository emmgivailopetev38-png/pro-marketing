/**
 * Нашата страна в договорите (24.12.2026). Данните от фактурите са в lib/firma/danni.ts.
 * IBAN нарочно няма: в текста пише „по сметката, посочена във фактурата или проформата“.
 */
import { FIRMA_DANNI } from "@/lib/firma/danni";

const rezerva = "emmgivailopetev38@gmail.com";
/** „Име <a@b.bg>“ или „a@b.bg“ → само адресът. */
const chistImeil = (s: string | undefined) => (s?.match(/[^\s<>,;]+@[^\s<>,;]+/)?.[0] ?? rezerva).toLowerCase();

export const FIRMA = {
  ime: FIRMA_DANNI.ime,
  eik: FIRMA_DANNI.eik,
  dds: FIRMA_DANNI.dds,
  adres: FIRMA_DANNI.adres,
  grad: "гр. Русе",
  upravitel: "Ивайло Петров Петев",
  telefon: "0877 399 963",
  imeil: chistImeil(process.env.EMAIL_REPLY_TO),
} as const;
