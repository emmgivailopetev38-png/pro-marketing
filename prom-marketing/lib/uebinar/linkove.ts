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
import { VIBER_KANAL } from "@/lib/seo/site";

export const UEBINAR_LINKOVE = {
  viberKanal: VIBER_KANAL as string | null,
  zoom: "https://notifierbg.com/bg/join/xzwxpbyr" as string | null,
  /**
   * Уебинарът в Notifier (notifierbg.com) — SMS-ите и кой е влязъл в Zoom.
   * Записаните се пращат с POST /api/v1/webinars/<id>/registrants (ключът е
   * NOTIFIER_API_KEY във Vercel). null = още не е създаден.
   */
  notifierWebinar: "ol7fc524gc4qfd0vhw0mof3n" as string | null,
};
