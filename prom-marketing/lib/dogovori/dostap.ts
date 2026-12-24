/**
 * Кой какво може с договорите (24.12.2026). Проверката е в сървърните функции, не само в
 * екраните: ID-тата на server actions са в публичния JS.
 * - собственикът: всичко;
 * - човек с модула: пише само по своите договори;
 * - мениджърът: вижда и договорите на хората от своята фирма, без да ги пипа.
 */
import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { kartonVidimZa } from "@/lib/team/karton-rules";
import { partnerContactScope } from "@/lib/team/messages";
import { pravoNa } from "@/lib/team/prava";
import { listMembers } from "@/lib/team/repository";
import type { TeamActor } from "@/lib/team/session";
import { orgOf } from "@/lib/team/types";
import { izklyucheniyaNaEkipa } from "@/lib/team/za-ekipa";
import type { DogovorRed } from "./tipove";

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Един и същ отговор за чужд и за несъществуващ: не издаваме, че го има. */
export const NYAMA = "Няма такъв договор.";

/** null = има модула; иначе текстът за екрана. */
export const pravoDogovori = (a: TeamActor): string | null => pravoNa(a.kind === "owner" ? { kind: "owner" } : { kind: "member", member: a.member }, "dogovori");

export const mozheDaPishe = (a: TeamActor, d: Pick<DogovorRed, "owner_id">): boolean => a.kind === "owner" || d.owner_id === a.member.id;

/** Чии договори вижда: null = всички. */
export async function vidimiSobstvenici(a: TeamActor): Promise<string[] | null> {
  if (a.kind === "owner") return null;
  if (a.member.role !== "manager") return [a.member.id];
  const org = orgOf(a.member);
  return [...new Set([a.member.id, ...(await listMembers()).filter((m) => orgOf(m) === org).map((m) => m.id)])];
}

export async function mozheDaVizhda(a: TeamActor, d: Pick<DogovorRed, "owner_id">): Promise<boolean> {
  if (mozheDaPishe(a, d)) return true;
  const ids = await vidimiSobstvenici(a);
  return ids === null || (d.owner_id !== null && ids.includes(d.owner_id));
}

/** Може ли този човек да закачи договор към картона. Личните хора на Ивайло се държат като несъществуващи. */
export async function kartonDostapen(a: TeamActor, contactId: string): Promise<boolean> {
  if (!UUID.test(contactId)) return false;
  const { data } = await createServiceClient().from("contacts").select("source").eq("id", contactId).maybeSingle();
  if (!data) return false;
  if (a.kind === "owner") return true;
  if (!kartonVidimZa((data as { source: string | null }).source, { kind: "member", pari: true }) && !(await izklyucheniyaNaEkipa()).has(contactId)) return false;
  const obhvat = await partnerContactScope(a);
  return obhvat === null || obhvat.has(contactId);
}
