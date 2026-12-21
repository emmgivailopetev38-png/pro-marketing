import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import { listActiveMembers, slugify } from "./repository";
import { napredakOutcome } from "./prospects-rules";
import { OWNER_REF, splitByPerson, type NapredakActivity, type PersonRef } from "./napredak-rules";
import { zapisaOt } from "./sreshta-closer-rules";
import { callsOfDay, monthWindow, parseDay, parseMonth, poDniRows, poDniTotal, type DayCall, type PoDniRow } from "./po-dni-rules";
import type { TeamRole } from "./types";

/**
 * „Разговорите по дни“ — четенето. Само обажданията и срещите за един месец
 * (правилата и броенето са в po-dni-rules.ts и napredak-rules.ts).
 */

export interface PoDniData {
  person: PersonRef;
  month: string;
  rows: PoDniRow[];
  total: ReturnType<typeof poDniTotal>;
  /** избраният ден (?den=) и обажданията му с имената */
  day: string | null;
  dayCalls: Array<DayCall & { name: string }>;
}

export interface LoadPoDniArgs {
  month?: string | null;
  day?: string | null;
  now?: Date;
  actorName: string;
  actorKind: "owner" | "member";
  memberId?: string | null;
  memberRole?: TeamRole | null;
  /** само собственикът гледа чужди — страницата решава дали да го подаде */
  who?: string | null;
}

export async function loadPoDni(args: LoadPoDniArgs): Promise<PoDniData> {
  const now = args.now ?? new Date();
  const month = parseMonth(args.month, now);
  const day = parseDay(args.day, month, now);
  const w = monthWindow(month);
  const from = w.from.toISOString();
  const to = w.to.toISOString();
  const sb = createServiceClient();

  const [{ data: teamRows }, acts, cold, bookingsRes, members] = await Promise.all([
    sb.from("team_members").select("id, full_name"),
    // Срещата, записана днес за утре, стои с утрешна дата — затова и по created_at.
    allRows<NapredakActivity & { id: string }>((f, t) =>
      sb
        .from("contact_activities")
        .select("id, contact_id, activity_type, occurred_at, created_at, created_by, metadata")
        .in("activity_type", ["call", "meeting"])
        .or(`and(occurred_at.gte.${from},occurred_at.lt.${to}),and(created_at.gte.${from},created_at.lt.${to})`)
        .order("occurred_at", { ascending: true })
        .order("id", { ascending: true })
        .range(f, t)
    ),
    allRows<{ prospect_id: string; outcome: string; caller: string; created_at: string }>((f, t) =>
      sb
        .from("prospect_calls")
        .select("prospect_id, outcome, caller, created_at")
        .in("outcome", ["no_answer", "callback", "not_interested", "bad_number"])
        .gte("created_at", from)
        .lt("created_at", to)
        .order("created_at", { ascending: true })
        .range(f, t)
    ),
    allRows<{ id: string; created_at: string; raw_payload: Record<string, unknown> | null }>((f, t) =>
      sb
        .from("bookings")
        .select("id, created_at, raw_payload")
        .gte("created_at", from)
        .lt("created_at", to)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(f, t)
    ),
    listActiveMembers(),
  ]);

  const teamNames = ((teamRows ?? []) as Array<{ full_name: string }>).map((t) => t.full_name);
  const persons: PersonRef[] = [OWNER_REF, ...members.map((m): PersonRef => ({ key: m.slug, name: m.full_name, role: m.role, kind: "team", memberId: m.id }))];

  let person = OWNER_REF;
  if (args.actorKind === "member") {
    const known = persons.find((p) => p.memberId && p.memberId === args.memberId);
    person = known ?? { key: slugify(args.actorName), name: args.actorName, role: args.memberRole ?? "setter", kind: "team", memberId: args.memberId ?? null };
  }
  const other = args.who ? persons.find((p) => p.key === args.who) : undefined;
  if (other) person = other;

  const coldCalls: NapredakActivity[] = cold.rows.map((r) => ({
    contact_id: `prospect:${r.prospect_id}`,
    activity_type: "call",
    occurred_at: r.created_at,
    created_at: r.created_at,
    created_by: r.caller,
    metadata: { outcome: napredakOutcome(r.outcome), team: true, cold: true },
  }));

  const mine = splitByPerson([...(acts.rows as NapredakActivity[]), ...coldCalls], [person], teamNames).get(person.key) ?? [];
  const bookings = bookingsRes.rows.map((b) => ({
    created_at: b.created_at,
    notes: (b.raw_payload?.notes as string | null) ?? null,
    zapisa: zapisaOt(b.raw_payload),
    moved: !!b.raw_payload?.moved_to,
  }));

  const rows = poDniRows({ mine, bookings, person, teamNames, month, now });
  const calls = day ? callsOfDay(mine, day) : [];

  // Имената за списъка на деня — картоните и студените фирми.
  const names = new Map<string, string>();
  const contactIds = [...new Set(calls.map((c) => c.contact_id).filter((id) => !id.startsWith("prospect:")))];
  const prospectIds = [...new Set(calls.map((c) => c.contact_id).filter((id) => id.startsWith("prospect:")).map((id) => id.slice(9)))];
  const [cRes, pRes] = await Promise.all([
    contactIds.length ? sb.from("contacts").select("id, full_name, company").in("id", contactIds) : Promise.resolve({ data: [] }),
    prospectIds.length ? sb.from("prospects").select("id, company").in("id", prospectIds) : Promise.resolve({ data: [] }),
  ]);
  for (const c of (cRes.data ?? []) as Array<{ id: string; full_name: string | null; company: string | null }>) names.set(c.id, c.full_name || c.company || "без име");
  for (const p of (pRes.data ?? []) as Array<{ id: string; company: string | null }>) names.set(`prospect:${p.id}`, p.company || "студен контакт");

  return {
    person,
    month,
    rows,
    total: poDniTotal(rows),
    day,
    dayCalls: calls.map((c) => ({ ...c, name: names.get(c.contact_id) ?? "без име" })),
  };
}
