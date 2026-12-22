import { createHmac } from "node:crypto";
import { ednakvi, klyuchZaPodpis, klyuchoveZaOtpisvane } from "./link-keys";
import { SITE } from "./sequence-layout";

/**
 * Линкът „спри писмата" в подписа на автоматичните имейли.
 *
 * Подписва се, за да не може всеки с чужд uuid да отписва хора наред. Ключовете
 * са в `link-keys.ts` — отделени от API токена, за да може той да се сменя.
 *
 * Защо изобщо го има: автоматичните писма вече не спират при разговор, тоест
 * един човек може да получи десет. Без изход насреща частта от тях, която се
 * подразни, натиска „спам" — а това гори домейна, от който тръгва ЦЯЛАТА поща
 * на CRM-а, включително офертите. Един клик е по-евтин от една жалба.
 */

/** Старата верига: с нея са подписани писмата отпреди `EMAIL_LINK_SECRET`. */
const staraVeriga = () => process.env.INTERNAL_SEND_TOKEN || process.env.CRON_SECRET || null;

function sign(key: string, text: string): string {
  return createHmac("sha256", key).update(text).digest("base64url").slice(0, 22);
}

export function unsubscribeToken(contactId: string): string | null {
  const key = klyuchZaPodpis(staraVeriga());
  return key ? sign(key, contactId) : null;
}

/** Приема и старите ключове — линкът за отписване във вече пратено писмо трябва да работи. */
export function verifyUnsubscribeToken(contactId: string, token: string): boolean {
  return klyuchoveZaOtpisvane(staraVeriga()).some((key) => ednakvi(sign(key, contactId), token));
}

/** Пълният адрес за подписа. `undefined`, ако ключът липсва — по-добре без линк, отколкото със счупен. */
export function unsubscribeUrl(contactId: string): string | undefined {
  const t = unsubscribeToken(contactId);
  return t ? `${SITE}/api/email/unsubscribe?c=${contactId}&t=${t}` : undefined;
}

/**
 * Съгласието за седмичните писма (🎓, ЗЕС чл. 261 — 11.12.2026): „Да, пращай ми“.
 *
 * Същият ключ, но с друга цел в подписа (`saglasie:`), затова линкът за
 * отписване не може да мине за съгласие и обратно — токените са различни.
 */
const CONSENT_PURPOSE = "saglasie:";

export function consentToken(contactId: string): string | null {
  const key = klyuchZaPodpis(staraVeriga());
  return key ? sign(key, `${CONSENT_PURPOSE}${contactId}`) : null;
}

/** Само текущият ключ: с изтеклия (`EMAIL_LINK_SECRET_OLD`) не бива да се подправя съгласие. */
export function verifyConsentToken(contactId: string, token: string): boolean {
  const expected = consentToken(contactId);
  return !!expected && ednakvi(expected, token);
}

/** Адресът „Да, пращай ми“. `undefined` без ключ — тогава писмото тръгва без линка. */
export function consentUrl(contactId: string): string | undefined {
  const t = consentToken(contactId);
  return t ? `${SITE}/api/email/saglasie?c=${contactId}&t=${t}` : undefined;
}
