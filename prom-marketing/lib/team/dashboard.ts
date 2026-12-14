import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import { produktZaKontakti } from "@/lib/leads/produkt-db";
import { listMembers } from "./repository";
import { nachaloNaBiznesa } from "./nachalo";
import { loadOwnedKontakti, sreshtaInfo } from "./sreshta-kontakt";
import { outcomesByBooking } from "./izhodi-rules";
import { napredakOutcome } from "./prospects-rules";
import { seesMoneyOf, type Viewer } from "./manager-rules";
import { OWNER_REF, type NapredakActivity } from "./napredak-rules";
import { bukerNaSreshta, izhodNaSreshta, setterDqSreshti, vidimaZa } from "./sreshti-filtar-rules";
import {
  buildDashboard,
  dashPeriod,
  proizhodOtIzvor,
  type DashLiidVhod,
  type DashOfertaVhod,
  type DashSdelkaVhod,
  type DashSreshtaVhod,
  type DashVhod,
} from "./dashboard-rules";
import { DASH_GRUPIRANE, type Dashboard, type DashChovek, type DashGrupirane, type DashPeriod } from "./dashboard-types";
import type { TeamMember } from "./types";

/**
 * „Табло“ (/ekip/dashboard) — четенето от базата. Правилата са в dashboard-rules.ts;
 * тук само се събира материалът — същият, който вече пишат бутоните в CRM-а:
 * обажданията (contact_activities + студените prospect_calls, точно като „Напредък“),
 * срещите (bookings — кой е букнал, кой води, как е минала, като „💜 Срещите“),
 * лийдовете (contacts, филтърът на „Всички лийдове“), офертите и сделките.
 *
 * ⚠️ PostgREST реже тихо на 1 000 реда → всичко с много редове минава през allRows.
 */

const DAY = 86_400_000;
/** Колко назад поне се чете — за да се познае follow-up (обаждане към вече търсен човек). */
const ISTORIA_DNI = 35;
/** id-та в един `.in()` — дълъг списък чупи адреса (като в sreshti-filtar.ts) */
const NA_ZAYAVKA = 150;
/** Личните контакти на Ивайло не са лийдове — същият филтър като lib/team/liidove.ts. */
const EXCLUDED_SOURCES = "(hermes,manual)";
const AKT_TIPOVE = ["call", "meeting", "meeting_outcome"];

export interface LoadDashboardArgs {
  viewer: Viewer;
  p?: string | null;
  ot?: string | null;
  do?: string | null;
  kto?: string | null;
  gr?: string | null;
  now?: Date;
}

type AktRed = NapredakActivity & { id: string };
type BookingRow = {
  id: string;
  attendee_name?: string | null;
  attendee_phone: string | null;
  attendee_email: string | null;
  scheduled_at: string;
  created_at: string;
  status: string | null;
  cal_booking_id: string | null;
  raw_payload: Record<string, unknown> | null;
};
type LiidRed = { id: string; created_at: string; source: string | null; company: string | null; business: string | null; full_name?: string | null };
type SdelkaRed = {
  id: string;
  contact_id: string;
  activity_type: string;
  occurred_at: string;
  created_by: string | null;
  title: string | null;
  metadata: Record<string, unknown> | null;
};

function parcheta<T>(list: readonly T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += NA_ZAYAVKA) out.push(list.slice(i, i + NA_ZAYAVKA));
  return out;
}

/**
 * Преминаване към „спечелен“. /ekip/prodazhbi пише metadata.to = "won"; /admin пише
 * само заглавие „Статус: x → won“ без metadata — затова и заглавието.
 */
function eWon(r: Pick<SdelkaRed, "title" | "metadata">): boolean {
  const to = r.metadata?.to;
  if (typeof to === "string" && to) return to === "won";
  return /→\s*won\s*$/.test(r.title ?? "");
}

/**
 * От кога се чете за даден период — точно както таблото го е чело винаги:
 * предишният период, „По дни“ (14 дни при кратък период) и поне 35 дни история за follow-up.
 * Изнесено (11.12.2026) за „Отчет EOD“ — същият период дава същите числа.
 */
