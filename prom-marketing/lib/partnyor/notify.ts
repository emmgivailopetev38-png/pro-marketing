import "server-only";
import { sendTelegram } from "@/lib/notifications/telegram";
import { escapeHtml } from "@/lib/text/escape";
import { USLUGI, evro } from "@/lib/site/targovci";
import { PLASHTANE_VID, SITE } from "./rules";
import type { PartnerLead, PartnerRow } from "./types";
import type { PlashtaneIskane } from "./repository";

/**
 * Известията от портала на партньора — Telegram САМО до Ивайло
 * (TELEGRAM_CHAT_ID). ⛔ Нарочно НЕ минава през известията на екипа
 * (lib/team): те пращат и на хората от екипа, а партньорът е само при Ивайло.
 */

const btn = (p: PartnerRow) => ({ buttons: [{ text: "🤝 Партньорът", url: `${SITE}/admin/partnyori/${p.id}` }] });

function firmaRed(l: PartnerLead): string {
  const parts = [l.person, l.phone, l.city, l.industry].filter(Boolean).map((x) => escapeHtml(String(x)));
  return `<b>${escapeHtml(l.company)}</b>${parts.length ? `\n${parts.join(" · ")}` : ""}${l.need ? `\nТрябва им: <i>${escapeHtml(l.need.slice(0, 300))}</i>` : ""}`;
}

export function tgIskane(p: PartnerRow, l: PartnerLead, kind: "demo_request" | "meeting_request", note: string) {
  const head = kind === "demo_request" ? "🎬 иска ДЕМО за фирма" : "📅 иска СРЕЩА с теб за фирма";
  return sendTelegram(`🤝 <b>${escapeHtml(p.full_name)}</b> ${head}:\n${firmaRed(l)}${note ? `\n\n💬 ${escapeHtml(note.slice(0, 600))}` : ""}`, {
    ...btn(p),
    puls: {
      tema: kind === "demo_request" ? "prodazhba" : "sreshta",
      vazhnost: "vazhno",
      zaglavie: `🤝 ${p.full_name} ${kind === "demo_request" ? "иска демо" : "иска среща с теб"} · ${l.company}`.slice(0, 200),
    },
  });
}

export function tgPlashtane(p: PartnerRow, l: PartnerLead, d: PlashtaneIskane) {
  const u = USLUGI.find((x) => x.id === d.usluga);
  // Маркетингът има и месечна такса: Ивайло трябва да я фактурира отделно.
  const taksa = u?.mesechnoKakvo ? ` · и такса ${evro(u.mesechno)}/мес` : "";
  const redove = [
    `💳 <b>${escapeHtml(p.full_name)}</b> иска ${escapeHtml(PLASHTANE_VID[d.vid])}:`,
    `Фирма: <b>${escapeHtml(d.firma)}</b>`,
    `ЕИК: ${escapeHtml(d.eik || "—")} · МОЛ: ${escapeHtml(d.mol || "—")}`,
    `Адрес: ${escapeHtml(d.adres || "—")}`,
    `Имейл: ${escapeHtml(d.email || "—")} · Тел.: ${escapeHtml(l.phone || "—")}`,
    `Услуга: ${escapeHtml(u?.ime ?? d.usluga)}`,
    `Цена: <b>${escapeHtml(evro(d.suma))}</b> без ДДС · първата проформа 50 % = ${escapeHtml(evro(Math.round(d.suma * 50) / 100))}${escapeHtml(taksa)}`,
  ];
  if (d.note) redove.push(`💬 ${escapeHtml(d.note.slice(0, 600))}`);
  return sendTelegram(redove.join("\n"), { ...btn(p), puls: { tema: "pari", vazhnost: "vazhno", zaglavie: `💳 ${p.full_name} иска ${PLASHTANE_VID[d.vid]} · ${d.firma}`.slice(0, 200) } });
}

export function tgSaobshtenie(p: PartnerRow, body: string) {
  return sendTelegram(`✉️ <b>${escapeHtml(p.full_name)}</b> ти пише:\n<i>${escapeHtml(body.slice(0, 1500))}</i>`, { ...btn(p), puls: { tema: "ekip", vazhnost: "vazhno" } });
}
