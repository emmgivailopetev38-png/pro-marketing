import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import {
  GLEDANE_OUTCOME,
  ISHODI,
  LIMITI,
  chist,
  chistiVidea,
  isLeadStatus,
  isValidCode,
  isValidSlug,
  isValidToken,
  newCode,
  SITE,
  statusSled,
  zapishiGledane,
  type Ishod,
  type LeadStatus,
} from "./rules";
import { normalizeResearch } from "./ai-firmi";
import type { PartnerActivity, PartnerDemo, PartnerLead, PartnerMessage, PartnerPortalData, PartnerRow, PartnerShowcase } from "./types";

/**
 * Партньорите — достъпът до базата (service role, само от сървъра).
 * ⛔ Всяка заявка за фирма, активност, линк или съобщение е вързана с
 * partner_id на партньора от токена — партньорът никога не вижда чуждо.
 */

const PARTNER_COLS = "id, slug, full_name, phone, email, city, enabled, notes, views, last_seen_at, vitrina_views, vitrina_last_viewed_at, created_at";
const LEAD_COLS = "id, company, person, phone, email, city, industry, need, status, next_step_at, deal_value_eur, created_at, updated_at, source, score, batch_date, research";
const ACT_COLS = "id, lead_id, kind, outcome, body, meta, created_at";
const SHOW_COLS = "id, lead_id, code, title, video_ids, views, last_viewed_at, created_at";
const MSG_COLS = "id, from_owner, body, created_at, read_at";
const DEMO_COLS = "id, lead_id, vid, status, zadanie, belezhka, saobshtenie_klient, tema, vzeta_at, created_at, demo_path";

type R<T = null> = { ok: true; data: T } | { ok: false; error: string };

export async function partnerByToken(token: string): Promise<PartnerRow | null> {
  if (!isValidToken(token)) return null;
  const { data } = await createServiceClient().from("partners").select(PARTNER_COLS).eq("token", token).maybeSingle();
  const p = data as PartnerRow | null;
  return p && p.enabled ? p : null;
}

export async function partnerBySlug(slug: string): Promise<PartnerRow | null> {
  if (!isValidSlug(slug)) return null;
  const { data } = await createServiceClient().from("partners").select(PARTNER_COLS).eq("slug", slug).maybeSingle();
  const p = data as PartnerRow | null;
  return p && p.enabled ? p : null;
}

export async function loadPartnerData(partner: PartnerRow): Promise<PartnerPortalData> {
  const sb = createServiceClient();
  const [moi, aiNovi, acts, shows, msgs, demo] = await Promise.all([
    // (а) всичко без новите AI фирми — те идват по 50 на ден и иначе биха изрязали нейните
    sb.from("partner_leads").select(LEAD_COLS).eq("partner_id", partner.id).or("source.neq.ai,status.neq.new").order("updated_at", { ascending: false }).limit(500),
    // (б) новите AI фирми: най-новият ден, после най-високият шанс
    sb
      .from("partner_leads")
      .select(LEAD_COLS)
      .eq("partner_id", partner.id)
      .eq("source", "ai")
      .eq("status", "new")
      .order("batch_date", { ascending: false, nullsFirst: false })
      .order("score", { ascending: false, nullsFirst: false })
      .limit(400),
    sb.from("partner_activities").select(ACT_COLS).eq("partner_id", partner.id).order("created_at", { ascending: false }).limit(500),
    sb.from("partner_showcases").select(SHOW_COLS).eq("partner_id", partner.id).order("created_at", { ascending: false }).limit(200),
    sb.from("partner_messages").select(MSG_COLS).eq("partner_id", partner.id).order("created_at", { ascending: true }).limit(300),
    sb.from("partner_demo_zayavki").select(DEMO_COLS).eq("partner_id", partner.id).order("created_at", { ascending: false }).limit(200),
  ]);
  const showcases = (shows.data ?? []) as PartnerShowcase[];
  // Кодът ?k= на фирмата — най-старата ѝ витрина (същата, по която се правят линковете).
  const kodNa = (leadId: string) => showcases.filter((s) => s.lead_id === leadId).at(-1)?.code ?? null;
  return {
    partner: { full_name: partner.full_name, slug: partner.slug, vitrina_views: partner.vitrina_views, vitrina_last_viewed_at: partner.vitrina_last_viewed_at },
    leads: ([...(moi.data ?? []), ...(aiNovi.data ?? [])] as PartnerLead[]).map((l) => ({
      ...l,
      deal_value_eur: l.deal_value_eur == null ? null : Number(l.deal_value_eur),
      source: l.source ?? "partner",
      score: l.score == null ? null : Number(l.score),
      research: normalizeResearch(l.research),
    })),
    activities: (acts.data ?? []) as PartnerActivity[],
    showcases,
    messages: (msgs.data ?? []) as PartnerMessage[],
    demo: ((demo.data ?? []) as Array<Omit<PartnerDemo, "url"> & { demo_path: string | null }>).map(({ demo_path, ...d }) => {
      const kod = kodNa(d.lead_id);
      return { ...d, url: d.status === "gotovo" && demo_path ? `${SITE}${demo_path}${kod ? `?k=${kod}` : ""}` : null };
    }),
  };
}

