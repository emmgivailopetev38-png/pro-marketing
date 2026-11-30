"use server";

import { revalidatePath } from "next/cache";
import { getTeamActor } from "@/lib/team/session";
import { allowed } from "@/lib/team/nav";
import { pravoNa } from "@/lib/team/prava";
import { createServiceClient } from "@/lib/supabase/service";
import { NA_ZHIVO } from "@/lib/uebinar/na-zhivo";
import { NAPOMNYANE_LABEL, isNapomnyaneOutcome } from "@/lib/team/napomnyaniya-rules";

/**
 * Един бутон от /ekip/napomnyaniya → едно обаждане (call) в картона с outcome
 * confirmed_webinar / no_answer / declined_webinar. „Няма да дойде“ НЕ затваря
 * картона — само записва. metadata.napomnyane = true държи обаждането вън от
 * опашката на сетъра (queue-rules), а napomnyane_za = изданието.
 */
export async function napomnyaneAction(fd: FormData): Promise<void> {
  const actor = await getTeamActor();
  if (!actor || !allowed(actor, "napomnyaniya") || pravoNa(actor, "napomnyane")) return;
  const contactId = String(fd.get("contact_id") ?? "");
  const outcome = String(fd.get("outcome") ?? "");
  const grupa = String(fd.get("grupa") ?? "") === "izpusnali" ? "izpusnali" : "novi";
  if (!/^[0-9a-f-]{36}$/i.test(contactId) || !isNapomnyaneOutcome(outcome)) return;

  const sb = createServiceClient();
  // Само човек, записан за уебинара — бутонът не пише в чужди картони.
  const { data: reg } = await sb
    .from("contact_activities")
    .select("id")
    .eq("contact_id", contactId)
    .eq("activity_type", "uebinar_registration")
    .limit(1)
    .maybeSingle();
  if (!reg) return;

  await sb.from("contact_activities").insert({
    contact_id: contactId,
    activity_type: "call",
    title: `Напомняне за уебинара (${NA_ZHIVO.dayShort}) · ${NAPOMNYANE_LABEL[outcome]}`,
    occurred_at: new Date().toISOString(),
    created_by: actor.name,
    metadata: {
      outcome,
      napomnyane: true,
      napomnyane_za: NA_ZHIVO.slug,
      grupa,
      team_member_id: actor.member?.id ?? null,
      team_member_slug: actor.slug,
    },
  });
  revalidatePath("/ekip/napomnyaniya");
}
