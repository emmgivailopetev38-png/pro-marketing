import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { LIVE_BOOKING_STATUSES, upcomingOfPerson, type BookingLite } from "@/lib/crm/booking-status";
import { ASSIGN_TYPE } from "./queue-rules";
import { readZamrazenCloser, zamraziCloser } from "./sreshta-closer-rules";
import { CLOSER_ROTATION_FROM, FOLLOWUP_ACTIVITY_TYPES, closerForBooking, isFirstMeeting, sortClosers } from "./closer-rules";
import { listMembers } from "./repository";
import { isManualGive, isSplitToIvailo } from "./ivailo-rules";
import { samoPriOt } from "./samo-pri-rules";
import type { TeamMember } from "./types";

/**
 * Клоузърите — хората, които водят срещите и затварят: всеки активен с роля
 * `sales`, в реда на влизане. От 24.11.2026 са двама (Георги + клоузърът от RevStream).
 */
export async function listClosers(): Promise<TeamMember[]> {
  const members = await listMembers().catch(() => [] as TeamMember[]);
  return sortClosers(members.filter((m) => m.active && m.role === "sales"));
}

/**
 * Клоузърът по подразбиране: първият по реда на влизане. При него записват Ели и
 * Cal.com (събитието и Meet линкът в Cal.com са негови) — затова автоматичните
 * записвания не се редуват. Срещите, записани от човек, се редуват честно
 * (closerForBookingBy). Един клоузър = той, както досега.
 * „Всичко при един клоузър“ (samo-pri-rules.ts) НЕ важи тук: това е клоузърът на
 * Cal.com събитието (гостът в поканата, резервният получател на поканата), а то е негово.
 */
export async function activeCloser(): Promise<TeamMember | null> {
  return (await listClosers())[0] ?? null;
}

/** Постоянният Meet линк на този клоузър: неговият от профила; за клоузъра по подразбиране — и този от Vercel. */
export function meetUrlFor(closer: Pick<TeamMember, "id" | "meet_url"> | null | undefined, defaultCloserId?: string | null): string | null {
  const own = (closer?.meet_url ?? "").trim();
  if (/^https:\/\/\S+$/.test(own)) return own;
  if (closer && defaultCloserId && closer.id !== defaultCloserId) return null;
  const env = (process.env.CLOSER_MEET_URL ?? "").trim();
  return /^https:\/\/\S+$/.test(env) ? env : null;
}

