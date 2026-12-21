"use server";

import { revalidatePath } from "next/cache";
import { getTeamActor } from "@/lib/team/session";
import { allowed } from "@/lib/team/nav";
import { pravoNa } from "@/lib/team/prava";
import { createServiceClient } from "@/lib/supabase/service";
import { NA_ZHIVO } from "@/lib/uebinar/na-zhivo";
import { NAPOMNYANE_LABEL, ePopravka, isNapomnyaneOutcome, vizhdaIzpusnali } from "@/lib/team/napomnyaniya-rules";

/**
 * Един бутон от /ekip/napomnyaniya → едно обаждане (call) в картона с outcome
 * confirmed_webinar / no_answer / declined_webinar. „Няма да дойде“ НЕ затваря
 * картона — само записва. metadata.napomnyane = true държи обаждането вън от
 * опашката на сетъра (queue-rules), а napomnyane_za = изданието.
 *
 * 01.12.2026: сбъркан бутон се поправя — ако последното напомняне за човека е от
 * същия и отпреди < 15 мин, се обновява изходът му, а не се пише второ обаждане.
 * Ролята „napomnyane“ пише само в картони, записани за ТЕКУЩОТО издание.
 */
export async function napomnyaneAction(fd: FormData): Promise<void> {
  const actor = await getTeamActor();
  if (!actor || !allowed(actor, "napomnyaniya") || pravoNa(actor, "napomnyane")) return;
  const contactId = String(fd.get("contact_id") ?? "");
  const outcome = String(fd.get("outcome") ?? "");
  const sIzpusnali = actor.kind === "owner" || vizhdaIzpusnali(actor.member.role);
  const grupa = sIzpusnali && String(fd.get("grupa") ?? "") === "izpusnali" ? "izpusnali" : "novi";
  if (!/^[0-9a-f-]{36}$/i.test(contactId) || !isNapomnyaneOutcome(outcome)) return;

  const sb = createServiceClient();
  // Само човек, записан за уебинара — бутонът не пише в чужди картони.
  let regQ = sb.from("contact_activities").select("id").eq("contact_id", contactId).eq("activity_type", "uebinar_registration");
  if (!sIzpusnali) regQ = regQ.eq("metadata->>uebinar", NA_ZHIVO.slug);
  const { data: reg } = await regQ.limit(1).maybeSingle();
  if (!reg) return;

  const memberId = actor.member?.id ?? null;
  const title = `Напомняне за уебинара (${NA_ZHIVO.dayShort}) · ${NAPOMNYANE_LABEL[outcome]}`;

  const { data: last } = await sb
    .from("contact_activities")
    .select("id, occurred_at, created_by, metadata")
    .eq("contact_id", contactId)
    .eq("activity_type", "call")
    .eq("metadata->>napomnyane_za", NA_ZHIVO.slug)
    .order("occurred_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const lastRow = last as { id: string; occurred_at: string; created_by: string | null; metadata: Record<string, unknown> | null } | null;
  const posledno = lastRow
    ? {
        id: lastRow.id,
        occurred_at: lastRow.occurred_at,
        created_by: lastRow.created_by,
        team_member_id: typeof lastRow.metadata?.team_member_id === "string" ? lastRow.metadata.team_member_id : null,
      }
    : null;

  if (lastRow && ePopravka(posledno, { memberId, name: actor.name })) {
    await sb
      .from("contact_activities")
      .update({ title, metadata: { ...(lastRow.metadata ?? {}), outcome, popraveno_at: new Date().toISOString() } })
      .eq("id", lastRow.id);
  } else {
    await sb.from("contact_activities").insert({
      contact_id: contactId,
      activity_type: "call",
      title,
      occurred_at: new Date().toISOString(),
      created_by: actor.name,
      metadata: {
        outcome,
        napomnyane: true,
        napomnyane_za: NA_ZHIVO.slug,
        grupa,
        team_member_id: memberId,
        team_member_slug: actor.slug,
      },
    });
  }
  revalidatePath("/ekip/napomnyaniya");
}
