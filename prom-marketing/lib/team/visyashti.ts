import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { listActiveMembers } from "./repository";
import { last9, realEmail } from "./sreshti-zastapvane";
import { HANGING_STATUSES, hangingCutoff, hangingForPerson, hangingScope, type HangingBooking } from "./visyashti-rules";
import type { TeamActor } from "./session";
import { readZamrazenCloser } from "./sreshta-closer-rules";

/**
 * Всички висящи срещи (минали, без изход) — малко редове, само полетата за съвпадение.
 * От raw_payload — само замразеният клоузър (`raw_payload->closer`): баджът е в менюто на всяка
 * страница, целият raw_payload за до 500 реда беше излишен товар. Липсващ ключ → без `closer` в
 * обекта (readZamrazenCloser дава undefined → по картона, както досега).
 */
async function hangingRows(now: Date): Promise<Array<HangingBooking & { raw_payload?: unknown }>> {
  const sb = createServiceClient();
  const { data } = await sb
    .from("bookings")
    .select("id, scheduled_at, status, attendee_email, attendee_phone, closer:raw_payload->closer")
    .in("status", [...HANGING_STATUSES])
    .lt("scheduled_at", hangingCutoff(now).toISOString())
    .order("scheduled_at", { ascending: true })
    .limit(500);
  return ((data ?? []) as Array<HangingBooking & { closer?: unknown }>).map(({ closer, ...b }) => ({
    ...b,
    raw_payload: closer == null ? {} : { closer },
  }));
}

/** Активните клоузъри (role sales) — „срещата е на екипа“, ако картонът е на някой от тях. */
export async function activeCloserIds(): Promise<Set<string>> {
  // Същото четене на екипа като менюто и страницата (React cache в repository).
  const members = await listActiveMembers();
  return new Set(members.filter((m) => m.role === "sales").map((m) => String(m.id)));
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
  // Висящите срещи и картоните на хората се четат успоредно (30.11.2026: бяха 3 обиколки
  // една след друга на всяка страница — баджът е в менюто навсякъде). Числото е същото.
  // „own“ — своите картони; мениджърът — картоните на всички активни клоузъри.
  const member = actor.member;
  const ownedContacts = async (): Promise<Array<{ phone: unknown; email: unknown }>> => {
    const ownerIds = scope === "own" ? [member.id] : [...(await activeCloserIds())];
    if (!ownerIds.length) return [];
    const { data } = await sb.from("contacts").select("phone, email").in("owner_id", ownerIds).limit(5000);
    return data ?? [];
  };
  const [rows, data] = await Promise.all([hangingRows(now), ownedContacts()]);
  if (!rows.length) return 0;
  // Кой води срещата — замразеният в нея клоузър печели (15.12.2026), както списъкът в „📅 Календар“.
  const vodeshti = scope === "own" ? new Set([member.id]) : await activeCloserIds();
  const phones = new Set<string>();
  const emails = new Set<string>();
  for (const c of data ?? []) {
    const k = last9(c.phone as string | null);
    if (k) phones.add(k);
    const e = realEmail(c.email as string | null);
    if (e) emails.add(e);
  }
  return rows.filter((b) => {
    const z = readZamrazenCloser(b.raw_payload);
    if (z !== undefined) return !!z.id && vodeshti.has(z.id);
    const k = last9(b.attendee_phone);
    const e = realEmail(b.attendee_email);
    return (k && phones.has(k)) || (e && emails.has(e));
  }).length;
}