/** Партньорът отвори портала: брояч + отговорите на Ивайло стават прочетени. */
export async function touchPartner(p: PartnerRow): Promise<void> {
  const sb = createServiceClient();
  const now = new Date().toISOString();
  await Promise.all([
    sb.from("partners").update({ views: (p.views || 0) + 1, last_seen_at: now }).eq("id", p.id),
    sb.from("partner_messages").update({ read_at: now }).eq("partner_id", p.id).eq("from_owner", true).is("read_at", null),
  ]).catch(() => null);
}

async function leadOf(partnerId: string, leadId: string): Promise<PartnerLead | null> {
  const { data } = await createServiceClient().from("partner_leads").select(LEAD_COLS).eq("id", leadId).eq("partner_id", partnerId).maybeSingle();
  return (data as PartnerLead | null) ?? null;
}

async function logActivity(partnerId: string, a: { lead_id: string | null; kind: string; outcome?: string | null; body?: string | null; meta?: Record<string, unknown> | null }) {
  await createServiceClient()
    .from("partner_activities")
    .insert({ partner_id: partnerId, lead_id: a.lead_id, kind: a.kind, outcome: a.outcome ?? null, body: a.body || null, meta: a.meta ?? null });
}

export interface NovaFirma {
  company: string;
  person?: string;
  phone?: string;
  email?: string;
  city?: string;
  industry?: string;
  need?: string;
  note?: string;
}

export async function addLead(p: PartnerRow, f: NovaFirma): Promise<R<PartnerLead>> {
  const company = chist(f.company, LIMITI.kratko);
  if (!company) return { ok: false, error: "Напиши името на фирмата" };
  const { data, error } = await createServiceClient()
    .from("partner_leads")
    .insert({
      partner_id: p.id,
      company,
      person: chist(f.person, LIMITI.kratko) || null,
      phone: chist(f.phone, 40) || null,
      email: chist(f.email, LIMITI.kratko) || null,
      city: chist(f.city, 60) || null,
      industry: chist(f.industry, LIMITI.kratko) || null,
      need: chist(f.need, LIMITI.belezhka) || null,
    })
    .select(LEAD_COLS)
    .single();
  if (error || !data) return { ok: false, error: "Не се записа. Опитай пак." };
  const note = chist(f.note);
  if (note) await logActivity(p.id, { lead_id: (data as PartnerLead).id, kind: "note", body: note });
  return { ok: true, data: data as PartnerLead };
}