/** Колко срещи е получил всеки клоузър от началото на редуването + кой е последният. */
async function closerCounts(): Promise<{ counts: Map<string, number>; lastId: string | null }> {
  const sb = createServiceClient();
  const { data } = await sb
    .from("contact_activities")
    .select("metadata, occurred_at")
    .eq("activity_type", ASSIGN_TYPE)
    .eq("metadata->>kind", "sales")
    .eq("metadata->>auto", "true")
    .gte("occurred_at", CLOSER_ROTATION_FROM)
    .order("occurred_at", { ascending: false })
    .limit(500);
  const counts = new Map<string, number>();
  let lastId: string | null = null;
  for (const r of (data ?? []) as Array<{ metadata: Record<string, unknown> | null }>) {
    const id = typeof r.metadata?.to_member_id === "string" ? r.metadata.to_member_id : null;
    if (!id) continue;
    if (!lastId) lastId = id;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return { counts, lastId };
}

/**
 * Кой води срещата, която човек от екипа записва от /ekip (правилата: closerForBooking).
 * Връща и списъка с клоузъри, за да не се чете два пъти.
 */
export async function closerForBookingBy(args: {
  contactId: string;
  actorMemberId?: string | null;
  wantedId?: string | null;
  now?: Date;
}): Promise<{ closer: TeamMember | null; closers: TeamMember[]; /** изборът е наложен от „всичко при един клоузър“ — не се прехвърля на свободния друг */ samoPri: boolean }> {
  const closers = await listClosers();
  if (closers.length === 0) return { closer: null, closers, samoPri: false };
  const sb = createServiceClient();
  const { data: c } = await sb.from("contacts").select("owner_id").eq("id", args.contactId).maybeSingle();
  const ownerId = (c as { owner_id: string | null } | null)?.owner_id ?? null;
  if (closers.length === 1) return { closer: closers[0], closers, samoPri: false };
  const samo = samoPriOt(closers, args.now ?? new Date());
  const { counts, lastId } = await closerCounts().catch(() => ({ counts: new Map<string, number>(), lastId: null }));
  const closer = closerForBooking({ closers, ownerId, actorId: args.actorMemberId, wantedId: args.wantedId, counts, lastId, samoPriId: samo?.id ?? null });
  return { closer, closers, samoPri: !!samo && closer?.id === samo.id };
}

/**
 * Картонът → при точно този клоузър (сетърът записа среща за него). Не пипа картон,
 * който вече има водещ. Следата е същата като на автоматичното даване.
 */
export async function assignContactToCloser(args: {
  contactId: string;
  closer: Pick<TeamMember, "id" | "full_name">;
  reason: string;
  byMemberId?: string | null;
  createdBy?: string | null;
}): Promise<boolean> {
  const sb = createServiceClient();
  const { data: c } = await sb.from("contacts").select("owner_id").eq("id", args.contactId).maybeSingle();
  if (!c) return false;
  if (c.owner_id) return c.owner_id === args.closer.id;
  const { error } = await sb.from("contacts").update({ owner_id: args.closer.id }).eq("id", args.contactId).is("owner_id", null);
  if (error) return false;
  await sb.from("contact_activities").insert({
    contact_id: args.contactId,
    activity_type: ASSIGN_TYPE,
    title: `🎯 Среща → ${args.closer.full_name} я води`,
    body: args.reason,
    metadata: { kind: "sales", to_member_id: args.closer.id, to_name: args.closer.full_name, reason: args.reason, auto: true, by_member_id: args.byMemberId ?? null },
    created_by: args.createdBy ?? "система",
  });
  await closerNaBadeshtiSreshti({ contactId: args.contactId, closer: args.closer, by: args.createdBy ?? "система", mode: "samo_bez" });
  return true;
}

/**
 * Клоузърът, замразен в най-близката предстояща жива среща на човека (11.12.2026) —
 * за новия час, който я замества („Записах среща“ при вече записана = преместване).
 * null — няма такава среща или тя е при Ивайло. При грешка — null.
 */
export async function closerNaPredstoyashta(who: { email?: string | null; phone?: string | null }, now: Date = new Date()): Promise<string | null> {
  try {
    if (!who.email && !who.phone) return null;
    const sb = createServiceClient();
    const { data } = await sb
      .from("bookings")
      .select("id, status, scheduled_at, attendee_email, attendee_phone, raw_payload")
      .in("status", [...LIVE_BOOKING_STATUSES])
      .gt("scheduled_at", now.toISOString())
      .order("scheduled_at", { ascending: true })
      .limit(300);
    type Row = BookingLite & { raw_payload: Record<string, unknown> | null };
    for (const r of upcomingOfPerson((data ?? []) as Row[], who, now)) {
      const z = readZamrazenCloser(r.raw_payload);
      if (z !== undefined) return z.id;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Клоузърът на БЪДЕЩИТЕ живи срещи на този картон (raw_payload.closer, 11.12.2026 —
 * „при кой е букнат никога да не изчезва“). Минала среща не се пипа никога.
 *   samo_bez — само срещите без замразен клоузър (картонът току-що е даден на клоузъра:
 *              изборът, направен при записа, остава);
 *   vsichki  — всички бъдещи живи (изричната смяна на водещия от Ивайло).
 * `closer: null` = води Ивайло. Странично действие: никога не хвърля; връща колко срещи е пипнало.
 */
export async function closerNaBadeshtiSreshti(args: {
  contactId: string;
  closer: Pick<TeamMember, "id" | "full_name"> | null;
  by: string;
  mode: "samo_bez" | "vsichki";
  now?: Date;
  /** Тук се добавят пипнатите срещи и кой ги водеше преди — за поканите и известието (15.12.2026). */
  promeneni?: Array<{ id: string; predi: string | null }>;
}): Promise<number> {
  try {
    const now = args.now ?? new Date();
    const sb = createServiceClient();
    const { data: c } = await sb.from("contacts").select("email, phone").eq("id", args.contactId).maybeSingle();
    const who = { email: (c?.email as string | null) ?? null, phone: (c?.phone as string | null) ?? null };
    if (!who.email && !who.phone) return 0;
    const { data } = await sb
      .from("bookings")
      .select("id, status, scheduled_at, attendee_email, attendee_phone, raw_payload")
      .in("status", [...LIVE_BOOKING_STATUSES])
      .gt("scheduled_at", now.toISOString())
      .order("scheduled_at", { ascending: true })
      .limit(300);
    type Row = BookingLite & { raw_payload: Record<string, unknown> | null };
    const rows = upcomingOfPerson((data ?? []) as Row[], who, now);
    let n = 0;
    for (const r of rows) {
      const z = readZamrazenCloser(r.raw_payload);
      if (args.mode === "samo_bez" && z !== undefined) continue;
      if (z !== undefined && (z.id ?? null) === (args.closer?.id ?? null)) continue;
      const { error } = await sb
        .from("bookings")
        .update({ raw_payload: { ...(r.raw_payload ?? {}), closer: zamraziCloser(args.closer, args.by, now) }, updated_at: now.toISOString() })
        .eq("id", r.id)
        // Само докато е бъдеща: ако междувременно е минала, не се пренаписва.
        .gt("scheduled_at", now.toISOString());
      if (!error) {
        n++;
        args.promeneni?.push({ id: r.id, predi: z?.name ?? null });
      }
    }
    return n;
  } catch (e) {
    console.error("[closer] бъдещите срещи:", e instanceof Error ? e.message : e);
    return 0;
  }
}

/**
 * Чия е срещата, преди да е записана: клоузърът (първа среща) или Ивайло
 * (фолоуъп, оферта, картон с друг водещ). Нов човек без картон = първа среща.
 * Записването го пита, за да покани клоузъра в Cal.com още в момента —
 * календарната задача минава чак в 07:30/13:30/18:30.
 */
export async function closerForMeeting(
  contactId: string | null,
  now: Date = new Date(),
  opts?: { /** среща, влязла отвън (календарът, Cal.com) — правилото „всичко при един“ не я мести */ bezSamoPri?: boolean }
): Promise<TeamMember | null> {
  const closers = await listClosers();
  // Докато важи „всичко при един клоузър“ (samo-pri-rules.ts): срещите, които системата раздава
  // (Ели; сайтът и /ekip имат свой избор), са при него, не при първия по ред.
  const samo = opts?.bezSamoPri ? null : samoPriOt(closers, now);
  const closer = samo ?? closers[0] ?? null;
  if (!closer) return null;
  if (!contactId) return closer;
  const sb = createServiceClient();
  const { data: c } = await sb.from("contacts").select("owner_id, stage").eq("id", contactId).maybeSingle();
  if (!c) return closer;
  // Картон с водещ клоузър остава при него (който и от двамата да е); друг водещ → не е за клоузър.
  // Докато важи „всичко при един“ — и човекът на другия клоузър отива при него.
  if (c.owner_id) {
    const own = closers.find((m) => m.id === c.owner_id) ?? null;
    return own && samo ? samo : own;
  }
  // 50/50 (split-rules.ts): лийдът е на Ивайло → срещата е при него, клоузърът не се кани.
  if (await isIvailoSplitLead(contactId)) return null;
  // Само първата среща е за клоузъра (Ивайло, 01.11.2026): фолоуъп → остава при Ивайло.
  // Има ли оферта или среща с Ивайло — човекът е негов (Ивайло, 03.11.2026), клоузърът не го получава.
  const [{ data: prior }, { count: offers }] = await Promise.all([
    sb
      .from("contact_activities")
      .select("activity_type, occurred_at")
      .eq("contact_id", contactId)
      .in("activity_type", ["meeting", ...FOLLOWUP_ACTIVITY_TYPES])
      .limit(50),
    sb.from("offers").select("id", { count: "exact", head: true }).eq("contact_id", contactId),
  ]);
  const first = isFirstMeeting({
    stage: (c as { stage?: string | null }).stage ?? null,
    activities: (prior ?? []) as { activity_type: string; occurred_at: string }[],
    hasOffer: (offers ?? 0) > 0,
  });
  return first ? closer : null;
}

/**
 * Записана среща → картонът отива при клоузъра (contacts.owner_id), за да
 * излезе в неговите „Продажби · моите хора“ с напомнянията и съобщенията за
 * срещата. Не пипа картон, който вече има водещ (Ивайло го е дал на някого
 * нарочно). Оставя същата следа `team_assigned` kind "sales", както бутонът
 * „Кой го води“ — за да се чете еднакво в дневника.
 */
export async function assignMeetingToCloser(args: {
  contactId: string;
  reason: string;
  /** кой записа срещата — ако е самият клоузър, картонът е негов и без избор */
  byMemberId?: string | null;
  createdBy?: string | null;
  /**
   * Срещата е влязла отвън (синхронът на календара, директен Cal.com линк, продиктувана от
   * Ивайло): събитието и Meet линкът са на клоузъра по подразбиране, затова „всичко при един
   * клоузър“ не я мести сама — мести се с „🔁 При друг клоузър“, което оправя и линка.
   */
  bezSamoPri?: boolean;
}): Promise<TeamMember | null> {
  const closer = await closerForMeeting(args.contactId, new Date(), { bezSamoPri: args.bezSamoPri });
  if (!closer) return null;
  const sb = createServiceClient();
  const { data: c } = await sb.from("contacts").select("owner_id").eq("id", args.contactId).maybeSingle();
  if (!c) return null;
  if (c.owner_id) return c.owner_id === closer.id ? closer : null;
  const { error } = await sb.from("contacts").update({ owner_id: closer.id }).eq("id", args.contactId);
  if (error) return null;
  await sb.from("contact_activities").insert({
    contact_id: args.contactId,
    activity_type: ASSIGN_TYPE,
    title: `🎯 Среща → ${closer.full_name} я води`,
    body: args.reason,
    metadata: { kind: "sales", to_member_id: closer.id, to_name: closer.full_name, reason: args.reason, auto: true, by_member_id: args.byMemberId ?? null },
    created_by: args.createdBy ?? "система",
  });
  // Бъдещите срещи на човека, още без клоузър (напр. току-що записаната от Ели или Хермес), стават негови.
  await closerNaBadeshtiSreshti({ contactId: args.contactId, closer, by: args.createdBy ?? "система", mode: "samo_bez" });
  return closer;
}

/**
 * Лийд на Ивайло по 50/50 (тихата следа от routeNewLead), който Ивайло не е
 * дал после на екипа. Ели и записването питат това, за да сложат срещата в
 * НЕГОВИЯ календар. При грешка — false (както досега: срещата е на клоузъра).
 */
export async function isIvailoSplitLead(contactId: string | null | undefined): Promise<boolean> {
  if (!contactId) return false;
  try {
    const sb = createServiceClient();
    const { data } = await sb
      .from("contact_activities")
      .select("metadata, occurred_at")
      .eq("contact_id", contactId)
      .eq("activity_type", ASSIGN_TYPE)
      .order("occurred_at", { ascending: false })
      .limit(50);
    const rows = (data ?? []) as { metadata: Record<string, unknown> | null; occurred_at: string }[];
    const split = rows.find((r) => isSplitToIvailo({ activity_type: ASSIGN_TYPE, metadata: r.metadata }));
    if (!split) return false;
    // „🤝 Дай на екипа“ от Ивайло след това — вече е на екипа.
    return !rows.some(
      (r) => r.occurred_at > split.occurred_at && isManualGive({ activity_type: ASSIGN_TYPE, metadata: r.metadata })
    );
  } catch {
    return false;
  }
}
