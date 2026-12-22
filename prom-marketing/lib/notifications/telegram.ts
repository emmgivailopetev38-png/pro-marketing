import { escapeHtml } from "@/lib/text/escape";
import { otTelegram, temaOtTekst } from "@/lib/puls/rules";
import type { NovoSabitie } from "@/lib/puls/types";

// ─────────────────────────────────────────────────────────────────────────
// Telegram мост: CRM-ът се обажда САМ на собственика при важни събития.
//
// Ползва СЪЩИЯ бот като Hermes (един канал за всичко). Нужни env (Vercel):
//   TELEGRAM_BOT_TOKEN — токенът на бота (собственикът го добавя; никога в git)
//   TELEGRAM_CHAT_ID   — chat id-то на Ивайло
// Без тях Telegram е безшумен no-op — нищо не се чупи.
//
// Всяко съобщение влиза и в „Пулс“ (/puls) — и когато Telegram не е настроен.
// ─────────────────────────────────────────────────────────────────────────

export interface TelegramButton {
  text: string;
  url: string;
}

export function isTelegramConfigured(): boolean {
  return !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);
}

/** Сглобява payload-а за sendMessage (отделено за тестваемост). */
export function buildTelegramPayload(
  text: string,
  opts?: { buttons?: TelegramButton[] }
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    chat_id: process.env.TELEGRAM_CHAT_ID,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
  };
  if (opts?.buttons?.length) {
    payload.reply_markup = {
      inline_keyboard: [opts.buttons.map((b) => ({ text: b.text, url: b.url }))],
    };
  }
  return payload;
}

export interface TelegramOpts {
  buttons?: TelegramButton[];
  /**
   * Какво влиза в „Пулс“: поне темата и важността; липсващото се вади от текста.
   * false = това съобщение не е събитие и не влиза в лентата.
   */
  puls?: Partial<NovoSabitie> | false;
}

/** Огледалото: Telegram съобщението като събитие в Пулс. */
export function pulsOtTelegram(text: string, opts?: TelegramOpts): NovoSabitie | null {
  if (opts?.puls === false) return null;
  const osnova = otTelegram(text, opts?.buttons);
  const podadeno = Object.fromEntries(Object.entries(opts?.puls ?? {}).filter(([, v]) => v !== undefined));
  return { ...osnova, ...temaOtTekst(`${osnova.zaglavie}\n${osnova.tekst ?? ""}`), izvor: "telegram", ...podadeno };
}

async function vPuls(text: string, opts?: TelegramOpts): Promise<void> {
  const s = pulsOtTelegram(text, opts);
  if (!s) return;
  const { zapishiPuls } = await import("@/lib/puls/zapis");
  await zapishiPuls(s);
}

/**
 * Праща съобщение в Telegram и го записва в „Пулс“ — двете едновременно. Връща
 * дали Telegram го е приел. Никога не хвърля — нотификацията е странична
 * спрямо бизнес операцията и не бива да я проваля. Чакай я (await): Vercel
 * убива висящите обещания след отговора.
 */
export async function sendTelegram(text: string, opts?: TelegramOpts): Promise<boolean> {
  const [tg] = await Promise.allSettled([pratiTelegram(text, opts), vPuls(text, opts)]);
  return tg.status === "fulfilled" && tg.value;
}

async function pratiTelegram(text: string, opts?: TelegramOpts): Promise<boolean> {
  if (!isTelegramConfigured()) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildTelegramPayload(text, opts)),
      // Вече се чака навсякъде — бавен Telegram не бива да държи заявката.
      signal: AbortSignal.timeout(4000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw";

/** Готови нотификации за ключовите CRM събития. */
export const tgNotify = {
  offerViewed: (title: string, contactName: string | null, contactId: string | null) =>
    sendTelegram(
      `🔥 <b>${escapeHtml(contactName ?? "Клиент")}</b> гледа офертата „${escapeHtml(title)}" В МОМЕНТА`,
      {
        ...(contactId ? { buttons: [{ text: "👤 Профил", url: `${SITE}/admin/clients/${contactId}` }] } : {}),
        puls: { tema: "prodazhba", vazhnost: "vazhno", url: contactId ? `/admin/clients/${contactId}` : "/admin/offers" },
      }
    ),
  offerAccepted: (title: string, contactId: string | null) =>
    sendTelegram(
      `✅ Приета оферта „${escapeHtml(title)}" — създадени са проект и чернова фактура.`,
      {
        buttons: [
          { text: "🏗 Проекти", url: `${SITE}/admin/projects` },
          { text: "🧾 Черновата", url: `${SITE}/admin/invoices` },
        ],
        puls: { tema: "prodazhba", vazhnost: "vazhno", ...(contactId ? { url: `/admin/clients/${contactId}` } : {}) },
      }
    ),
  paymentMatched: (amount: string, invoiceNo: string) =>
    sendTelegram(`💰 Засечено плащане <b>${escapeHtml(amount)}</b> ↔ фактура ${escapeHtml(invoiceNo)} — закрита автоматично.`, {
      puls: { tema: "pari", vazhnost: "vazhno", url: "/admin/pari", dedupe_key: `faktura-platena:${invoiceNo}`.slice(0, 200) },
    }),
  reviewNeeded: (title: string) =>
    sendTelegram(`🔍 Чака те решение: ${escapeHtml(title)}`, {
      buttons: [{ text: "Ръчна проверка", url: `${SITE}/admin/manual-review` }],
      puls: { tema: "sistema", vazhnost: "vazhno" },
    }),
  /** Лийд отговори на автоматично писмо — до 20.10 такъв отговор стоеше 4 дни непрочетен. */
  emailReply: (name: string, subject: string, excerpt: string, contactId: string, threadId: string | null) =>
    sendTelegram(
      `📩 <b>${escapeHtml(name)}</b> отговори на имейла${subject ? ` „${escapeHtml(subject)}"` : ""}${excerpt ? `:\n<i>${escapeHtml(excerpt.slice(0, 300))}</i>` : ""}`,
      {
        buttons: [
          { text: "👤 Профил", url: `${SITE}/admin/clients/${contactId}` },
          ...(threadId ? [{ text: "✉️ В Gmail", url: `https://mail.google.com/mail/u/0/#all/${threadId}` }] : []),
        ],
        puls: { tema: "imeil", vazhnost: "vazhno" },
      }
    ),
  /** Отвори демото от личния линк в писмото — веднъж на ден на човек. */
  demoViewed: (name: string, page: string, contactId: string) =>
    sendTelegram(`👀 <b>${escapeHtml(name)}</b> отвори ${escapeHtml(page)} от писмото В МОМЕНТА`, {
      buttons: [{ text: "👤 Профил", url: `${SITE}/admin/clients/${contactId}` }],
      puls: { tema: "imeil", vazhnost: "normalno" },
    }),
};