async function setLead(partnerId: string, leadId: string, patch: Record<string, unknown>) {
  await createServiceClient()
    .from("partner_leads")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", leadId)
    .eq("partner_id", partnerId);
}

/** Бърз бутон след обаждане: активност + нов статус + по желание следващ контакт. */
export async function logIshod(p: PartnerRow, leadId: string, ishod: Ishod, note: string, nextAt?: string | null): Promise<R<{ lead: PartnerLead; status: LeadStatus }>> {
  const lead = await leadOf(p.id, leadId);
  if (!lead) return { ok: false, error: "Фирмата не е намерена" };
  const def = ISHODI[ishod];
  const current = isLeadStatus(lead.status) ? lead.status : "new";
  const status = statusSled(current, ishod);
  await logActivity(p.id, { lead_id: lead.id, kind: def.kind, outcome: ishod, body: chist(note) });
  await setLead(p.id, lead.id, { status, ...(nextAt !== undefined ? { next_step_at: nextAt } : {}) });
  return { ok: true, data: { lead, status } };
}

/** „Искам демо за тази фирма“ / „Искам среща с Ивайло“. */
export async function requestIvailo(p: PartnerRow, leadId: string, kind: "demo_request" | "meeting_request", note: string): Promise<R<PartnerLead>> {
  const lead = await leadOf(p.id, leadId);
  if (!lead) return { ok: false, error: "Фирмата не е намерена" };
  await logActivity(p.id, { lead_id: lead.id, kind, body: chist(note) });
  if (lead.status !== "won") await setLead(p.id, lead.id, { status: "meeting_requested" });
  return { ok: true, data: lead };
}

export interface PlashtaneIskane {
  firma: string;
  eik: string;
  mol: string;
  adres: string;
  email: string;
  usluga: string;
  suma: number;
  vid: "proforma" | "stripe";
  note: string;
}

/** „Поискай проформа / линк за плащане“: партньорът не издава нищо, само пита Ивайло. */
export async function requestPayment(p: PartnerRow, leadId: string, d: PlashtaneIskane): Promise<R<PartnerLead>> {
  const lead = await leadOf(p.id, leadId);
  if (!lead) return { ok: false, error: "Фирмата не е намерена" };
  await logActivity(p.id, { lead_id: lead.id, kind: "payment_request", outcome: d.vid, body: chist(d.note), meta: { ...d } });
  await setLead(p.id, lead.id, { status: lead.status === "won" ? "won" : "offer", deal_value_eur: d.suma });
  return { ok: true, data: lead };
}

export async function createShowcase(p: PartnerRow, leadId: string | null, title: string, videoIds: unknown): Promise<R<PartnerShowcase>> {
  const ids = chistiVidea(videoIds);
  if (ids.length === 0) return { ok: false, error: "Отметни поне едно видео" };
  const t = chist(title, LIMITI.kratko);
  if (!t) return { ok: false, error: "Напиши за коя фирма е" };
  let lead: PartnerLead | null = null;
  if (leadId) {
    lead = await leadOf(p.id, leadId);
    if (!lead) return { ok: false, error: "Фирмата не е намерена" };
  }
  const sb = createServiceClient();
  for (let i = 0; i < 4; i++) {
    const { data, error } = await sb
      .from("partner_showcases")
      .insert({ partner_id: p.id, lead_id: lead?.id ?? null, code: newCode(), title: t, video_ids: ids })
      .select(SHOW_COLS)
      .single();
    if (!error && data) {
      await logActivity(p.id, { lead_id: lead?.id ?? null, kind: "showcase_sent", body: `🎬 Линк с ${ids.length} видео за „${t}“`, meta: { code: (data as PartnerShowcase).code } });
      return { ok: true, data: data as PartnerShowcase };
    }
  }
  return { ok: false, error: "Линкът не се направи. Опитай пак." };
}

