import "server-only";
import { afiliatEtiketi } from "./afiliat-izvori";
import { createServiceClient } from "@/lib/supabase/service";
import { loadProduktAktivnosti } from "@/lib/leads/produkt-db";
import { produktZaLiid, signaliOtAktivnosti, type Produkt } from "@/lib/leads/produkt";
import { DEMO_REGISTAR, demoUrl, lichniPatishta, type DemoZapis } from "@/lib/demo/registar";
import { demoStatus, type DemoAktRed, type DemoStatus } from "@/lib/demo/demo-status-rules";
import { bookedByOf } from "./kalendar";
import { phoneKey9 } from "./manager-rules";
import { listMembers } from "./repository";
import { closerNaSreshta } from "./sreshta-closer-rules";
import { readMeetingNotes } from "./sreshta-belezhki";
import { CLOSER_MEETING_MINUTES } from "./closer-calendar-rules";
import { sourceLabel } from "./liidove-rules";
import { izklyucheniyaNaEkipa } from "./za-ekipa";
import { loadBukval, PRAZEN_BUKVAL } from "./bukval";
import { drugBukval } from "./bukval-rules";
import { bukerNaSreshta } from "./sreshti-filtar-rules";
import { chetiZatvoren, eWonAkt, wonMetaBezPari, wonZaglavieBezPari, type ZatvorenPanel } from "./zatvoren-rules";
import { aktVidimZa, kartonVidimZa, lichnoDemoAkt, PARI_TIPOVE, sreshtaVidimaZa, type KartonAkt, type KartonSreshta, type KartonViewer } from "./karton-rules";

/**
 * Четенето за картона на лийда (/ekip/liid/[id], 15.12.2026): човекът, откъде е дошъл,
 * чий е, всичките му записи от началото (по страници — ?n=), всичките му срещи (по телефона —
 * последните 9 цифри — или имейла, както навсякъде в /ekip) и личните му демота.
 */

export interface KartonDemo {
  path: string;
  url: string;
  tema: string;
  targovec: string | null;
  data: string | null;
  status: DemoStatus;
}

export interface Karton {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  company: string | null;
  business: string | null;
  stage: string | null;
  produkt: Produkt | null;
  source: string;
  sourceRaw: string | null;
  createdAt: string;
  owner: string | null;
  /** собственикът на картона (id) — кой може да го затвори от тук (същото като canTouchContact) */
  ownerId: string | null;
  setter: string | null;
  nextFollowup: string | null;
  dealValue: number | null;
  akt: KartonAkt[];
  /** общо записи в картона (за „покажи още“) — преди филтъра за парите */
  aktObshto: number;
  /** колко от тях вижда този зрител (без парите без право и личните демота на Ивайло) — „N записа“ */
  aktVidimi: number;
  sreshti: KartonSreshta[];
  demota: KartonDemo[];
  /** кой букна лийда — човекът от екипа, записал първата му среща (18.12.2026, Сезер); null — няма такъв */
  bukval: string | null;
  /** „✅ ЗАТВОРЕН“ — последната „🏆 Спечелен“, само когато картонът е на етап won; сумите — само с право за пари */
  zatvoren: ZatvorenPanel | null;
}

type Sb = ReturnType<typeof createServiceClient>;

/**
 * Кандидатите по телефон (последните 9 цифри, с каквото и да е между тях — интервали, тирета)
 * или имейл: само редовете, които МОЖЕ да съвпадат; точното сравнение остава при викащия.
 */
async function kandidati<T>(sb: Sb, tabl: "bookings" | "contacts", pola: string, telPole: string, mailPole: string, p: string | null, e: string): Promise<T[]> {
  const zayavki = [];
  if (p) zayavki.push(sb.from(tabl).select(pola).ilike(telPole, `%${p.split("").join("%")}%`).limit(1000));
  if (e) zayavki.push(sb.from(tabl).select(pola).ilike(mailPole, `%${e}%`).limit(1000));
  const res = await Promise.all(zayavki);
  const out = new Map<string, T>();
  for (const r of res) {
    if (r.error) console.error(`[karton] ${tabl}:`, r.error.message);
    for (const x of (r.data ?? []) as unknown as Array<T & { id: string }>) out.set(x.id, x);
  }
  return [...out.values()];
}

