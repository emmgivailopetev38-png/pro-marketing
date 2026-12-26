import "server-only";
import { afiliatEtiketi } from "./afiliat-izvori";
import { createServiceClient } from "@/lib/supabase/service";
import { allRows } from "@/lib/supabase/all-rows";
import { AFILIAT_AKTIVNOST, AFILIAT_BELEZHKA_KIND } from "@/lib/leads/afiliat";
import { decodeFormAnswers } from "@/lib/leads/form-labels";
import { razdeliZaZvanene, tarsiBezplatno } from "@/lib/leads/bezplatno";
import { loadBezplatnoIds } from "@/lib/leads/bezplatno-db";
import { offerFor, offerLabel } from "@/lib/leads/lead-offers";
import { magnetVariantFor } from "@/lib/leads/meta-lead-rules";
import { produktZaKontakti } from "@/lib/leads/produkt-db";
import type { Produkt } from "@/lib/leads/produkt";
import type { BookedRow, CardNote, QueueLead, UebinarIstoriaRed } from "./types";
import { todayEndIso } from "./time";
import {
  ASSIGN_TYPE,
  DNEVNIK_NOTE_TYPES,
  ESCALATED_TYPE,
  TEAM_NOTE_TYPES,
  looksLikePhone,
  notesByContact,
  phoneDigits,
  pickGiven,
  safeTextQuery,
  splitTeamDue,
  summarizeAttempts,
  type AttemptRow,
  type AttemptSummary,
  type NoteRow,
  uebinarDatiBezParvoObazhdane,
} from "./queue-rules";
import { seesGiven, seesLead } from "./routing-rules";
import { eZaEkipa, orZaEkipa, izklyucheniyaNaEkipa } from "./za-ekipa";
import { IZCHERPAN_TYPE, SIGNAL_TYPES } from "./opiti-rules";
import { posledniZapisi } from "./razgovor-zapis";
import type { ZapisKratko } from "./razgovor-zapis-rules";
import { ELI_TYPES, summarizeEli, type EliInfo, type EliRow } from "./eli-rules";
import { FRESH_WINDOW_DAYS, RELEAD_KIND } from "./relead-rules";
import { loadRotationPool } from "./routing";
import { loadIvailoClaims } from "./ivailo";
import type { IvailoClaim } from "./ivailo-rules";
import { LIVE_BOOKING_STATUSES } from "@/lib/crm/booking-status";
import { readMeetingNotes } from "./sreshta-belezhki";
import { NA_ZHIVO } from "@/lib/uebinar/na-zhivo";
import { IZDANIYA, activeZvaneneEdition, kluchNa } from "@/lib/uebinar/izdaniya";

/**
 * Опашката за звънене на човека за срещите.
 *
 * „Нови“ = картон в етап lead, с телефон, от последните 90 дни, без нито
 * един опит за контакт (call / meeting / viber_sent). Мери се по активности,
 * не по next_followup_at — иначе тъмната опашка е невидима (виж
 * crm-tumnata-opashka-liidove). Най-новите най-горе: топлият лийд е този
 * отпреди пет минути.
 *
 * „Отказаха срещата“ = човекът е отменил часа си (през Cal.com или по
 * телефона). Излиза най-отгоре: отказът е прясна рана и се лекува с едно
 * обаждане още същия ден.
 *
 * „От Ивайло“ = картони, които Ивайло изрично е дал на екипа (не вдигат,
 * разбрали сте се да се чуете и не се обадиха, контактът е бил съвсем лек).
 * Стоят там, докато екипът не ги докосне веднъж — после текат по общите
 * правила. Датата за чуване няма значение: в списъка са, защото са дадени.
 *
 * „За повторно“ = хора, на които САМИЯТ екип е звънял и е насрочил ново
 * чуване, чийто ден е дошъл. Обещанията на Ивайло („ти обеща да звъннеш“)
 * остават в неговия сутрешен списък, не тук.
 *
 * „Чакат обратно обаждане“ = „Не вдигна“ / „чуване пак“ за друг ден. Картата
 * остава на екрана, защото хората връщат обаждане десет минути по-късно и
 * срещата трябва да се запише от нея (16.09.2026: два такива случая за един
 * следобед). Изчезва само когато човекът я скрие или часът ѝ дойде.
 * Правилата са в queue-rules.ts, за да се тестват без база.
 *
 * Във всеки списък НЕ влиза човек на Ивайло (правило от 06.10.2026, виж
 * ivailo-rules.ts): от Академията, говорил с Ивайло поне веднъж или със среща
 * в календара му — освен ако Ивайло сам го е дал на екипа след това.
 */

const COLS =
  "id, full_name, phone, email, company, business, source, source_ref, stage, followup_status, next_followup_at, created_at, notes, routed_to";