export function dashGranici(period: DashPeriod, now: Date): { loadFrom: string; leadFrom: string } {
  // „По дни“ при кратък период показва 14 дни назад — и тях трябва да ги има.
  const covStart = period.sega.dni >= 7 ? Date.parse(period.sega.from) : Date.parse(period.sega.toEnd) - 14 * DAY;
  const prediFrom = Date.parse(period.predi.from);
  return {
    loadFrom: new Date(Math.min(prediFrom, covStart, now.getTime() - ISTORIA_DNI * DAY)).toISOString(),
    leadFrom: new Date(Math.min(prediFrom, covStart)).toISOString(),
  };
}

/** Материалът на таблото: входът за buildDashboard + кой чии пари вижда. */
export interface DashMaterial {
  vhod: DashVhod;
  vizhdaPari: (c: DashChovek) => boolean;
  members: TeamMember[];
}

export async function loadDashboard(a: LoadDashboardArgs): Promise<Dashboard> {
  const now = a.now ?? new Date();
  // „От началото“ (15.12.2026): първият запис в базата — при „От началото“ и при свой период (долната граница на ?ot=).
  const nachalo = a.p === "vsichko" || (a.ot && a.do) ? await nachaloNaBiznesa() : null;
  const period = dashPeriod({ p: a.p, ot: a.ot, do: a.do, now, nachalo });
  const { loadFrom, leadFrom } = dashGranici(period, now);
  const { vhod, vizhdaPari } = await loadDashMaterial({ viewer: a.viewer, loadFrom, leadFrom, now });
  return buildDashboard(vhod, {
    period,
    now,
    kto: a.kto ?? null,
    // Само изричното и валидно ?gr=; иначе правилата решават по покритите дни.
    grupirane: (DASH_GRUPIRANE as readonly string[]).includes(a.gr ?? "") ? (a.gr as DashGrupirane) : null,
    vizhdaPari,
  });
}

/**
 * Четенето от базата (обажданията, срещите, лийдовете, офертите, сделките) от `loadFrom` нататък.
 * Общо за „Табло“ и „Отчет EOD“ — едно четене, едни правила, едни числа.
 */