/** Срещите на човека — по телефона (последните 9 цифри) или имейла; преместените (moved_to) отпадат. */
async function sreshtiNa(sb: Sb, phone: string | null, email: string | null): Promise<Array<{ id: string; scheduled_at: string; status: string | null; duration_minutes: number | null; meeting_url: string | null; recording_url: string | null; raw_payload: unknown }>> {
  const p = phoneKey9(phone);
  const eSurov = (email ?? "").trim().toLowerCase();
  // Служебният имейл на ръчните лийдове не е човек: по него срещи не се търсят.
  const e = eSurov === "bez-imeil@promarketing.pw" ? "" : eSurov;
  if (!p && !e) return [];
  // Само кандидатите за този човек (не всички срещи), после същото точно сравнение като досега.
  const rows = await kandidati<{ id: string; attendee_phone: string | null; attendee_email: string | null }>(sb, "bookings", "id, attendee_phone, attendee_email", "attendee_phone", "attendee_email", p, e);
  const ids = rows.filter((b) => (p && phoneKey9(b.attendee_phone) === p) || (e && (b.attendee_email ?? "").trim().toLowerCase() === e)).map((b) => b.id);
  if (ids.length === 0) return [];
  const { data } = await sb
    .from("bookings")
    .select("id, scheduled_at, status, duration_minutes, meeting_url, recording_url, raw_payload")
    .in("id", ids.slice(0, 200))
    .order("scheduled_at", { ascending: false });
  return (data ?? []) as Awaited<ReturnType<typeof sreshtiNa>>;
}

