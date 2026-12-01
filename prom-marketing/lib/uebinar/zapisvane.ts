import "server-only";
import type { createServiceClient } from "@/lib/supabase/service";
import { NA_ZHIVO } from "./na-zhivo";
import { BEZ_SMS_DETAIL, EV_NOTIFIER, ZAPAZENO, notifierKluch } from "./izprashtane";

type Sb = ReturnType<typeof createServiceClient>;

/**
 * Записването на човек за ТЕКУЩОТО издание (NA_ZHIVO) — едно място за всички входове:
 * формата на лендинга (/api/uebinar/register) и бутона на екипа „🎓 Прати на уебинара“
 * (01.12.2026, Сезер). Пише активността `uebinar_registration` с metadata.uebinar = slug;
 * оттам я виждат кронът (писмата по графика, Notifier), напомнянията на Росенка и таблото.
 *
 * Вече записан за същото издание → нищо ново не се пише (already: true).
 * Изпращането (писмо №1 + Notifier) НЕ е тук — то е vednagaSledZapisvane в izprashtane.ts.
 */
export async function zapishiZaIzdanieto(
  sb: Sb,
  args: {
    contactId: string;
    /** добавя се към metadata (uebinar и date_iso се слагат тук) */
    metadata: Record<string, unknown>;
    createdBy: string;
    title?: string;
    body?: string;
    /**
     * Пратен от екипа (01.12.2026 ~17:00): без SMS. Ключът на Notifier се заема със
     * „skipped“ ПРЕДИ активността — кронът (резервата) и всеки следващ опит виждат
     * „вече“ и не подават човека към Notifier. Записаните от лендинга нямат тази опция.
     */
    bezSms?: boolean;
  }
): Promise<{ already: boolean; activityId: string | null; error: string | null }> {
  const { data: predi } = await sb
    .from("contact_activities")
    .select("id, metadata")
    .eq("contact_id", args.contactId)
    .eq("activity_type", "uebinar_registration")
    .limit(50);
  const veche = (predi ?? []).some((a) => (a.metadata as { uebinar?: unknown } | null)?.uebinar === NA_ZHIVO.slug);
  if (veche) return { already: true, activityId: null, error: null };

  if (args.bezSms) {
    const { error: claimErr } = await sb.from("automation_events").insert({
      event_type: EV_NOTIFIER,
      status: ZAPAZENO,
      related_contact_id: args.contactId,
      idempotency_key: notifierKluch(args.contactId, NA_ZHIVO.slug),
      summary: "Уебинар · без SMS (пратен от екипа)",
      detail: BEZ_SMS_DETAIL,
    });
    // Ключът вече съществува (23505) — човекът вече е минал през Notifier; друго → не записваме,
    // за да не тръгне SMS от крона без заетия ключ.
    if (claimErr && claimErr.code !== "23505") return { already: false, activityId: null, error: `без SMS: ${claimErr.message}` };
  }

  const { data: act, error } = await sb
    .from("contact_activities")
    .insert({
      contact_id: args.contactId,
      activity_type: "uebinar_registration",
      title: args.title ?? `Записа се за обучението на живо „${NA_ZHIVO.name}“`,
      body: args.body ?? `Дата: ${NA_ZHIVO.dateLabel}${NA_ZHIVO.dateConfirmed ? "" : " (предварителна)"}`,
      created_by: args.createdBy,
      metadata: { ...args.metadata, uebinar: NA_ZHIVO.slug, date_iso: NA_ZHIVO.dateISO },
    })
    .select("id")
    .single();
  if (error) return { already: false, activityId: null, error: error.message };
  return { already: false, activityId: (act as { id: string } | null)?.id ?? null, error: null };
}