const ATTEMPT_TYPES = ["call", "meeting", "viber_sent"];
const WINDOW_DAYS = FRESH_WINDOW_DAYS;
const MAX_FRESH = 200;
const MAX_SEARCH = 20;
const MAX_ASSIGNED = 400;

interface ContactLite {
  id: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  company: string | null;
  business: string | null;
  source: string;
  source_ref: string | null;
  stage: string;
  followup_status: string | null;
  next_followup_at: string | null;
  created_at: string;
  notes: string | null;
  /** при кого от екипа е влязъл лийдът (ротацията 50/50); null = стар лийд */
  routed_to: string | null;
}

type Sb = ReturnType<typeof createServiceClient>;
type FormInfo = {
  ad_name: string | null;
  field_data: unknown;
  form_id: string | null;
  form_name: string | null;
  campaign_name: string | null;
};

export interface SetterQueue {
  fresh: QueueLead[];
  /** Дадени от Ивайло и още недокоснати от екипа. */
  given: QueueLead[];
  /** Отказали срещата — звъни се да се премести. */
  cancelled: QueueLead[];
  /** Не се явили на срещата — звъни се и се записва нов час. */
  noshow: QueueLead[];
  retry: QueueLead[];
  /** Не вдигнаха / чуване по-късно — може да върнат обаждане, картата е под ръка. */
  waiting: QueueLead[];
  /** Насрочени от екипа за по-нататък — само брой, за да се знае, че не са изгубени. */
  later: number;
  booked: BookedRow[];
  /**
   * 16.12.2026 (оперативка): отбелязали във формата „търся само безплатно“ — не се звънят
   * за продажба. Излизат от „Нови“ и „За повторно“ и стоят тук само за преглед.
   */
  bezplatno: QueueLead[];
}

async function loadAttempts(sb: Sb, ids: string[]): Promise<Map<string, AttemptSummary>> {
  if (ids.length === 0) return new Map();
  // По страници: без тях PostgREST връща само 1 000 реда и опитите на част от
  // хората изчезваха — картата излизаше като „нов, нечут“, макар да е звънено.
  const { rows } = await allRows<AttemptRow>((from, to) =>
    sb
      .from("contact_activities")
      .select("contact_id, activity_type, title, occurred_at, created_by, metadata")
      .in("contact_id", ids)
      .in("activity_type", [...ATTEMPT_TYPES, ASSIGN_TYPE, ESCALATED_TYPE, IZCHERPAN_TYPE, ...SIGNAL_TYPES])
      .order("occurred_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, to),
    100_000,
    // Цялата опашка (~465 картона) има ~1 800 опита — втората страница се иска веднага.
    { eager: ids.length > 150 ? 2 : 1 }
  );
  return summarizeAttempts(rows);
}

async function loadEli(sb: Sb, ids: string[]): Promise<Map<string, EliInfo>> {
  if (ids.length === 0) return new Map();
  const { rows } = await allRows<EliRow>((from, to) =>
    sb
      .from("contact_activities")
      .select("contact_id, activity_type, occurred_at, metadata")
      .in("contact_id", ids)
      .in("activity_type", [...ELI_TYPES])
      .order("occurred_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, to)
  );
  return summarizeEli(rows);
}

/**
 * Бележките в картона — за да стоят на картата и след опресняване. Три места:
 * „Само бележка“ (активност `note`, от всеки); бележката, написана в полето,
 * но изпратена с изход — от обаждането („Говорихме, чуване пак“, „Записах
 * среща“…), от срещата в 📅 Календар / 💼 Продажби (DQ, Не се яви, Отменена)
 * или с 📄 Оферта / 💰 Сделка — тя стои в активността на изхода (TEAM_NOTE_TYPES
 * от екипа); и дневникът на разговора (metadata.kind = „dnevnik“). До 01.10.2026
 * картата четеше само първите, до 07.12.2026 — без изходите от срещата и
 * дневника: бележката беше в базата, а в картона я нямаше.
 */
async function loadNotes(sb: Sb, ids: string[]): Promise<Map<string, CardNote[]>> {
  if (ids.length === 0) return new Map();
  const cols = "id, contact_id, activity_type, title, body, occurred_at, created_by, metadata";
  const [{ rows: plain }, { rows: withExit }, { rows: dnevnik }, { rows: otAfiliat }] = await Promise.all([
    allRows<NoteRow>((from, to) =>
      sb
        .from("contact_activities")
        .select(cols)
        .in("contact_id", ids)
        // „Само бележка“ + отговорите на човека на наши писма (думите му, дословно)
        .in("activity_type", ["note", "email_received"])
        .order("occurred_at", { ascending: false })
        .order("id", { ascending: true })
        .range(from, to)
    ),
    allRows<NoteRow>((from, to) =>
      sb
        .from("contact_activities")
        .select(cols)
        .in("contact_id", ids)
        .in("activity_type", [...TEAM_NOTE_TYPES])
        .eq("metadata->>team", "true")
        .not("body", "is", null)
        .order("occurred_at", { ascending: false })
        .order("id", { ascending: true })
        .range(from, to)
    ),
    allRows<NoteRow>((from, to) =>
      sb
        .from("contact_activities")
        .select(cols)
        .in("contact_id", ids)
        .in("activity_type", [...DNEVNIK_NOTE_TYPES])
        .eq("metadata->>kind", "dnevnik")
        .not("body", "is", null)
        .order("occurred_at", { ascending: false })
        .order("id", { ascending: true })
        .range(from, to)
    ),
    // „📝 Бележка за бизнеса“ от афилиейта, довел човека (lib/afiliat/belezhki.ts, 26.12.2026)
    allRows<NoteRow>((from, to) =>
      sb
        .from("contact_activities")
        .select(cols)
        .in("contact_id", ids)
        .eq("activity_type", AFILIAT_AKTIVNOST)
        .eq("metadata->>kind", AFILIAT_BELEZHKA_KIND)
        .not("body", "is", null)
        .order("occurred_at", { ascending: false })
        .order("id", { ascending: true })
        .range(from, to)
    ),
  ]);
  const seen = new Set<string>();
  const rows = [...plain, ...withExit, ...dnevnik, ...otAfiliat]
    .filter((r) => {
      if (!r.id) return true;
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    })
    .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at));
  return notesByContact(rows);
}

