import { spisakHref, type SpisakFiltri, type SpisakMetrika } from "@/lib/team/spisak-metriki";

/** Периодът и човекът на таблото — от тях тръгва всеки линк „→ виж кои са“ (/ekip/spisak). */
export interface SpQ {
  p?: string;
  ot?: string;
  do?: string;
  kto?: string | null;
}

/**
 * Адресът на списъка зад число в таблото: същият период, същият човек (?kto=) + филтрите на реда.
 * `bezKto` — за редовете, които по правило са за целия екип (EOD сетъри/клоузъри по човек).
 */
export function sl(q: SpQ | undefined, m: SpisakMetrika, extra: Partial<Omit<SpisakFiltri, "m">> = {}, bezKto = false): string | null {
  if (!q) return null;
  return spisakHref(q, { m, kto: bezKto ? null : q.kto ?? null, ...extra });
}
