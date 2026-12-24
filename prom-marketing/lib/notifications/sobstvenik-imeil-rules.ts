import { escapeHtml } from "@/lib/text/escape";

/**
 * Писмото до собственика за събитие от търговците (24.12.2026, искането на Ивайло:
 * „когато някой от екипа вкара ново демо или нов клиент от афилиейт програмата, да
 * получавам имейл“). Тук е само сглобката: тема, HTML и чист текст. Всичко отвън
 * (имена, задание, бележки) се екранира; темата е на един ред.
 */

export interface PismoRed {
  etiket: string;
  stoinost: string | null | undefined;
}

export interface PismoButon {
  text: string;
  url: string;
}

export interface PismoDoSobstvenika {
  tema: string;
  zaglavie: string;
  redove: PismoRed[];
  /** надписът над дългия текст („Заданието“, „Какво са си говорили“) */
  tekstEtiket?: string;
  tekst?: string | null;
  zabelezhka?: string | null;
  butoni: PismoButon[];
}

export const TEMA_MAX = 150;
export const TEKST_MAX = 4000;

const skasi = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);

/** Нов ред в темата чупи заглавките на писмото, затова всичко бяло става един интервал. */
export function chistaTema(s: string): string {
  return skasi(s.replace(/\s+/g, " ").trim(), TEMA_MAX);
}

const pulni = (r: PismoRed[]) => r.map((x) => ({ etiket: x.etiket, stoinost: (x.stoinost ?? "").trim() })).filter((x) => x.stoinost);
/** Връзка става само цял https адрес без кавички и интервали: „javascript:“ и счупен href не минават. */
const zdravi = (b: PismoButon[]) => b.filter((x) => /^https:\/\/[^\s"'<>]+$/.test(x.url));

const TD = "padding:4px 12px 4px 0;color:#777;vertical-align:top;white-space:nowrap;";

export function sglobiPismo(p: PismoDoSobstvenika): { subject: string; html: string; text: string } {
  const redove = pulni(p.redove);
  const butoni = zdravi(p.butoni);
  const tekst = p.tekst?.trim() ? skasi(p.tekst.trim(), TEKST_MAX) : "";
  const zabelezhka = p.zabelezhka?.trim() ?? "";
  const br = (s: string) => escapeHtml(s).replace(/\r?\n/g, "<br/>");

  const html = [
    `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#0d1221;">`,
    `<p><strong>${escapeHtml(p.zaglavie)}</strong></p>`,
    redove.length
      ? `<table style="border-collapse:collapse;">${redove.map((r) => `<tr><td style="${TD}">${escapeHtml(r.etiket)}:</td><td>${br(r.stoinost)}</td></tr>`).join("")}</table>`
      : "",
    tekst
      ? `<p style="margin:16px 0 4px;color:#777;">${escapeHtml(p.tekstEtiket ?? "Бележка")}:</p><div style="border-left:3px solid #d0d5dd;padding:4px 12px;">${br(tekst)}</div>`
      : "",
    zabelezhka ? `<p style="margin-top:14px;">⚠️ ${br(zabelezhka)}</p>` : "",
    butoni.length ? `<p style="margin-top:18px;">${butoni.map((b) => `<a href="${escapeHtml(b.url)}">${escapeHtml(b.text)}</a>`).join(" · ")}</p>` : "",
    `</div>`,
  ]
    .filter(Boolean)
    .join("\n");

  const text = [
    p.zaglavie,
    ...redove.map((r) => `${r.etiket}: ${r.stoinost}`),
    tekst ? `\n${p.tekstEtiket ?? "Бележка"}:\n${tekst}` : null,
    zabelezhka ? `\n⚠️ ${zabelezhka}` : null,
    butoni.length ? `\n${butoni.map((b) => `${b.text}: ${b.url}`).join("\n")}` : null,
  ]
    .filter((x) => x != null)
    .join("\n");

  return { subject: chistaTema(p.tema), html, text };
}