/**
 * Формата на картона — ПОСЛЕДНАТА Meta заявка на човека (активност `meta_lead`),
 * а не първата: ако е взел наръчника след AI одита, Димитър звъни за наръчника.
 * Без такава активност — по meta_lead_id от source_ref, както досега.
 * Ключът на картата е id-то на контакта.
 */
async function loadForms(sb: Sb, contacts: ContactLite[]): Promise<Map<string, FormInfo>> {
  const forms = new Map<string, FormInfo>();
  if (contacts.length === 0) return forms;
  // По страници (15.12.2026): кандидатите вече са всички от опашката, не само показаните —
  // без страниците PostgREST реже ТИХО на 1 000 реда. От metadata — само meta_lead_id.
  const { rows: acts } = await allRows<{ contact_id: string; meta_lead_id: unknown }>((from, to) =>
    sb
      .from("contact_activities")
      .select("contact_id, occurred_at, meta_lead_id:metadata->meta_lead_id")
      .in("contact_id", contacts.map((c) => c.id))
      .eq("activity_type", "meta_lead")
      .order("occurred_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, to)
  );
  const latest = new Map<string, string>();
  for (const a of acts) {
    const ref = a.meta_lead_id;
    if (!latest.has(a.contact_id) && typeof ref === "string" && ref) latest.set(a.contact_id, ref);
  }
  const refOf = (c: ContactLite) => latest.get(c.id) ?? (c.source === "meta_lead" && c.source_ref ? c.source_ref : null);
  const refs = [...new Set(contacts.map(refOf).filter((r): r is string => !!r))];
  if (refs.length === 0) return forms;
  const { data } = await sb
    .from("meta_leads")
    .select("meta_lead_id, ad_name, field_data, form_id, form_name, campaign_name")
    .in("meta_lead_id", refs);
  const byRef = new Map<string, FormInfo>();
  for (const m of (data ?? []) as Array<FormInfo & { meta_lead_id: string }>) {
    byRef.set(m.meta_lead_id, {
      ad_name: m.ad_name,
      field_data: m.field_data,
      form_id: m.form_id,
      form_name: m.form_name,
      campaign_name: m.campaign_name,
    });
  }
  for (const c of contacts) {
    const ref = refOf(c);
    const form = (ref && byRef.get(ref)) || (c.source_ref ? byRef.get(c.source_ref) : undefined);
    if (form) forms.set(c.id, form);
  }
  return forms;
}

/** Историята от уебинарите за картата (Сезер, 02.12: „да покаже дали е бил на предния уебинар и колко е стоял“). */
async function loadPrisastvie(sb: Sb, ids: string[]): Promise<Map<string, UebinarIstoriaRed[]>> {
  const m = new Map<string, UebinarIstoriaRed[]>();
  if (ids.length === 0) return m;
  const aktivenKluch = kluchNa(activeZvaneneEdition());
  const { rows: data } = await allRows<Record<string, unknown>>((from, to) =>
    sb
      .from("uebinar_prisastvie")
      .select("contact_id, uebinar, vlyazal_at, minuti, chul_ofertata, toplina_nivo, zapisal_chas_at")
      .in("contact_id", ids)
      .order("uebinar", { ascending: false })
      .order("id", { ascending: true })
      .range(from, to)
  );
  for (const r of (data ?? []) as unknown as Array<{
    contact_id: string;
    uebinar: string;
    vlyazal_at: string | null;
    minuti: number | null;
    chul_ofertata: boolean | null;
    toplina_nivo: string | null;
    zapisal_chas_at: string | null;
  }>) {
    const list = m.get(r.contact_id) ?? [];
    list.push({
      izdanie: r.uebinar,
      vlyazal: !!r.vlyazal_at,
      minuti: r.minuti,
      chulOfertata: r.chul_ofertata === true,
      toplinaNivo: r.toplina_nivo,
      zapisalChas: !!r.zapisal_chas_at,
      aktivno: r.uebinar === aktivenKluch,
    });
    m.set(r.contact_id, list);
  }
  return m;
}

function toLead(
  c: ContactLite,
  attempts: Map<string, AttemptSummary>,
  forms: Map<string, FormInfo>,
  notes: Map<string, CardNote[]>,
  claims: Map<string, IvailoClaim> = new Map(),
  eli: Map<string, EliInfo> = new Map(),
  prisastvie: Map<string, UebinarIstoriaRed[]> = new Map(),
  produkti: Map<string, Produkt | null> = new Map(),
  zapisi: Map<string, ZapisKratko> = new Map(),
  afiliati: Map<string, string> = new Map()
): QueueLead {
  const form = forms.get(c.id);
  const att = attempts.get(c.id);
  // Какво е поискал: лийд магнитът по формата, иначе по името на формата/кампанията, иначе по източника.
  const offer = offerFor({
    magnetVariant: magnetVariantFor(form?.form_id),
    formName: form?.form_name,
    campaignName: form?.campaign_name,
    source: c.source,
  });
  return {
    id: c.id,
    full_name: c.full_name,
    phone: c.phone as string,
    email: c.email,
    company: c.company,
    business: c.business,
    source: c.source,
    stage: c.stage,
    followup_status: c.followup_status,
    next_followup_at: c.next_followup_at,
    created_at: c.created_at,
    notes: c.notes,
    ad_name: form?.ad_name ?? null,
    afiliat: (c.source_ref && afiliati.get(c.source_ref)) || null,
    form_answers: form ? decodeFormAnswers(form.field_data) : [],
    tarsi_bezplatno: form ? tarsiBezplatno(form.field_data) : false,
    attempts: att?.count ?? 0,
    last_attempt: att?.last ?? null,
    no_answers: att?.noAnswer ?? 0,
    opit: att?.opit ?? 0,
    izcherpan_at: att?.izcherpanAt ?? null,
    posleden_zapis: zapisi.get(c.id) ?? null,
    team_notes: notes.get(c.id) ?? [],
    given_reason: att?.given?.reason ?? null,
    missed_at: att?.given?.missed_at ?? null,
    missed_url: att?.given?.missed_url ?? null,
    missed_booking_id: att?.given?.missed_booking_id ?? null,
    ivailo_note: claims.get(c.id)?.label ?? null,
    offer_key: offer,
    offer_label: offerLabel(offer),
    produkt: produkti.get(c.id) ?? null,
    relead_at: att?.given?.kind === RELEAD_KIND ? att.given.at : null,
    eli: eli.get(c.id) ?? null,
    uebinar_istoria: prisastvie.get(c.id) ?? [],
  };
}

/**
 * Картоните с маркер „дадено на екипа“ — id-тата идват от последните MAX_ASSIGNED маркера.
 * 15.12.2026: маркерите и картоните идват в една заявка (вграден contacts по външния ключ),
 * бяха две една след друга. Същото правило: последните 400 маркера → различните картони →
 * с телефон и без „won“. Ако вграждането не мине — старият път с две заявки.
 */
async function loadAssigned(sb: Sb, reklamni: ReadonlySet<string>): Promise<ContactLite[]> {
  // Личните контакти на Ивайло (BNI, събития…) не са за екипа (17.12.2026). Даденият изрично
  // от Ивайло е в изключенията (za-ekipa-rules.ts) и излиза в „От Ивайло“, както досега.
  const zaEkipa = (c: ContactLite) => eZaEkipa(c, reklamni);
  const { data: joined, error } = await sb
    .from("contact_activities")
    .select(`contact_id, metadata, c:contacts(${COLS})`)
    .eq("activity_type", ASSIGN_TYPE)
    .order("occurred_at", { ascending: false })
    .limit(MAX_ASSIGNED);
  if (!error && joined) {
    const rows = joined as unknown as Array<{ contact_id: string; metadata: Record<string, unknown> | null; c: ContactLite | ContactLite[] | null }>;
    const byId = new Map<string, ContactLite>();
    for (const r of rows) {
      const c = Array.isArray(r.c) ? r.c[0] : r.c;
      if (c && c.phone !== null && c.stage !== "won" && zaEkipa(c) && !byId.has(c.id)) byId.set(c.id, c);
    }
    return [...byId.values()];
  }
  const { data: marks } = await sb
    .from("contact_activities")
    .select("contact_id, metadata")
    .eq("activity_type", ASSIGN_TYPE)
    .order("occurred_at", { ascending: false })
    .limit(MAX_ASSIGNED);
  const ids = [...new Set((marks ?? []).map((m) => m.contact_id as string))];
  if (ids.length === 0) return [];
  // Затворените („не се интересува“) се четат също: ако човекът пак е оставил
  // данни (relead), той е при екипа отново. Останалите видове ги пропускат долу.
  const { data } = await sb
    .from("contacts")
    .select(COLS)
    .in("id", ids)
    .not("phone", "is", null)
    .neq("stage", "won");
  return ((data ?? []) as ContactLite[]).filter(zaEkipa);
}

/**
 * Записаните за уебинара (всяко издание) не са за „🆕 Първо обаждане“: преди
 * уебинара не се звъни (Ивайло, 26.11.2026), а след него са в „🎓 Уебинар“ по
 * групи (lib/uebinar/prisastvie.ts). При грешка — празно: по-добре излишна карта.
 */
async function loadUebinarZapisani(sb: Sb): Promise<Set<string>> {
  const { rows, error } = await allRows<{ contact_id: string }>((from, to) =>
    sb
      .from("contact_activities")
      .select("contact_id")
      .eq("activity_type", "uebinar_registration")
      // всички издания (04.12.2026; беше само сегашното + това, по което се звъни)
      .in("metadata->>date_iso", uebinarDatiBezParvoObazhdane(IZDANIYA, NA_ZHIVO.dateISO))
      .order("id", { ascending: true })
      .range(from, to)
  );
  if (error) return new Set();
  return new Set(rows.map((r) => r.contact_id));
}

/** Данните на картата (форма, бележки, Ели, уебинар, продукт, запис) — всичко по id на картона. */
interface KartiDanni {
  forms: Map<string, FormInfo>;
  notes: Map<string, CardNote[]>;
  eli: Map<string, EliInfo>;
  prisastvie: Map<string, UebinarIstoriaRed[]>;
  produkti: Map<string, Produkt | null>;
  zapisi: Map<string, ZapisKratko>;
  afiliati: Map<string, string>;
}

const PRAZNI_KARTI = (): KartiDanni => ({
  forms: new Map(),
  notes: new Map(),
  eli: new Map(),
  prisastvie: new Map(),
  produkti: new Map(),
  zapisi: new Map(),
  afiliati: new Map(),
});

async function zarediKarti(sb: Sb, contacts: ContactLite[]): Promise<KartiDanni> {
  if (contacts.length === 0) return PRAZNI_KARTI();
  const ids = contacts.map((c) => c.id);
  const [forms, notes, eli, prisastvie, produkti, zapisi, afiliati] = await Promise.all([
    loadForms(sb, contacts),
    loadNotes(sb, ids),
    loadEli(sb, ids),
    loadPrisastvie(sb, ids),
    produktZaKontakti(sb, contacts),
    posledniZapisi(ids).catch(() => new Map<string, ZapisKratko>()),
    afiliatEtiketi(sb, contacts),
  ]);
  return { forms, notes, eli, prisastvie, produkti, zapisi, afiliati };
}

function slei(a: KartiDanni, b: KartiDanni): KartiDanni {
  const m = <K, V>(x: Map<K, V>, y: Map<K, V>) => new Map([...x, ...y]);
  return {
    forms: m(a.forms, b.forms),
    notes: m(a.notes, b.notes),
    eli: m(a.eli, b.eli),
    prisastvie: m(a.prisastvie, b.prisastvie),
    produkti: m(a.produkti, b.produkti),
    zapisi: m(a.zapisi, b.zapisi),
    afiliati: m(a.afiliati, b.afiliati),
  };
}

/**
 * За кой изглед на „Звънене“ трябват пълните карти (15.12.2026). Табовете искат само
 * бройки — бележките, формите и историята се четат само за списъците на екрана.
 * „vsichki“ = както досега (всички списъци с пълни карти).
 */
export type KartiZa = "vsichki" | "novi" | "povtorno" | "ivailo" | "nikoi";

/**
 * `viewerId` = човекът от екипа, чиято опашка се показва: той вижда само
 * лийдовете, влезли при него по ротацията (виж routing-rules.ts). null =
 * собственикът — вижда опашката на целия екип.
 */
export async function loadSetterQueue(
  now: Date = new Date(),
  viewerId: string | null = null,
  kartiZa: KartiZa = "vsichki"
): Promise<SetterQueue> {
  const sb = createServiceClient();
  const since = new Date(now.getTime() - WINDOW_DAYS * 86_400_000).toISOString();
  const todayEnd = todayEndIso(now);
  const reklamni = await izklyucheniyaNaEkipa(sb);
  const zaEkipaFilter = orZaEkipa(reklamni);

  // 16.12.2026: кой търси само безплатно (по формата) — малко четене, успоредно с другото.
  // При грешка опашката излиза както преди: по-добре излишен картон, отколкото празен екран.
  const bezP = loadBezplatnoIds(sb).catch((e) => {
    console.error("[ekip] търсят безплатно:", e instanceof Error ? e.message : e);
    return new Set<string>();
  });
  const [{ data: leadRows, error: leadErr }, { data: dueRows, error: dueErr }, { data: bookedRows }, assigned, pool, uebinarZapisani] = await Promise.all([
    sb
      .from("contacts")
      .select(COLS)
      .eq("stage", "lead")
      .not("phone", "is", null)
      // Личните контакти на Ивайло (BNI, събития…) не са за екипа — 17.12.2026, za-ekipa.ts.
      .or(zaEkipaFilter)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(MAX_FRESH),
    sb
      .from("contacts")
      .select(COLS)
      .eq("followup_status", "needs_call")
      .not("phone", "is", null)
      .or(zaEkipaFilter)
      .not("next_followup_at", "is", null)
      .in("stage", ["lead", "contacted"])
      .order("next_followup_at", { ascending: true })
      .limit(150),
    sb
      .from("bookings")
      // От raw_payload трябва само бележката — не целият запис от Cal.
      .select("id, attendee_name, attendee_phone, scheduled_at, business, status, notes:raw_payload->notes, team_notes:raw_payload->team_notes")
      .eq("raw_payload->>source", "ekip")
      // Отменените и преместените не са „уговорени“ — иначе стоят тук със стария час.
      .in("status", [...LIVE_BOOKING_STATUSES])
      .gte("scheduled_at", new Date(now.getTime() - 3_600_000).toISOString())
      .order("scheduled_at", { ascending: true })
      .limit(30),
    loadAssigned(sb, reklamni),
    viewerId ? loadRotationPool() : Promise.resolve([]),
    loadUebinarZapisani(sb),
  ]);

  // Изключенията влизат в адреса (id.in…) — ако заявката падне (напр. твърде дълъг адрес), да се види в лога.
  if (leadErr || dueErr) console.error("[ekip] опашката (нови/повторно):", leadErr?.message ?? dueErr?.message);
  const mine = (c: ContactLite) => seesLead(viewerId, c.routed_to, pool);
  const myLeads = ((leadRows ?? []) as ContactLite[]).filter(mine);
  const myDue = ((dueRows ?? []) as ContactLite[]).filter(mine);
  const kandidati = [...new Map([...myLeads, ...myDue, ...assigned].map((c) => [c.id, c] as const)).values()];
  const kandidatIds = kandidati.map((c) => c.id);
  // Картите, които почти сигурно са на екрана, се четат успоредно с опитите (една обиколка
  // по-малко); останалите показани (relead, отказали, дадени) — след опитите, само ако ги има.
  const rano: ContactLite[] =
    kartiZa === "vsichki" ? kandidati : kartiZa === "novi" ? myLeads : kartiZa === "povtorno" ? myDue : [];
  const kartiP = zarediKarti(sb, rano);
  // Ако опитите паднат, картите не бива да остават като необработена грешка.
  kartiP.catch(() => undefined);
  const [attempts, claims] = await Promise.all([
    loadAttempts(sb, kandidatIds),
    // Хората на Ивайло не са за екипа. При грешка в базата опашката излиза цяла,
    // както преди — по-добре един излишен картон, отколкото празен екран.
    loadIvailoClaims(kandidati, { now }, sb).catch((e) => {
      console.error("[ekip] хората на Ивайло:", e instanceof Error ? e.message : e);
      return new Map<string, IvailoClaim>();
    }),
  ]);
  const notIvailos = (c: ContactLite) => !claims.has(c.id);
  const leads = myLeads.filter(notIvailos);
  const due = myDue.filter(notIvailos);

  const kindOf = (c: ContactLite) => attempts.get(c.id)?.given?.kind;
  const assignedOpen = pickGiven(assigned.filter(notIvailos), attempts)
    // Затворен картон се връща само с нова заявка от рекламата (relead).
    .filter((c) => c.stage !== "lost" || kindOf(c) === RELEAD_KIND)
    .filter((c) => seesGiven(viewerId, attempts.get(c.id)?.given?.to_id ?? null, c.routed_to, pool));
  const cancelledContacts = assignedOpen.filter((c) => kindOf(c) === "cancelled");
  const noshowContacts = assignedOpen.filter((c) => kindOf(c) === "noshow");
  const reLeadContacts = assignedOpen.filter((c) => kindOf(c) === RELEAD_KIND);
  const givenContacts = assignedOpen.filter((c) => {
    const k = kindOf(c);
    return k !== "cancelled" && k !== "noshow" && k !== RELEAD_KIND;
  });
  const givenIds = new Set(assignedOpen.map((c) => c.id));
  // „🆕 Нови“: картоните без нито един опит + тези, които пак са оставили данни
  // (relead) — най-новата заявка най-горе.
  const leadTime = (c: ContactLite) =>
    kindOf(c) === RELEAD_KIND ? (attempts.get(c.id)?.given?.at ?? c.created_at) : c.created_at;
  const freshAll = [...leads.filter((c) => !attempts.has(c.id) && !uebinarZapisani.has(c.id)), ...reLeadContacts].sort((a, b) =>
    leadTime(b).localeCompare(leadTime(a))
  );
  const split = splitTeamDue(due, attempts, todayEnd);
  const later = split.later;
  // „Търси само безплатно“ (16.12.2026) не се звъни за продажба — освен ако има среща, е по-напред
  // от contacted, е вписан на ръка или Ивайло/мениджърът изрично го е дал (lib/leads/bezplatno.ts).
  // „Отказаха“ и „Не дойдоха“ имат среща, „От Ивайло“ са дадени изрично — те не се пипат.
  const bez = await bezP;
  const info = (c: ContactLite) => {
    const kind = kindOf(c);
    return { imaSreshta: attempts.get(c.id)?.sreshta === true, dadenRachno: !!kind && kind !== RELEAD_KIND };
  };
  const noviR = razdeliZaZvanene(freshAll, bez, info);
  const retryR = razdeliZaZvanene(split.retry.filter((c) => !givenIds.has(c.id)), bez, info);
  const waitingR = razdeliZaZvanene(split.waiting.filter((c) => !givenIds.has(c.id)), bez, info);
  const freshContacts = noviR.zvanene;
  const retry = retryR.zvanene;
  const waiting = waitingR.zvanene;
  const bezplatnoContacts = [
    ...new Map([...noviR.bezplatno, ...retryR.bezplatno, ...waitingR.bezplatno].map((c) => [c.id, c] as const)).values(),
  ];

  // Показаните в изгледа, които не са били в ранното четене — за тях картите идват сега.
  const naEkrana: ContactLite[] =
    kartiZa === "novi"
      ? [...freshContacts, ...bezplatnoContacts]
      : kartiZa === "povtorno"
        ? [...cancelledContacts, ...noshowContacts, ...retry, ...waiting, ...bezplatnoContacts]
        : kartiZa === "ivailo"
          ? givenContacts
          : [];
  const ranoIds = new Set(rano.map((c) => c.id));
  const kasni = [...new Map(naEkrana.filter((c) => !ranoIds.has(c.id)).map((c) => [c.id, c] as const)).values()];
  const [ranni, kasniKarti] = await Promise.all([kartiP, zarediKarti(sb, kasni)]);
  const k = slei(ranni, kasniKarti);
  const lead = (c: ContactLite) => toLead(c, attempts, k.forms, k.notes, undefined, k.eli, k.prisastvie, k.produkti, k.zapisi, k.afiliati);

  const booked: BookedRow[] = ((bookedRows ?? []) as Array<Record<string, unknown>>).map((b) => ({
    id: String(b.id),
    attendee_name: String(b.attendee_name ?? ""),
    attendee_phone: (b.attendee_phone as string | null) ?? null,
    scheduled_at: String(b.scheduled_at),
    business: (b.business as string | null) ?? null,
    status: String(b.status ?? ""),
    notes: (b.notes as string | null) ?? null,
    teamNotes: readMeetingNotes({ team_notes: b.team_notes }),
  }));

  return {
    fresh: freshContacts.map(lead),
    given: givenContacts.map(lead),
    cancelled: cancelledContacts.map(lead),
    noshow: noshowContacts.map(lead),
    retry: retry.map(lead),
    waiting: waiting.map(lead),
    later,
    booked,
    bezplatno: bezplatnoContacts.map(lead),
  };
}

/**
 * Търсачката: „върна ми обаждане, кой беше?“. Цифри → по телефона (както е
 * изписан на екрана на телефона му: с +359, с 0 или само последните цифри);
 * букви → по име, имейл или фирма. Всеки етап, всяко състояние — картата
 * излиза с всичките си бутони, за да се запише срещата от нея.
 */
export async function searchLeads(raw: string, samoZaEkipa = false): Promise<QueueLead[]> {
  const q = safeTextQuery(raw);
  if (q.length < 2) return [];
  const sb = createServiceClient();
  const base = () => sb.from("contacts").select(COLS).not("phone", "is", null).order("created_at", { ascending: false }).limit(MAX_SEARCH);
  const [{ data }, reklamni] = await Promise.all([
    looksLikePhone(q) ? base().ilike("phone", `%${phoneDigits(q)}%`) : base().or(`full_name.ilike.%${q}%,email.ilike.%${q}%,company.ilike.%${q}%`),
    samoZaEkipa ? izklyucheniyaNaEkipa(sb) : Promise.resolve(new Set<string>()),
  ]);
  // Екипът не намира личните контакти на Ивайло (17.12.2026); Ивайло намира всички.
  const found = ((data ?? []) as ContactLite[]).filter((c) => !samoZaEkipa || eZaEkipa(c, reklamni));
  return kartiZaTarsene(sb, found);
}

/**
 * Един картон по id (?k=<uuid> в „Звънене“, 15.12.2026): линкът от картона не носи телефон или
 * имейл в адреса. Същата карта и същите права като търсачката — само точно съвпадение по id.
 */
export async function searchLeadById(id: string, samoZaEkipa = false): Promise<QueueLead[]> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return [];
  const sb = createServiceClient();
  const { data } = await sb.from("contacts").select(COLS).not("phone", "is", null).eq("id", id).limit(1);
  const reklamni = samoZaEkipa ? await izklyucheniyaNaEkipa(sb) : new Set<string>();
  const found = ((data ?? []) as ContactLite[]).filter((c) => !samoZaEkipa || eZaEkipa(c, reklamni));
  return kartiZaTarsene(sb, found);
}