export async function loadDashMaterial(a: { viewer: Viewer; loadFrom: string; leadFrom: string; now: Date }): Promise<DashMaterial> {
  const { loadFrom, leadFrom, now } = a;
  const sb = createServiceClient();
  const pobPoCreated = (tip: string, select: string) =>
    allRows<SdelkaRed>((from, to) =>
      sb
        .from("contact_activities")
        .select(select)
        .eq("activity_type", tip)
        .gte("occurred_at", loadFrom)
        .order("occurred_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to) as unknown as PromiseLike<{ data: SdelkaRed[] | null; error: { message: string } | null }>
    );

  const [members, acts, cold, bookings, index, leads, stageRes, offerRes] = await Promise.all([
    listMembers(),
    // Без горна граница нарочно: срещата, записана днес за утре, стои с утрешна дата —
    // моментът на работата е actedAt (като в „Напредък“).
    allRows<AktRed>((from, to) =>
      sb
        .from("contact_activities")
        .select("id, contact_id, activity_type, occurred_at, created_at, created_by, metadata")
        .in("activity_type", AKT_TIPOVE)
        .gte("occurred_at", loadFrom)
        .order("occurred_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to)
    ),
    // Студените обаждания без картон — същото като loadPool в napredak.ts.
    allRows<{ id: string; prospect_id: string; outcome: string; caller: string; created_at: string }>((from, to) =>
      sb
        .from("prospect_calls")
        .select("id, prospect_id, outcome, caller, created_at")
        .in("outcome", ["no_answer", "callback", "not_interested", "bad_number"])
        .gte("created_at", loadFrom)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to)
    ),
    // Записаните в периода И тези с час в периода.
    allRows<BookingRow>((from, to) =>
      sb
        .from("bookings")
        .select("id, attendee_name, attendee_phone, attendee_email, scheduled_at, created_at, status, cal_booking_id, raw_payload")
        .or(`created_at.gte.${loadFrom},scheduled_at.gte.${loadFrom}`)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to)
    ),
    loadOwnedKontakti(sb, { all: true }),
    allRows<LiidRed>((from, to) =>
      sb
        .from("contacts")
        .select("id, created_at, source, company, business, full_name")
        .not("source", "in", EXCLUDED_SOURCES)
        .gte("created_at", leadFrom)
        .lte("created_at", now.toISOString())
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to)
    ),
    pobPoCreated("stage_change", "id, contact_id, activity_type, occurred_at, created_by, title, metadata"),
    pobPoCreated("offer_sent", "id, contact_id, activity_type, occurred_at, created_by, title, metadata"),
  ]);
  if (acts.error) console.error("[dashboard] активностите:", acts.error);
  if (cold.error) console.error("[dashboard] студените обаждания:", cold.error);
  if (bookings.error) console.error("[dashboard] срещите:", bookings.error);
  if (leads.error) console.error("[dashboard] лийдовете:", leads.error);
  if (stageRes.error) console.error("[dashboard] сделките:", stageRes.error);
  if (offerRes.error) console.error("[dashboard] офертите:", offerRes.error);

  // ── Хората ──
  const hora: DashChovek[] = [
    { key: OWNER_REF.key, name: OWNER_REF.name, role: "owner", memberId: null, active: true },
    ...members.map((m) => ({ key: m.slug, name: m.full_name, role: m.role, memberId: m.id, active: m.active })),
  ];
  const memberById = new Map(members.map((m) => [m.id, m]));
  const memberBySlug = new Map(members.map((m) => [m.slug, m]));
  const memberByName = new Map(members.map((m) => [m.full_name.trim().toLowerCase(), m]));
  const teamNames = members.map((m) => m.full_name);

  // ── Обажданията ──
  const coldCalls: NapredakActivity[] = cold.rows.map((r) => ({
    contact_id: `prospect:${r.prospect_id}`,
    activity_type: "call",
    occurred_at: r.created_at,
    created_at: r.created_at,
    created_by: r.caller,
    metadata: { outcome: napredakOutcome(r.outcome), team: true, cold: true },
  }));
  const aktivnosti = [...(acts.rows as NapredakActivity[]), ...coldCalls].sort((x, y) => x.occurred_at.localeCompare(y.occurred_at));

  // ── Сделките: първото „→ won“ на човек в прозореца, без спечелените преди него ──
  const parviWon = new Map<string, SdelkaRed>();
  for (const r of stageRes.rows) if (eWon(r) && !parviWon.has(r.contact_id)) parviWon.set(r.contact_id, r);
  const oferti = offerRes.rows;
  const kontaktIds = [...new Set([...parviWon.keys(), ...oferti.map((o) => o.contact_id)])];

  const bookingRows = bookings.rows;
  const [info, staroWon, kontaktiPari, produkti] = await Promise.all([
    sreshtaInfo(
      sb,
      bookingRows.map((b) => ({ id: b.id, phone: b.attendee_phone, email: b.attendee_email, raw_payload: b.raw_payload })),
      { index, members }
    ),
    // Спечелен и преди loadFrom → това не е нова сделка, а повторно отбелязване.
    Promise.all(
      parcheta([...parviWon.keys()]).map((chunk) =>
        allRows<Pick<SdelkaRed, "id" | "contact_id" | "title" | "metadata">>((from, to) =>
          sb
            .from("contact_activities")
            .select("id, contact_id, title, metadata")
            .eq("activity_type", "stage_change")
            .in("contact_id", chunk)
            .lt("occurred_at", loadFrom)
            .order("id", { ascending: true })
            .range(from, to)
        )
      )
    ),
    Promise.all(
      parcheta(kontaktIds).map((chunk) =>
        allRows<{ id: string; deal_value_eur: number | null; owner_id: string | null }>((from, to) =>
          sb.from("contacts").select("id, deal_value_eur, owner_id").in("id", chunk).order("id", { ascending: true }).range(from, to)
        )
      )
    ),
    produktZaKontakti(sb, leads.rows),
  ]);

  const veche = new Set<string>();
  for (const p of staroWon) {
    if (p.error) console.error("[dashboard] старите сделки:", p.error);
    for (const r of p.rows) if (eWon(r)) veche.add(r.contact_id);
  }
  const kontakt = new Map<string, { deal_value_eur: number | null; owner_id: string | null }>();
  for (const p of kontaktiPari) {
    if (p.error) console.error("[dashboard] картоните на сделките:", p.error);
    for (const r of p.rows) kontakt.set(r.id, r);
  }

  /** Чия е сделката/офертата: изричният човек → подписът → собственикът на картона → Ивайло. */
  const chiya = (r: SdelkaRed): string => {
    const id = r.metadata?.team_member_id;
    if (typeof id === "string") {
      const m = memberById.get(id);
      if (m) return m.slug;
    }
    const byName = memberByName.get((r.created_by ?? "").trim().toLowerCase());
    if (byName) return byName.slug;
    const owner = kontakt.get(r.contact_id)?.owner_id;
    const m = owner ? memberById.get(owner) : undefined;
    return m?.slug ?? OWNER_REF.key;
  };

  const sdelki: DashSdelkaVhod[] = [];
  for (const r of parviWon.values()) {
    if (veche.has(r.contact_id)) continue;
    const amt = r.metadata?.amount;
    const amount = typeof amt === "number" && Number.isFinite(amt) ? amt : kontakt.get(r.contact_id)?.deal_value_eur ?? null;
    sdelki.push({ at: r.occurred_at, contactId: r.contact_id, personKey: chiya(r), amount: amount === null ? null : Number(amount) });
  }
  const ofertiVhod: DashOfertaVhod[] = oferti.map((r) => ({ at: r.occurred_at, contactId: r.contact_id, personKey: chiya(r) }));

  // ── Срещите ──
  const izhodOtAkt = outcomesByBooking(acts.rows);
  const setterDq = setterDqSreshti(acts.rows);
  const member = a.viewer.kind === "member";
  const sreshti: DashSreshtaVhod[] = [];
  for (const b of bookingRows) {
    const raw = b.raw_payload ?? {};
    const k = index.find(b.attendee_phone, b.attendee_email);
    const i = info.get(b.id);
    const buker = bukerNaSreshta(raw, b.cal_booking_id, members);
    // Личните срещи на Ивайло остават негови — като в „💜 Срещите“.
    if (member && !vidimaZa({ closerId: i?.closerId ?? null, buker }, "member")) continue;
    const status = String(b.status ?? "");
    const proizhod = k
      ? proizhodOtIzvor(k.source)
      : buker.vid === "eli"
        ? "eli"
        : raw.source === "tombola"
          ? "uebinar"
          : "drugo";
    sreshti.push({
      id: b.id,
      createdAt: b.created_at,
      scheduledAt: b.scheduled_at,
      moved: !!raw.moved_to,
      status,
      izhod: izhodNaSreshta({ status, rawOutcome: raw.outcome, aktIzhod: izhodOtAkt.get(b.id) ?? null, setterDq: setterDq.has(b.id), stage: k?.stage ?? null }),
      buker,
      closerKey: i?.closerId ? memberById.get(i.closerId)?.slug ?? null : null,
      produkt: i?.produkt ?? null,
      proizhod,
      // За списъка „Откъде идва числото“ (15.12.2026) — не влизат в числата.
      kontaktId: k?.id ?? null,
      ime: b.attendee_name ?? null,
    });
  }

  // ── Лийдовете ──
  const liidove: DashLiidVhod[] = leads.rows.map((l) => ({
    id: l.id,
    createdAt: l.created_at,
    produkt: produkti.get(l.id) ?? null,
    proizhod: proizhodOtIzvor(l.source),
    ime: l.full_name ?? null,
    izvor: l.source,
  }));

  const viewer = a.viewer;
  const vizhdaPari = (c: DashChovek): boolean => {
    if (viewer.kind === "owner") return true;
    if (c.key === OWNER_REF.key) return false;
    const m: TeamMember | undefined = memberBySlug.get(c.key);
    return !!m && seesMoneyOf(viewer, m);
  };

  return { vhod: { hora, aktivnosti, teamNames, sreshti, liidove, sdelki, oferti: ofertiVhod }, vizhdaPari, members };
}
