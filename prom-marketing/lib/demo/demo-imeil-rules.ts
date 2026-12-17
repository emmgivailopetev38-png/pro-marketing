import { escapeHtml } from "@/lib/text/escape";

/**
 * „📧 Прати по имейл“ за готовото демо (17.12.2026, Ивайло: „търговецът да си коригира
 * съобщението и директно от системата да пусне имейла“). Чисти правила — ползват ги и
 * картонът на екипа, и порталът на партньора.
 */

export const TEMA_MAX = 120;
export const TEKST_MAX = 2000;
/** Не повече от едно писмо за същото демо на същия адрес за толкова минути. */
export const PAUZA_MIN = 10;

const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i;
const SLUZHEBEN = "bez-imeil@promarketing.pw";

export function imeilOk(e: unknown): e is string {
  if (typeof e !== "string") return false;
  const v = e.trim().toLowerCase();
  return v.length <= 200 && EMAIL_RE.test(v) && v !== SLUZHEBEN;
}

/** Личният линк (с ?k=) не може да изчезне от писмото: ако го няма — отделен ред отдолу. */
export function tekstSLink(tekst: string | null | undefined, url: string): string {
  const t = (tekst ?? "").replace(/\r\n/g, "\n").trim();
  if (!t) return url;
  return t.includes(url) ? t : `${t}\n\n${url}`;
}

export function temaPoPodrazbirane(ime: string): string {
  return `Демото за ${ime}`.slice(0, TEMA_MAX);
}

/** Кога е пратено последно на този адрес в последните 10 мин (null — може да се прати). */
export function posledenDoskoro(prateni: ReadonlyArray<{ at: string; to: string | null }>, to: string, now: Date = new Date()): string | null {
  const adres = to.trim().toLowerCase();
  const granica = now.getTime() - PAUZA_MIN * 60_000;
  const hit = prateni
    .filter((p) => (p.to ?? "").trim().toLowerCase() === adres && new Date(p.at).getTime() > granica)
    .sort((a, b) => b.at.localeCompare(a.at))[0];
  return hit?.at ?? null;
}

export function validirajPismo(p: { to: unknown; tema: unknown; tekst: unknown }): { ok: true; to: string; tema: string; tekst: string } | { ok: false; greshka: string } {
  if (!imeilOk(p.to)) return { ok: false, greshka: "Имейлът на клиента не е валиден." };
  const tema = typeof p.tema === "string" ? p.tema.trim() : "";
  const tekst = typeof p.tekst === "string" ? p.tekst.replace(/\r\n/g, "\n").trim() : "";
  if (!tema) return { ok: false, greshka: "Напиши тема." };
  if (tema.length > TEMA_MAX) return { ok: false, greshka: `Темата е до ${TEMA_MAX} знака.` };
  if (tekst.length > TEKST_MAX) return { ok: false, greshka: `Текстът е до ${TEKST_MAX} знака.` };
  return { ok: true, to: (p.to as string).trim().toLowerCase(), tema, tekst };
}

/** Голите линкове в текста стават кликаеми — към самия адрес, без пренасочване. */
function linkove(escaped: string): string {
  return escaped.replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" style="color:#0891b2;">${u}</a>`);
}

/** HTML + текстова версия: текстът с нови редове, бутон „▶ Отвори демото“, подпис. */
export function demoPismo(a: { tekst: string; url: string }): { html: string; text: string } {
  const body = linkove(escapeHtml(a.tekst)).replace(/\n/g, "<br>\n");
  const href = escapeHtml(a.url);
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#0d1221;">
<p style="margin:0 0 16px;">${body}</p>
<p style="margin:20px 0;"><a href="${href}" style="display:inline-block;background:#0891b2;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold;">▶ Отвори демото</a></p>
<p style="color:#777;font-size:13px;margin-top:24px;">🌐 promarketing.pw</p>
</div>`;
  const text = `${a.tekst}\n\n▶ Отвори демото: ${a.url}\n\n🌐 promarketing.pw`;
  return { html, text };
}

/** „Георги · ProMarketing <адресът от EMAIL_FROM>“ — същият домейн като офертите. */
export function podatel(from: string, ime: string): string {
  const m = from.match(/<([^>]+)>/);
  const adres = (m ? m[1] : from).trim();
  const chisto = ime.replace(/["<>\r\n]/g, "").trim() || "ProMarketing";
  return `${chisto} · ProMarketing <${adres}>`;
}
