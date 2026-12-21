import { UEBINAR_LINKOVE } from "./linkove";

/**
 * Кандидатура за офертата към Notifier (видео-насоките на Notifier, 30.11.2026).
 * Човек от уебинара си е записал разговор (/na-zhivo/razgovor) или консултация от томболата →
 * POST /api/v1/webinars/<id>/offer-applications. Така Notifier показва фунията
 * записани → дошли → кандидатствали в статистиката на уебинара.
 * `qualified` е задължително; ние не квалифицираме на страницата → винаги true.
 *
 * Никога не хвърля и не чупи записа: няма ключ/уебинар → тихо нищо; грешка → само лог.
 */
export async function notifyOfferApplication(lead: { name: string; phone: string; email: string }): Promise<void> {
  try {
    const key = process.env.NOTIFIER_API_KEY;
    const webinar = UEBINAR_LINKOVE.notifierWebinar;
    if (!key || !webinar) return;
    const res = await fetch(`https://notifierbg.com/api/v1/webinars/${encodeURIComponent(webinar)}/offer-applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ name: lead.name, phone: lead.phone, email: lead.email, qualified: true }),
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) console.warn("[notifier-offer]", res.status, (await res.text().catch(() => "")).slice(0, 200));
  } catch (e) {
    console.warn("[notifier-offer]", e instanceof Error ? e.message : e);
  }
}