async function kartiZaTarsene(sb: ReturnType<typeof createServiceClient>, found: ContactLite[]): Promise<QueueLead[]> {
  if (found.length === 0) return [];
  const ids = found.map((c) => c.id);
  const [attempts, forms, notes, claims, eli, prisastvie, produkti, zapisi, afiliati] = await Promise.all([
    loadAttempts(sb, ids),
    loadForms(sb, found),
    loadNotes(sb, ids),
    // Търсачката показва всеки — но човекът на Ивайло излиза с надпис защо не се звъни.
    loadIvailoClaims(found, { now: new Date() }, sb).catch(() => new Map<string, IvailoClaim>()),
    loadEli(sb, ids),
    loadPrisastvie(sb, ids),
    produktZaKontakti(sb, found),
    posledniZapisi(ids).catch(() => new Map<string, ZapisKratko>()),
    afiliatEtiketi(sb, found),
  ]);
  return found.map((c) => toLead(c, attempts, forms, notes, claims, eli, prisastvie, produkti, zapisi, afiliati));
}

/**
 * Карти за произволни картони — в реда на подадените id-та. За „🗂 Стари и
 * топли“ (stari.ts): същата карта и същите бутони като в търсачката, без
 * надписа „човек на Ивайло“ — тези хора вече са пресети.
 */
