import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { last9, realEmail } from "./sreshti-zastapvane";
import { HANGING_STATUSES, hangingCutoff, hangingForPerson, hangingScope, type HangingBooking } from "./visyashti-rules";
import type { TeamActor } from "./session";

/** Всички висящи срещи (минали, без изход) — малко редове, само полетата за съвпадение. */
async function hangingRows(now: Date): Promise<HangingBooking[]> {
  const sb = createServiceClient();
  const { data } = await sb
    .from("bookings")
    .select("id, scheduled_at, status, attendee_email, attendee_phone")
    .in("status", [...HANGING_STATUSES])
    .lt("scheduled_at", hangingCutoff(now).toISOString())
    .order("scheduled_at", { ascending: true })
    .limit(500);
  return (data ?? []) as HangingBooking[];
}

/** Активните клоузъри (role sales) — „срещата е на екипа“, ако картонът е на някой от тях. */
export async function activeCloserIds(): Promise<Set<string>> {
  const sb = createServiceClient();
  const { data } = await sb.from("team_members").select("id").eq("role", "sales").eq("active", true);
  return new Set(((data ?? []) as Array<{ id: string }>).map((m) => String(m.id)));
}

/** Висящите срещи на човека от картона — за питането под „Записах среща“. */
export async function hangingForContact(who: { email: string | null; phone: string | null }, excludeId?: string | null, now: Date = new Date()) {
  return hangingForPerson(await hangingRows(now), who, now, excludeId);
}

/**
 * Баджът „⚠️ N“ до „📅 Календар“: Ивайло — всички висящи (само брой); мениджърът —
 * висящите на екипа (картони на клоузъри, без личните на Ивайло); клоузърът — висящите
 * на своите картони. Другите — 0.
 */
export async function hangingCount(actor: TeamActor, now: Date = new Date()): Promise<number> {
  const scope = hangingScope(actor.kind === "owner" ? { kind: "owner" } : { kind: "member", role: actor.member.role });
  if (scope === "none") return 0;
  const sb = createServiceClient();
  if (actor.kind === "owner") {
    const { count } = await sb
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .in("status", [...HANGING_STATUSES])
      .lt("scheduled_at", hangingCutoff(now).toISOString());
    return count ?? 0;
  }
  const rows = await hangingRows(now);
  if (!rows.length || actor.kind !== "member") return 0;
  // „own“ — своите картони; мениджърът — картоните на всички активни клоузъри.
  const ownerIds =
    scope === "own"
      ? [actor.member.id]
      : ((await sb.from("team_members").select("id").eq("role", "sales").eq("active", true)).data ?? []).map((m) => String((m as { id: string }).id));
  if (!ownerIds.length) return 0;
  const { data } = await sb.from("contacts").select("phone, email").in("owner_id", ownerIds).limit(5000);
  const phones = new Set<string>();
  const emails = new Set<string>();
  for (const c of data ?? []) {
    const k = last9(c.phone as string | null);
    if (k) phones.add(k);
    const e = realEmail(c.email as string | null);
    if (e) emails.add(e);
  }
  return rows.filter((b) => {
    const k = last9(b.attendee_phone);
    const e = realEmail(b.attendee_email);
    return (k && phones.has(k)) || (e && emails.has(e));
  }).length;
}
