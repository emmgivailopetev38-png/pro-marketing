import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { cancelCloserInvite, forgetCloserInvite, sendCloserInvite } from "./closer-calendar";
import { pokanaPriSmyana } from "./closer-calendar-rules";
import { izvestiKlouzara } from "./izvestie-closer";
import { fmtSofia } from "./time";

/**
 * Срещата минава при друг клоузър (Ивайло смени водещия на картона, 15.12.2026): поканата
 * в календара отива при новия, маха се от стария, новият научава и в CRM-а. Човекът не
 * получава нищо (неговата покана и Meet линкът остават). Никога не хвърля.
 */
export async function prehvarliSreshta(args: {
  bookingId: string;
  closer: { id: string; full_name: string; email?: string | null } | null;
  by: string;
  predi: string | null;
}): Promise<void> {
  try {
    const sb = createServiceClient();
    const { data: b } = await sb
      .from("bookings")
      .select("id, attendee_name, attendee_phone, scheduled_at, business, meeting_url, raw_payload")
      .eq("id", args.bookingId)
      .maybeSingle();
    if (!b) return;
    const email = (args.closer?.email ?? "").trim() || null;
    const plan = pokanaPriSmyana(b.raw_payload, email);
    if (plan.cancelOld) {
      const c = await cancelCloserInvite({ bookingId: args.bookingId });
      if (!c.ok) console.error("[prehvarli-sreshta] отмяната към стария клоузър не тръгна:", c.error);
    }
    // Върната при Ивайло: без ключа — иначе следващото местене на часа праща поканата пак на стария.
    if (!args.closer) await forgetCloserInvite(args.bookingId);
    // Поканата е у новия, ако вече я има жива (sendNew = false) или ако тръгне сега.
    let pokana = !!args.closer && !!email && !plan.sendNew;
    if (plan.sendNew && args.closer && email) {
      const s = await sendCloserInvite({ bookingId: args.bookingId, recipient: { name: args.closer.full_name, email } });
      pokana = s.ok;
      if (!s.ok) console.error("[prehvarli-sreshta] поканата към новия клоузър не тръгна:", s.error);
    }
    // Старата е отменена, а новата не е у новия клоузър (няма имейл или писмото падна): без ключа,
    // иначе следващото местене на часа праща поканата пак на стария.
    if (plan.cancelOld && args.closer && !pokana) await forgetCloserInvite(args.bookingId);
    if (args.closer) {
      await izvestiKlouzara({
        bookingId: args.bookingId,
        closer: { id: args.closer.id, full_name: args.closer.full_name },
        zapisa: { kind: "predadena", by: args.by, ot: args.predi },
        ime: String(b.attendee_name ?? ""),
        koga: fmtSofia(String(b.scheduled_at)),
        telefon: (b.attendee_phone as string | null) ?? null,
        biznes: (b.business as string | null) ?? null,
        meet: (b.meeting_url as string | null) ?? null,
        pokana,
      });
    }
  } catch (e) {
    console.error("[prehvarli-sreshta]", e instanceof Error ? e.message : e);
  }
}
