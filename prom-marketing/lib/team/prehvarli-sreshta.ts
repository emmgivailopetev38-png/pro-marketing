import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { cancelCloserInvite, forgetCloserInvite, sendCloserInvite, sendLeadInvite, sendOwnerInvite } from "./closer-calendar";
import { pokanaPriSmyana, realEmail } from "./closer-calendar-rules";
import { listClosers, meetUrlFor } from "./closer";
import { izvestiKlouzara } from "./izvestie-closer";
import { novMeetLink } from "./premesti-klouzar-rules";
import { meetSmenen } from "./sreshta-closer-rules";
import { fmtSofia } from "./time";

export interface PrehvarlenaSreshta {
  /** срещата вече е в Meet стаята на новия клоузър (линкът ѝ е сменен) */
  novLink: boolean;
  /** новият клоузър има поканата в календара си */
  pokanaKlouzar: boolean;
  /** при нов линк: човекът го получи по имейл (false = няма имейл или писмото падна) */
  pokanaChovek: boolean;
  /**
   * Срещата е през Cal.com — старото събитие остава в календарите (ние не го махаме):
   * "da" = има uid от Cal.com; "mozhe" = влязла е от синхрона на календара (без uid, най-често е от Cal.com).
   */
  prezCal: false | "da" | "mozhe";
}

const NISHTO: PrehvarlenaSreshta = { novLink: false, pokanaKlouzar: false, pokanaChovek: false, prezCal: false };

/**
 * Срещата минава при друг клоузър (Ивайло смени водещия на картона, 15.12.2026; „🔁 При друг
 * клоузър“ в /ekip, 31.12.2026): поканата в календара отива при новия, маха се от стария,
 * новият научава и в CRM-а.
 *
 * Срещата влиза в Meet стаята на новия клоузър (всеки е домакин само в своята — в чуждата
 * чака някой да го пусне). Има ли новият свой линк и срещата е с друг → линкът ѝ се сменя,
 * човекът получава обновена покана със същия час и новия линк (за смяната на консултанта не
 * научава), копието при Ивайло също. Без свой линк при новия — нищо към човека. Никога не хвърля.
 */
export async function prehvarliSreshta(args: {
  bookingId: string;
  closer: { id: string; full_name: string; email?: string | null; meet_url?: string | null } | null;
  by: string;
  predi: string | null;
  /** клоузърът сам поема срещата — не му се пише „прехвърлиха ти среща“ */
  bezIzvestie?: boolean;
}): Promise<PrehvarlenaSreshta> {
  try {
    const sb = createServiceClient();
    const { data: b } = await sb
      .from("bookings")
      .select("id, attendee_name, attendee_email, attendee_phone, scheduled_at, business, meeting_url, raw_payload")
      .eq("id", args.bookingId)
      .maybeSingle();
    if (!b) return NISHTO;

    const raw = ((b.raw_payload ?? {}) as Record<string, unknown>) ?? {};
    const prezCal: PrehvarlenaSreshta["prezCal"] =
      typeof raw.cal_uid === "string" && !!raw.cal_uid.trim() ? "da" : raw.source === "hermes" ? "mozhe" : false;

    // Първо линкът — поканите по-долу четат срещата наново и тръгват вече с него.
    // Следата meet_smenen пази новия линк при повторен запис на срещата (синхронът на календара).
    // Линкът на клоузъра: неговият от профила; за клоузъра по подразбиране — и този от настройките на сървъра.
    let negov = (args.closer?.meet_url ?? "").trim() || null;
    if (args.closer && !negov) {
      negov = meetUrlFor({ id: args.closer.id, meet_url: null }, (await listClosers().catch(() => []))[0]?.id ?? null);
    }
    const zelan = args.closer ? novMeetLink((b.meeting_url as string | null) ?? null, negov) : null;
    let link: string | null = null;
    if (zelan && args.closer) {
      const { error } = await sb
        .from("bookings")
        .update({ meeting_url: zelan, raw_payload: { ...raw, meet_smenen: meetSmenen(zelan, args.closer.id, args.by) }, updated_at: new Date().toISOString() })
        .eq("id", args.bookingId);
      // Не се ли записа — срещата остава със стария линк и никой не получава писмо за „нов“.
      if (error) console.error("[prehvarli-sreshta] новият Meet линк не се записа:", error.message);
      else link = zelan;
    }
    const novLink = !!link;

    const email = (args.closer?.email ?? "").trim() || null;
    const plan = pokanaPriSmyana(raw, email);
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

    // Нов линк → човекът и копието при Ивайло (Fathom влиза от него) получават обновена покана.
    let pokanaChovek = false;
    if (novLink && args.closer) {
      if (realEmail((b.attendee_email as string | null) ?? null)) {
        const l = await sendLeadInvite(args.bookingId, { novLink: true });
        pokanaChovek = l.ok;
        if (!l.ok) console.error("[prehvarli-sreshta] новият линк не стигна до човека:", l.error);
      }
      const o = await sendOwnerInvite(args.bookingId, { closerName: args.closer.full_name, novLink: true });
      if (!o.ok) console.error("[prehvarli-sreshta] копието при собственика не се обнови:", o.error);
    }

    if (args.closer && !args.bezIzvestie) {
      await izvestiKlouzara({
        bookingId: args.bookingId,
        closer: { id: args.closer.id, full_name: args.closer.full_name },
        zapisa: { kind: "predadena", by: args.by, ot: args.predi },
        ime: String(b.attendee_name ?? ""),
        koga: fmtSofia(String(b.scheduled_at)),
        telefon: (b.attendee_phone as string | null) ?? null,
        biznes: (b.business as string | null) ?? null,
        meet: link ?? (b.meeting_url as string | null) ?? null,
        pokana,
      });
    }
    return { novLink, pokanaKlouzar: pokana, pokanaChovek, prezCal };
  } catch (e) {
    console.error("[prehvarli-sreshta]", e instanceof Error ? e.message : e);
    return NISHTO;
  }
}