export async function loadLeadCards(ids: string[]): Promise<QueueLead[]> {
  if (ids.length === 0) return [];
  const sb = createServiceClient();
  const [{ data }, reklamni] = await Promise.all([
    sb.from("contacts").select(COLS).in("id", ids).not("phone", "is", null),
    izklyucheniyaNaEkipa(sb),
  ]);
  // Картите са за изгледите на екипа — личните контакти на Ивайло не излизат и тук (17.12.2026).
  const found = ((data ?? []) as ContactLite[]).filter((c) => eZaEkipa(c, reklamni));
  if (found.length === 0) return [];
  const have = found.map((c) => c.id);
  const [attempts, forms, notes, eli, prisastvie, produkti, zapisi] = await Promise.all([
    loadAttempts(sb, have),
    loadForms(sb, found),
    loadNotes(sb, have),
    loadEli(sb, have),
    loadPrisastvie(sb, have),
    produktZaKontakti(sb, found),
    posledniZapisi(have).catch(() => new Map<string, ZapisKratko>()),
  ]);
  const afiliati = await afiliatEtiketi(sb, found);
  const byId = new Map(found.map((c) => [c.id, toLead(c, attempts, forms, notes, undefined, eli, prisastvie, produkti, zapisi, afiliati)]));
  return ids.flatMap((id) => {
    const lead = byId.get(id);
    return lead ? [lead] : [];
  });
}