/** Картонът — или null, ако го няма или гледащият не бива да го вижда (личните на Ивайло). */
export async function loadKarton(id: string, viewer: KartonViewer, limit: number): Promise<Karton | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const sb = createServiceClient();
  const { data: c } = await sb
    .from("contacts")
    .select("id, full_name, phone, email, company, business, stage, source, source_ref, created_at, owner_id, routed_to, next_followup_at, deal_value_eur")
    .eq("id", id)
    .maybeSingle();
  if (!c) return null;
  const k = c as {
    id: string;
    full_name: string | null;
    phone: string | null;
    email: string | null;
    company: string | null;
    business: string | null;
    stage: string | null;
    source: string | null;
    source_ref: string | null;
    created_at: string;
    owner_id: string | null;
    routed_to: string | null;
    next_followup_at: string | null;
    deal_value_eur: number | null;
  };
  // Личен контакт на Ивайло — не за екипа; рекламните, внесени от Хермес, са (17.12.2026, za-ekipa.ts).
  if (!kartonVidimZa(k.source, viewer) && !(await izklyucheniyaNaEkipa(sb)).has(k.id)) return null;
  // Личните демота на Ивайло (`lichno` в регистъра): екипът не ги вижда — нито в „Демота“, нито в историята.
  const lichni = lichniPatishta();
  const member = viewer.kind === "member";

  const [members, akt, demoAkt, bookings, ad, produktAkt, pariBroi, wonAkt] = await Promise.all([
    listMembers(),
    sb
      .from("contact_activities")
      .select("id, activity_type, title, body, occurred_at, created_by, metadata", { count: "exact" })
      .eq("contact_id", id)
      .order("occurred_at", { ascending: false })
      .order("id", { ascending: true })
      .range(0, limit - 1),
    sb
      .from("contact_activities")
      .select("activity_type, occurred_at, created_by, metadata")
      .eq("contact_id", id)
      .in("activity_type", ["demo_created", "demo_sent", "demo_view"])
      .order("occurred_at", { ascending: false })
      .limit(500),
    sreshtiNa(sb, k.phone, k.email),
    k.source === "meta_lead" && k.source_ref
      ? sb.from("meta_leads").select("campaign_name, ad_name, form_name").eq("meta_lead_id", k.source_ref).maybeSingle()
      : Promise.resolve({ data: null }),
    loadProduktAktivnosti(sb, [id]).catch(() => new Map()),
    // За „N записа“: колко записа с пари не вижда (само член без право за пари).
    member && !viewer.pari
      ? sb.from("contact_activities").select("id", { count: "exact", head: true }).eq("contact_id", id).in("activity_type", [...PARI_TIPOVE])
      : Promise.resolve({ count: 0 }),
    // ✅ ЗАТВОРЕН: последната „🏆 Спечелен“ (salesAction „won“) — с начина на плащане.
    k.stage === "won"
      ? sb
          .from("contact_activities")
          .select("occurred_at, created_by, metadata")
          .eq("contact_id", id)
          .eq("activity_type", "stage_change")
          .eq("metadata->>to", "won")
          .order("occurred_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const bukvalIdx = await loadBukval(sb, members).catch(() => PRAZEN_BUKVAL);

  const byId = new Map(members.map((m) => [m.id, m]));
  const ekipIds = new Set(members.map((m) => m.id));
  const owner = k.owner_id ? byId.get(k.owner_id) ?? null : null;

  type AktRed = { id: string; activity_type: string; title: string | null; body: string | null; occurred_at: string; created_by: string | null; metadata: Record<string, unknown> | null };
  const vidiPari = viewer.kind === "owner" || viewer.pari;
  const vsichkiAkt: KartonAkt[] = ((akt.data ?? []) as AktRed[]).map((a) => {
    // „🏆 Спечелен · услуга · 1500 € · разсрочено: депозит …“ — без право за пари само „🏆 Спечелен · услуга“.
    const skrii = !vidiPari && eWonAkt({ activity_type: a.activity_type, metadata: a.metadata });
    return {
      id: a.id,
      type: a.activity_type,
      title: skrii ? wonZaglavieBezPari(a.title) : a.title,
      body: a.body,
      at: a.occurred_at,
      by: a.created_by,
      metadata: skrii ? wonMetaBezPari(a.metadata) : a.metadata,
    };
  });
  const pokazani = vsichkiAkt.filter((a) => aktVidimZa(a, viewer, lichni));
  const obshto = akt.count ?? vsichkiAkt.length;
  const demoRedove = (demoAkt.data ?? []) as DemoAktRed[];
  const skritiDemo = member ? demoRedove.filter((a) => lichnoDemoAkt({ type: a.activity_type, metadata: a.metadata ?? null }, lichni)).length : 0;
  const aktVidimi = viewer.kind === "owner" ? obshto : Math.max(0, obshto - (pariBroi.count ?? 0) - skritiDemo);
  // Скъсана линия („покажи още“): срещите по-стари от последния показан запис чакат следващата страница.
  const granica = obshto > vsichkiAkt.length ? vsichkiAkt[vsichkiAkt.length - 1]?.at ?? null : null;

  const sreshti: KartonSreshta[] = bookings
    .filter((b) => !(b.raw_payload && typeof b.raw_payload === "object" && (b.raw_payload as Record<string, unknown>).moved_to))
    .map((b) => {
      const cl = closerNaSreshta(b.raw_payload, owner, byId);
      const raw = b.raw_payload && typeof b.raw_payload === "object" ? (b.raw_payload as Record<string, unknown>) : null;
      const bi = bukvalIdx.zaSreshta(b.id);
      const drug = drugBukval(bukerNaSreshta(raw, null, members), bi?.liid ?? null);
      return {
        id: b.id,
        at: b.scheduled_at,
        status: String(b.status ?? ""),
        minutes: b.duration_minutes && b.duration_minutes > 0 ? b.duration_minutes : CLOSER_MEETING_MINUTES,
        closerId: cl.closerId,
        closer: cl.closer,
        bookedBy: bookedByOf(b.raw_payload),
        bukval: drug?.ime ?? null,
        poredna: bi?.poredna ?? null,
        recording: b.recording_url,
        meetUrl: b.meeting_url,
        notes: readMeetingNotes(b.raw_payload),
      };
    })
    .filter((s) => sreshtaVidimaZa(s, viewer, ekipIds))
    .filter((s) => !granica || s.at >= granica);

  // 🎁 Демотата: от регистъра + всяко демо, записано в картона (и такова, което не е в регистъра).
  const zapisi = new Map<string, Pick<DemoZapis, "path" | "contactId" | "tema" | "targovec" | "data">>();
  for (const z of DEMO_REGISTAR) if (z.contactId === id && (viewer.kind === "owner" || !z.lichno)) zapisi.set(z.path, z);
  for (const a of demoRedove) {
    const m = a.metadata ?? {};
    const path = typeof m.demo_path === "string" ? m.demo_path : null;
    if (!path || zapisi.has(path) || (a.activity_type !== "demo_created" && a.activity_type !== "demo_sent")) continue;
    if (member && lichni.has(path)) continue;
    zapisi.set(path, { path, contactId: id, tema: typeof m.tema === "string" ? m.tema : path, targovec: typeof m.targovec === "string" ? m.targovec : null, data: a.occurred_at.slice(0, 10) });
  }
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw").replace(/\/$/, "");
  const demota: KartonDemo[] = [...zapisi.values()].map((z) => ({
    path: z.path,
    url: demoUrl({ path: z.path, contactId: id }, site),
    tema: z.tema,
    targovec: z.targovec,
    data: z.data,
    status: demoStatus(z, demoRedove),
  }));

  const w = (wonAkt.data ?? null) as { occurred_at: string; created_by: string | null; metadata: Record<string, unknown> | null } | null;
  const pari = viewer.kind === "owner" || viewer.pari;
  let zatvoren: ZatvorenPanel | null = null;
  if (k.stage === "won") {
    const z = chetiZatvoren({ at: w?.occurred_at ?? null, by: w?.created_by ?? null, metadata: w?.metadata ?? null });
    zatvoren = pari ? z : { ...z, suma: null, depozit: null, ostatak: null };
  }

  const afiliati = await afiliatEtiketi(sb, [k]);
  const adRow = (ad.data ?? null) as { campaign_name: string | null; ad_name: string | null; form_name: string | null } | null;
  return {
    id: k.id,
    name: (k.full_name ?? "").trim() || k.company?.trim() || k.phone || "Без име",
    phone: k.phone,
    email: k.email,
    company: k.company,
    business: k.business,
    stage: k.stage,
    produkt: produktZaLiid({ source: k.source, company: k.company, business: k.business, ...signaliOtAktivnosti(produktAkt.get(id) ?? []) }),
    source: sourceLabel(k.source, adRow ? { campaign: adRow.campaign_name, ad: adRow.ad_name, form: adRow.form_name } : null, k.source_ref, k.source_ref ? afiliati.get(k.source_ref) : null),
    sourceRaw: k.source,
    createdAt: k.created_at,
    owner: owner?.full_name ?? null,
    ownerId: k.owner_id,
    setter: k.routed_to ? byId.get(k.routed_to)?.full_name ?? null : null,
    nextFollowup: k.next_followup_at,
    dealValue: viewer.kind === "owner" || viewer.pari ? k.deal_value_eur : null,
    akt: pokazani,
    aktObshto: obshto,
    aktVidimi,
    sreshti,
    demota,
    bukval: bukvalIdx.zaChovek(k.email, k.phone)?.ime ?? null,
    zatvoren,
  };
}

/** Картонът зад една среща — по телефона (последните 9 цифри) или имейла; null — няма такъв. */
export async function kartonZaSreshta(bookingId: string): Promise<{ contactId: string | null; ownerId?: string | null; booking: { id: string; name: string; phone: string | null; email: string | null; at: string; status: string; business: string | null; raw_payload: unknown; recording: string | null } | null }> {
  if (!/^[0-9a-f-]{36}$/i.test(bookingId)) return { contactId: null, booking: null };
  const sb = createServiceClient();
  const { data } = await sb
    .from("bookings")
    .select("id, attendee_name, attendee_phone, attendee_email, scheduled_at, status, business, raw_payload, recording_url")
    .eq("id", bookingId)
    .maybeSingle();
  if (!data) return { contactId: null, booking: null };
  const b = data as { id: string; attendee_name: string | null; attendee_phone: string | null; attendee_email: string | null; scheduled_at: string; status: string | null; business: string | null; raw_payload: unknown; recording_url: string | null };
  const booking = {
    id: b.id,
    name: (b.attendee_name ?? "").trim() || "Без име",
    phone: b.attendee_phone,
    email: b.attendee_email,
    at: b.scheduled_at,
    status: String(b.status ?? ""),
    business: b.business,
    raw_payload: b.raw_payload,
    recording: b.recording_url,
  };
  const p = phoneKey9(b.attendee_phone);
  const e = (b.attendee_email ?? "").trim().toLowerCase();
  // Само кандидатите (не всички картони), после същото точно сравнение като досега.
  const rows = await kandidati<{ id: string; phone: string | null; email: string | null; owner_id: string | null }>(sb, "contacts", "id, phone, email, owner_id", "phone", "email", p, e === "bez-imeil@promarketing.pw" ? "" : e);
  // Печели картонът със собственик (както в sreshta-kontakt.ts), после по телефон, после по имейл.
  const hits = rows.filter((c) => (p && phoneKey9(c.phone) === p) || (e && e !== "bez-imeil@promarketing.pw" && (c.email ?? "").trim().toLowerCase() === e));
  hits.sort((x, y) => Number(!!y.owner_id) - Number(!!x.owner_id) || Number(!!(p && phoneKey9(y.phone) === p)) - Number(!!(p && phoneKey9(x.phone) === p)));
  return { contactId: hits[0]?.id ?? null, ownerId: hits[0]?.owner_id ?? null, booking };
}