export async function postPartnerMessage(partnerId: string, body: string, fromOwner: boolean): Promise<R> {
  const text = chist(body, LIMITI.saobshtenie);
  if (!text) return { ok: false, error: "Празно съобщение" };
  const { error } = await createServiceClient().from("partner_messages").insert({ partner_id: partnerId, from_owner: fromOwner, body: text });
  return error ? { ok: false, error: "Не се изпрати. Опитай пак." } : { ok: true, data: null };
}

// ── Публичните страници /t/<slug> и /t/<slug>/<code> ────────────────────

export async function touchVitrina(p: PartnerRow): Promise<void> {
  await createServiceClient()
    .from("partners")
    .update({ vitrina_views: (p.vitrina_views || 0) + 1, vitrina_last_viewed_at: new Date().toISOString() })
    .eq("id", p.id)
    .then(() => null, () => null);
}

export async function showcaseByCode(p: PartnerRow, code: string): Promise<PartnerShowcase | null> {
  if (!isValidCode(code)) return null;
  const { data } = await createServiceClient().from("partner_showcases").select(SHOW_COLS).eq("code", code).eq("partner_id", p.id).maybeSingle();
  return (data as PartnerShowcase | null) ?? null;
}

/** Гледане на подбран линк: броячите винаги, бележка „👀 гледа линка“ най-много веднъж на час. Без Telegram. */
export async function touchShowcase(p: PartnerRow, s: PartnerShowcase): Promise<void> {
  const sb = createServiceClient();
  const now = new Date();
  await sb
    .from("partner_showcases")
    .update({ views: (s.views || 0) + 1, last_viewed_at: now.toISOString() })
    .eq("id", s.id)
    .then(() => null, () => null);
  if (zapishiGledane(s.last_viewed_at, now)) {
    await logActivity(p.id, { lead_id: s.lead_id, kind: "note", outcome: GLEDANE_OUTCOME, body: `👀 Гледа линка „${s.title}“` }).catch(() => null);
  }
}

// ── Ивайло: /admin/partnyori ────────────────────────────────────────────

export interface PartnerAdminRow extends PartnerRow {
  leads: number;
  neprocheteni: number;
}

export async function listPartners(): Promise<PartnerAdminRow[]> {
  const sb = createServiceClient();
  const [{ data: ps }, { data: leads }, { data: msgs }] = await Promise.all([
    sb.from("partners").select(PARTNER_COLS).order("created_at", { ascending: true }),
    sb.from("partner_leads").select("partner_id"),
    sb.from("partner_messages").select("partner_id").eq("from_owner", false).is("read_at", null),
  ]);
  const count = (rows: Array<{ partner_id: string }> | null, id: string) => (rows ?? []).filter((r) => r.partner_id === id).length;
  return ((ps ?? []) as PartnerRow[]).map((p) => ({
    ...p,
    leads: count(leads as Array<{ partner_id: string }> | null, p.id),
    neprocheteni: count(msgs as Array<{ partner_id: string }> | null, p.id),
  }));
}

export async function partnerForAdmin(id: string): Promise<{ data: PartnerPortalData; token: string; partner: PartnerRow } | null> {
  const { data } = await createServiceClient().from("partners").select(`${PARTNER_COLS}, token`).eq("id", id).maybeSingle();
  if (!data) return null;
  const { token, ...partner } = data as PartnerRow & { token: string };
  return { data: await loadPartnerData(partner), token, partner };
}

export async function markPartnerMessagesRead(partnerId: string): Promise<void> {
  await createServiceClient()
    .from("partner_messages")
    .update({ read_at: new Date().toISOString() })
    .eq("partner_id", partnerId)
    .eq("from_owner", false)
    .is("read_at", null)
    .then(() => null, () => null);
}

export async function setPartnerEnabled(id: string, enabled: boolean): Promise<R> {
  const { error } = await createServiceClient().from("partners").update({ enabled, updated_at: new Date().toISOString() }).eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true, data: null };
}
