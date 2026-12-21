/**
 * Линковете на уебинара (25.11.2026):
 *   ivailopetev.com/viber → Viber каналът „Ивайло Петев · Допълнителен доход с AI“ (до 25.11 „AI България ·
 *     Пари с AI“; правилото
 *     „Viber каналът навсякъде“; там отиват и постовете за уебинара);
 *   ivailopetev.com/vlez  → страницата за влизане на Notifier за срещата в Zoom
 *     (четвъртък, 03.12, 19:00 — преместено от 06.12 на 01.12; Zoom ID 869 5090 5331): човекът пише имейла си и влиза,
 *     а Notifier вижда кой е влязъл и докога е стоял.
 * Докато е null, адресът води към лендинга. Сменят се тук, с PR.
 */
/**
 * НОВИЯТ Viber канал за второто издание (четвъртък, 03.12.2026), създаден на 01.12.2026
 * (Ивайло: „да направим нова група за новия уебинар“). Името е същото като на стария
 * („Ивайло Петев · Допълнителен доход с AI“; таванът на Viber е 40 знака).
 * Старият канал (VIBER_KANAL в lib/seo/site.ts) остава за общите линкове на сайта.
 * ⚠️ Постовете отиват в канала, чийто ключ е VIBER_KANAL_TOKEN във Vercel:
 * ключът се сменя заедно с този линк (слага го Ивайло).
 */
const VIBER_KANAL_UEBINAR =
  "https://invite.viber.com/?g2=AQBhLjzeWJpUGleMcwlr%2F%2B438zIHoODcQqRLnse6Yb%2Bjen5ARkHFpnReIRFgYijw";

export const UEBINAR_LINKOVE = {
  viberKanal: VIBER_KANAL_UEBINAR as string | null,
  zoom: "https://notifierbg.com/bg/join/xzwxpbyr" as string | null,
  /**
   * Уебинарът в Notifier (notifierbg.com) — SMS-ите и кой е влязъл в Zoom.
   * Записаните се пращат с POST /api/v1/webinars/<id>/registrants (ключът е
   * NOTIFIER_API_KEY във Vercel). null = още не е създаден.
   */
  notifierWebinar: "ol7fc524gc4qfd0vhw0mof3n" as string | null,
};
