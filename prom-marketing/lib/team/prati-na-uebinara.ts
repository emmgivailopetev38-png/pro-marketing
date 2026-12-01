import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { allRows } from "@/lib/supabase/all-rows";
import { NA_ZHIVO } from "@/lib/uebinar/na-zhivo";
import { EV_IMEIL, EV_NOTIFIER, vednagaSledZapisvane } from "@/lib/uebinar/izprashtane";
import { zapishiZaIzdanieto } from "@/lib/uebinar/zapisvane";
import { kluchNa, TEKUSHTO } from "@/lib/uebinar/izdaniya";
import {
  SENT_TO_WEBINAR,
  pratiNaUebinara,
  tabloPrateni,
  type PratiDeps,
  type PratiRezultat,
  type PratiVhod,
  type PrateniTablo,
} from "./prati-na-uebinara-rules";

type Sb = ReturnType<typeof createServiceClient>;

/** Истинските зависимости на „🎓 Прати на уебинара“ (правилата са в prati-na-uebinara-rules.ts). */
export function pratiDeps(sb: Sb = createServiceClient()): PratiDeps {
  return {
    now: () => new Date(),
    async kontakt(id) {
      const { data } = await sb.from("contacts").select("id, full_name, email, phone, stage, business").eq("id", id).maybeSingle();
      return (data as Awaited<ReturnType<PratiDeps["kontakt"]>>) ?? null;
    },
    async zapaziImeil(id, email) {
      await sb.from("contacts").update({ email }).eq("id", id).is("email", null);
    },
    async vechePraten(id, slug) {
      const { data } = await sb
        .from("contact_activities")
        .select("id")
        .eq("contact_id", id)
        .eq("activity_type", "call")
        .eq("metadata->>outcome", SENT_TO_WEBINAR)
        .eq("metadata->>uebinar", slug)
        .limit(1);
      return (data ?? []).length > 0;
    },
    async zapishi(id, metadata, createdBy) {
      const r = await zapishiZaIzdanieto(sb, {
        contactId: id,
        metadata,
        createdBy,
        title: `Записан за обучението на живо „${NA_ZHIVO.name}“ (пратен от ${createdBy})`,
        body: `Дата: ${NA_ZHIVO.dateLabel} · записан по телефона от ${createdBy}`,
      });
      return { already: r.already, error: r.error };
    },
    async sledZapisvane(id) {
      return vednagaSledZapisvane(id, { smsZaOtpisan: true });
    },
    async zapishiObazhdane({ contactId, createdBy, patch, activity }) {
      if (Object.keys(patch).length > 0) {
        const { error } = await sb.from("contacts").update(patch).eq("id", contactId);
        if (error) return error.message;
      }
      if (activity) {
        const { error } = await sb.from("contact_activities").insert({
          contact_id: contactId,
          activity_type: activity.type,
          title: activity.title,
          body: activity.body,
          occurred_at: new Date().toISOString(),
          metadata: activity.metadata,
          created_by: createdBy,
        });
        if (error) return error.message;
      }
      return null;
    },
  };
}

export async function pratiNaUebinaraSega(vhod: PratiVhod): Promise<PratiRezultat> {
  return pratiNaUebinara(vhod, pratiDeps());
}

/** Блокът „🎓 Пратени на уебинара · <издание>“ — текущото издание (NA_ZHIVO). */
export async function zarediPrateni(now: Date = new Date()): Promise<PrateniTablo> {
  const sb = createServiceClient();
  const slug = NA_ZHIVO.slug;
  const regs = await allRows<{ contact_id: string; occurred_at: string; metadata: { prati_ot?: unknown } | null }>((from, to) =>
    sb
      .from("contact_activities")
      .select("contact_id, occurred_at, metadata")
      .eq("activity_type", "uebinar_registration")
      .eq("metadata->>uebinar", slug)
      .eq("metadata->>iztochnik", "setter")
      .order("id")
      .range(from, to)
  );
  if (regs.error) throw new Error(regs.error);
  const ids = [...new Set(regs.rows.map((r) => r.contact_id))];
  const notifierOk: string[] = [];
  const pismoOk: string[] = [];
  const doshli = new Map<string, boolean>();
  let imaPrisastvie = false;
  for (let i = 0; i < ids.length; i += 200) {
    const part = ids.slice(i, i + 200);
    const [n, p, pr] = await Promise.all([
      sb
        .from("automation_events")
        .select("related_contact_id")
        .eq("event_type", EV_NOTIFIER)
        .eq("status", "success")
        .in("idempotency_key", part.map((id) => `uebinar:${slug}:notifier:${id}`)),
      sb
        .from("automation_events")
        .select("related_contact_id")
        .eq("event_type", EV_IMEIL)
        .eq("status", "success")
        .in("idempotency_key", part.map((id) => `uebinar:${slug}:imeil:1:${id}`)),
      sb.from("uebinar_prisastvie").select("contact_id, segment").eq("uebinar", kluchNa(TEKUSHTO)).in("contact_id", part),
    ]);
    for (const r of (n.data ?? []) as Array<{ related_contact_id: string }>) notifierOk.push(r.related_contact_id);
    for (const r of (p.data ?? []) as Array<{ related_contact_id: string }>) pismoOk.push(r.related_contact_id);
    for (const r of (pr.data ?? []) as Array<{ contact_id: string | null; segment: string }>) {
      if (r.contact_id) doshli.set(r.contact_id, r.segment !== "ne_doshal");
    }
  }
  // Присъствието идва след уебинара (синхронът от Notifier): дотогава „—“.
  if (doshli.size === 0) {
    const { count } = await sb.from("uebinar_prisastvie").select("id", { count: "exact", head: true }).eq("uebinar", kluchNa(TEKUSHTO));
    imaPrisastvie = (count ?? 0) > 0;
  } else imaPrisastvie = true;

  return tabloPrateni({
    regs: regs.rows.map((r) => ({
      contact_id: r.contact_id,
      occurred_at: r.occurred_at,
      prati_ot: typeof r.metadata?.prati_ot === "string" ? r.metadata.prati_ot : null,
    })),
    notifierOk,
    pismoOk,
    prisastvie: imaPrisastvie ? doshli : null,
    now,
  });
}
