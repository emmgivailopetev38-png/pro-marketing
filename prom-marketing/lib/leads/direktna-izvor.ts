import { KONSULTACIA_URL } from "@/lib/uebinar/domen";
import { PAGE, type Stranica } from "./direktna-funia";

/** Само нашите два домейна — иначе адресът идва от подразбирането (preview, без referer). */
const NASH_ADRES = /^https:\/\/(www\.)?(promarketing\.pw|ivailopetev\.com)\//;

/**
 * Откъде е дошъл лийдът от /api/lead (07.12.2026: /konsultacia се премести на
 * ivailopetev.com):
 *   url    — event_source_url за Meta (Conversions API): referer-ът, ако е наш;
 *            иначе /konsultacia → https://ivailopetev.com/konsultacia, /programa → основният сайт;
 *   etiket — истинският хост и пътят за известията и картона („ivailopetev.com/konsultacia“);
 *            без наш referer — както досега, „promarketing.pw/…“.
 */
export function izvorNaLead(stranica: Stranica, referer: string | null | undefined, site = "https://promarketing.pw"): { url: string; etiket: string } {
  const r = (referer ?? "").trim();
  if (NASH_ADRES.test(r)) {
    try {
      const u = new URL(r);
      return { url: r, etiket: `${u.hostname.replace(/^www\./, "")}${u.pathname.replace(/\/+$/, "") || "/"}` };
    } catch {
      /* счупен referer — подразбирането */
    }
  }
  const url = stranica === "konsultacia" ? KONSULTACIA_URL : `${site.replace(/\/$/, "")}${PAGE[stranica]}`;
  return { url, etiket: `promarketing.pw${PAGE[stranica]}` };
}
