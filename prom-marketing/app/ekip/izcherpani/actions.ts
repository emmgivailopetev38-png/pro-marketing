"use server";
import { revalidatePath } from "next/cache";
import { requireTeamActor, type TeamActor } from "@/lib/team/session";
import { mozheDaVrashta } from "@/lib/team/opiti-rules";
import { vrashtaneVOpashkata } from "@/lib/team/izcherpani";
import type { EkipActionResult } from "@/lib/team/types";

/** „↩ Върни в опашката“ — само Ивайло и мениджърът (сетърът и консултантът само гледат). */
export async function vrastniAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  let actor: TeamActor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла. Влез отново." };
  }
  const kto = actor.kind === "owner" ? ({ kind: "owner" } as const) : ({ kind: "member", member: actor.member } as const);
  if (!mozheDaVrashta(kto)) return { ok: false, error: "Връщат Ивайло и мениджърът." };
  const contactId = String(formData.get("contact_id") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(contactId)) return { ok: false, error: "Невалиден картон" };
  const r = await vrashtaneVOpashkata({ contactId, by: actor.name, bySlug: actor.slug ?? null });
  if (!r.ok) return { ok: false, error: r.error };
  revalidatePath("/ekip");
  revalidatePath("/ekip/izcherpani");
  return { ok: true, message: "Върнат. Излиза в „🤝 От Ивайло“ и броячът тръгва от 0." };
}
