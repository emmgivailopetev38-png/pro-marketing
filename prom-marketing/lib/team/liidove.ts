import "server-only";
import { afiliatEtiketi } from "./afiliat-izvori";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import { IZDANIYA, activeZvaneneEdition, predstoyashtoIzdanie } from "@/lib/uebinar/izdaniya";
import { horaZaChipove } from "@/lib/uebinar/prisastvie";
import { listMembers } from "./repository";
import { phoneKey9 } from "./manager-rules";
import { loadIvailoClaims } from "./ivailo";
import { ELI_TYPES } from "./eli-rules";
import { kartonZaEkipa, orZaEkipa, izklyucheniyaNaEkipa } from "./za-ekipa";
import { loadProduktAktivnosti } from "@/lib/leads/produkt-db";
import { produktZaLiid, signaliOtAktivnosti, type Produkt, type ProduktAktivnost } from "@/lib/leads/produkt";
import { neSeZvaniZaProdazhba } from "@/lib/leads/bezplatno";
import { loadBezplatnoIds } from "@/lib/leads/bezplatno-db";
import { loadZatvoreni, PRAZNI_ZATVORENI } from "./zatvoreni";
import type { ZatvorenChip } from "./zatvoren-rules";
import {
  LEAD_STATUSES,
  leadStatus,
  matchesQuery,
  meetingFacts,
  sourceLabel,
  isUebinarSource,
  summarizeLeadActivities,
  izdanieOtZapisvaniya,
  metadataOtKolony,
  LEAD_TOUCH_COLS,
  type LeadTouchDbRow,
  type LeadBookingRef,
  type LeadStatus,
  type LeadTouch,
} from "./liidove-rules";

/**
 * „Всички лийдове“ — четенето. Всеки човек, дошъл като лийд (реклама, сайт,
 * Ели, уебинар, Академия) — без личните контакти на Ивайло (source hermes /
 * manual: партньори, приятели, стари клиенти). Всичко по страници: PostgREST
 * реже ТИХО на 1 000 реда.
 */

export interface LeadRow {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  company: string | null;
  business: string | null;
  source: string;
  /** темата „Пари с AI“ — дошъл от уебинарната фуния (source „uebinar…“) или записан за някое издание */
  uebinar: boolean;
  /** последното издание на човека („29.11“, „03.12“) — по записванията, резервно по source */
  izdanie: string | null;
  /** всички издания, за които се е записвал, по дата */
  izdaniya: string[];
  /** записан за ПРЕДСТОЯЩОТО издание (няма предстоящо → false) */
  zapisan: boolean;
  /** пратен на уебинара от екипа („🎓 Прати на уебинара“) */
  prateni: boolean;
  /** за кое е — 🏢 AI автоматизации / 🎓 Програма (lib/leads/produkt.ts); чипът на реда и филтрите */
  produkt: Produkt | null;
  createdAt: string;
  status: LeadStatus;
  calls: number;
  eli: number;
  history: LeadTouch[];
  meeting: { at: string; status: string; upcoming: boolean } | null;
  held: number;
  noShow: number;
  /** кой го води (клоузър) и кой му звъни (сетър) */
  owner: string | null;
  setter: string | null;
  nextFollowup: string | null;
  /** „при Ивайло — не му звъни“ */
  ivailo: string | null;
  dealValue: number | null;
  /** във формата е отбелязал „търся само безплатно“ (lib/leads/bezplatno.ts) — чипът 🆓 */
  bezplatno: boolean;
  /** търси безплатно и няма изключение (среща, етап след contacted, ръчен) — не се звъни за продажба */
  neSeZvani: boolean;
  /** ✅ Затворен (етап won) + 📆 разсрочено — чипът (18.12.2026, Сезер); без суми */
  zatvoren?: ZatvorenChip | null;
}

export interface LeadsView {
  rows: LeadRow[];
  /** колко има във всяка група (преди филтъра по група) */
  counts: Record<LeadStatus | "all", number>;
  /** колко от тях са записани за уебинара (в същия обхват: хора и търсене) */
  uebinar: number;
  /** темата „Пари с AI“, още незаписани за предстоящото издание — тях екипът кани (Сезер, 02.12: само тях, без старите сервизни лийдове) */
  neuebinar: number;
  /** предстоящото издание („10.12“) или null — без него „📞 За канене“ не излиза */
  zaKaneneLabel: string | null;
  /** изданието, по което се звъни (activeZvaneneEdition) — „🆕 Нови“ и чиповете с присъствието */
  aktivno: string;
  /** записаните за изданието, по което се звъни (по записванията, 04.12.2026) — Сезер ги вижда отделно от старите */
  uebinarNovi: number;
  /** „🔥 До края“ — чули офертата на aktivno (oferta + zapisal) */
  doKraya: number;
  /** „📞 Остават за звънене“ — от aktivno, без обаждане след края */
  ostavat: number;
  /** старите уебинарни лийдове (от предишните издания) */
  uebinarStari: number;
  /** колко са пратени на уебинара от екипа (в същия обхват) */
  prateni: number;
  /** колко са за всеки продукт (в същия обхват) — „🏢 AI автоматизации“ и „🎓 Програма“ */
  poProdukt: Record<Produkt, number>;
  total: number;
  people: Array<{ id: string; name: string }>;
  /** „🆓 Търсят безплатно · не се звънят“ — в същия обхват (хора и търсене), само за преглед */
  bezplatno: LeadRow[];
}

const TOUCH_TYPES = ["call", "meeting", "meeting_outcome", ...ELI_TYPES];

/**
 * Историята на един ред от „Всички лийдове“ — чете се чак когато човек отвори реда
 * (15.12.2026; до тогава всичките 150 истории бяха в HTML-а и страницата тежеше 850 KB).
 * Същите редове като `history` в loadLeads: последните 5 допира със заглавие, със
 * същия разказ (summarizeLeadActivities). Личните контакти на Ивайло не се дават.
 */
export async function istoriaNaLiid(contactId: string): Promise<LeadTouch[] | null> {
  const sb = createServiceClient();
  const { data: c } = await sb.from("contacts").select("id, source").eq("id", contactId).maybeSingle();
  if (!c || !(await kartonZaEkipa(contactId, (c as { source: string | null }).source, sb))) return null;
  const { data, error } = await sb
    .from("contact_activities")
    .select(LEAD_TOUCH_COLS)
    .eq("contact_id", contactId)
    .in("activity_type", TOUCH_TYPES)
    .not("title", "is", null)
    .neq("title", "")
    .order("occurred_at", { ascending: false })
    .order("id", { ascending: true })
    .limit(5);
  if (error) throw new Error(error.message);
  const rows = ((data ?? []) as unknown as LeadTouchDbRow[]).map(metadataOtKolony);
  return summarizeLeadActivities(rows).get(contactId)?.history ?? [];
}

export async function loadLeads(args: { status?: string | null; q?: string | null; who?: string | null; ot?: string | null; now?: Date }): Promise<LeadsView> {
  const sb = createServiceClient();
  const now = args.now ?? new Date();

  type C = {
    id: string;
    full_name: string | null;
    phone: string | null;
    email: string | null;
    company: string | null;
    business: string | null;
    stage: string;
    source: string | null;
    source_ref: string | null;
    created_at: string;
    owner_id: string | null;
    routed_to: string | null;
    next_followup_at: string | null;
    followup_status: string | null;
    deal_value_eur: number | null;
  };

  // 04.12.2026: изданието на човека е по записванията; „нови“ = записаните за изданието,
  // по което се звъни; „за канене“ — само докато има обявено предстоящо издание.
  const aktivno = activeZvaneneEdition(now);
  const predstoyashto = predstoyashtoIzdanie(now);
  const reklamni = await izklyucheniyaNaEkipa(sb);
  const contactsP = allRows<C>((from, to) =>
    sb
      .from("contacts")
      .select("id, full_name, phone, email, company, business, stage, source, source_ref, created_at, owner_id, routed_to, next_followup_at, followup_status, deal_value_eur")
      // Без личните контакти на Ивайло; рекламните, внесени от Хермес, са тук (17.12.2026, za-ekipa.ts).
      .or(orZaEkipa(reklamni))
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, to)
  );
  // Хората на Ивайло (Академия, говорил е сам, среща с него…) — виждат се, но с надпис „не му звъни“.
  // Скорост (15.12.2026): почва веднага щом дойдат картоните, успоредно с другите четения,
  // а не след най-бавното от тях. Същите картони, същото правило — само по-рано.
  const claimsP: Promise<Map<string, { label: string }>> = contactsP
    .then((contacts) =>
      loadIvailoClaims(
        contacts.rows.map((c) => ({ id: c.id, email: c.email, phone: c.phone, source: c.source, created_at: c.created_at })),
        { now },
        sb
      )
    )
    .catch((e) => {
      console.error("[liidove] ivailo claims", e instanceof Error ? e.message : e);
      return new Map<string, { label: string }>();
    });
  const [contacts, acts, bookings, metaLeads, members, regs, chipove, produktAkt, claims, bezIds, zatvoreni] = await Promise.all([
    contactsP,
    // Само нужните ключове от metadata (LEAD_TOUCH_COLS), не целия запис — 15.12.2026.
    allRows<LeadTouchDbRow>(
      (from, to) =>
        sb
          .from("contact_activities")
          .select(LEAD_TOUCH_COLS)
          .in("activity_type", TOUCH_TYPES)
          .order("occurred_at", { ascending: false })
          .order("id", { ascending: true })
          .range(from, to) as unknown as PromiseLike<{ data: LeadTouchDbRow[] | null; error: { message: string } | null }>
    ),
    allRows<{ status: string | null; scheduled_at: string; attendee_phone: string | null; attendee_email: string | null }>((from, to) =>
      sb.from("bookings").select("status, scheduled_at, attendee_phone, attendee_email").order("scheduled_at", { ascending: false }).order("id", { ascending: true }).range(from, to)
    ),
    allRows<{ meta_lead_id: string; campaign_name: string | null; ad_name: string | null; form_name: string | null }>((from, to) =>
      sb.from("meta_leads").select("meta_lead_id, campaign_name, ad_name, form_name").order("id", { ascending: true }).range(from, to)
    ),
    listMembers(),
    // Всички записвания (всички издания) — изданията на човека и „📞 За канене“.
    // От metadata — само изданието и датата (същият JSON тип), не целия запис (15.12.2026).
    allRows<{ contact_id: string; uebinar: string | null; date_iso: string | null }>(
      (from, to) =>
        sb
          .from("contact_activities")
          .select("contact_id, uebinar:metadata->uebinar, date_iso:metadata->date_iso")
          .eq("activity_type", "uebinar_registration")
          .order("id")
          .range(from, to) as unknown as PromiseLike<{ data: Array<{ contact_id: string; uebinar: string | null; date_iso: string | null }> | null; error: { message: string } | null }>
    ),
    horaZaChipove(aktivno).catch((e) => {
      console.error("[liidove] chipove", e instanceof Error ? e.message : e);
      return { doKraya: [] as string[], ostavat: [] as string[] };
    }),
    // Продуктът (07.12.2026): Meta заявките и записванията за програмата на всички.
    loadProduktAktivnosti(sb).catch((e) => {
      console.error("[liidove] produkt", e instanceof Error ? e.message : e);
      return new Map<string, ProduktAktivnost[]>();
    }),
    claimsP,
    // 16.12.2026: кой търси само безплатно (по формата).
    loadBezplatnoIds(sb).catch((e) => {
      console.error("[liidove] bezplatno", e instanceof Error ? e.message : e);
      return new Set<string>();
    }),
    // ✅ Затворен + 📆 разсрочено (18.12.2026, Сезер).
    loadZatvoreni(sb).catch(() => PRAZNI_ZATVORENI),
  ]);

  const regsPoKontakt = new Map<string, Array<{ uebinar: string | null; date_iso: string | null }>>();
  for (const r of regs.rows) {
    const red = { uebinar: r.uebinar ?? null, date_iso: r.date_iso ?? null };
    regsPoKontakt.set(r.contact_id, [...(regsPoKontakt.get(r.contact_id) ?? []), red]);
  }
  const doKrayaIds = new Set(chipove.doKraya);
  const ostavatIds = new Set(chipove.ostavat);
  const nameById = new Map(members.map((m) => [m.id, m.full_name]));
  const summary = summarizeLeadActivities(acts.rows.map(metadataOtKolony));
  const adByRef = new Map(metaLeads.rows.map((m) => [m.meta_lead_id, { campaign: m.campaign_name, ad: m.ad_name, form: m.form_name }]));

  const byPhone = new Map<string, LeadBookingRef[]>();
  const byEmail = new Map<string, LeadBookingRef[]>();
  for (const b of bookings.rows) {
    const ref = { status: String(b.status ?? ""), scheduled_at: b.scheduled_at };
    const k = phoneKey9(b.attendee_phone);
    if (k) byPhone.set(k, [...(byPhone.get(k) ?? []), ref]);
    const e = (b.attendee_email ?? "").trim().toLowerCase();
    if (e) byEmail.set(e, [...(byEmail.get(e) ?? []), ref]);
  }

  const afiliati = await afiliatEtiketi(sb, contacts.rows);
  const all: LeadRow[] = contacts.rows.map((c) => {
    const k = phoneKey9(c.phone);
    const e = (c.email ?? "").trim().toLowerCase();
    const seen = new Set<string>();
    const mine = [...(k ? byPhone.get(k) ?? [] : []), ...(e ? byEmail.get(e) ?? [] : [])].filter((b) => {
      const key = `${b.scheduled_at}|${b.status}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    const activity = summary.get(c.id) ?? null;
    const ad = c.source_ref ? adByRef.get(c.source_ref) ?? null : null;
    const m = meetingFacts(mine, now);
    const meet = m.upcoming ?? m.last;
    const moiRegs = regsPoKontakt.get(c.id) ?? [];
    const iz = izdanieOtZapisvaniya(moiRegs, c.source, IZDANIYA);
    return {
      id: c.id,
      name: (c.full_name ?? "").trim() || c.company?.trim() || c.phone || "Без име",
      phone: c.phone,
      email: c.email,
      company: c.company,
      business: c.business,
      source: sourceLabel(c.source, ad, c.source_ref, c.source_ref ? afiliati.get(c.source_ref) : null),
      uebinar: isUebinarSource(c.source) || moiRegs.length > 0,
      izdanie: iz.posledno,
      izdaniya: iz.izdaniya,
      zapisan: !!predstoyashto && iz.izdaniya.includes(predstoyashto.label) && moiRegs.length > 0,
      prateni: activity?.sentToWebinar === true,
      produkt: produktZaLiid({ source: c.source, company: c.company, business: c.business, ...signaliOtAktivnosti(produktAkt.get(c.id) ?? []) }),
      createdAt: c.created_at,
      status: leadStatus({ stage: c.stage, followupStatus: c.followup_status, activity, bookings: mine }, now),
      calls: activity?.calls ?? 0,
      eli: activity?.eli ?? 0,
      history: activity?.history ?? [],
      meeting: meet ? { at: meet.scheduled_at, status: meet.status, upcoming: meet === m.upcoming } : null,
      held: m.held,
      noShow: m.noShow,
      owner: c.owner_id ? nameById.get(c.owner_id) ?? null : null,
      setter: c.routed_to ? nameById.get(c.routed_to) ?? null : null,
      nextFollowup: c.next_followup_at,
      ivailo: claims.get(c.id)?.label ?? null,
      dealValue: c.deal_value_eur,
      bezplatno: bezIds.has(c.id),
      zatvoren: zatvoreni.poKarton(c.id),
      neSeZvani: neSeZvaniZaProdazhba({
        bezplatno: bezIds.has(c.id),
        stage: c.stage,
        source: c.source,
        imaSreshta: mine.length > 0 || m.held > 0,
      }),
    };
  });

  const who = (args.who ?? "").trim();
  const q = (args.q ?? "").trim();
  const scoped = all.filter(
    (r) =>
      (!who || (who === "ivailo" ? !!r.ivailo || (!r.owner && !r.setter) : r.owner === who || r.setter === who)) &&
      (!q || matchesQuery(r, q))
  );

  const uebinar = scoped.filter((r) => r.uebinar).length;
  // „📞 За канене“ = темата „Пари с AI“ (source uebinar) МИНУС записаните за предстоящото
  // издание (Сезер, 02.12: старите сервизни лийдове като Meta формите за автоматизации
  // не са тази публика и не излизат тук; вече записаните — също). Няма обявено
  // предстоящо → няма за какво да се кани (04.12.2026).
  const zaKanene = (r: LeadRow) => !!predstoyashto && r.uebinar && !r.zapisan;
  const neuebinar = scoped.filter(zaKanene).length;
  // Старите и новите уебинарни — отделно (Сезер, 03.12: „има 193 и някои са от стария“).
  // 04.12.2026: „нови“ = записаните за изданието, по което се звъни (по записванията, не по source).
  const novi = (r: LeadRow) => r.uebinar && r.izdaniya.includes(aktivno.label) && regsPoKontakt.has(r.id);
  const stari = (r: LeadRow) => r.uebinar && !novi(r);
  const doKraya = (r: LeadRow) => doKrayaIds.has(r.id);
  const ostavat = (r: LeadRow) => ostavatIds.has(r.id);
  const uebinarNovi = scoped.filter(novi).length;
  const uebinarStari = scoped.filter(stari).length;
  const prateni = scoped.filter((r) => r.prateni).length;
  const poProdukt: Record<Produkt, number> = {
    ai_avtomatizacii: scoped.filter((r) => r.produkt === "ai_avtomatizacii").length,
    programa: scoped.filter((r) => r.produkt === "programa").length,
  };
  const inScope =
    args.ot === "uebinar"
      ? scoped.filter((r) => r.uebinar)
      : args.ot === "novi"
        ? scoped.filter(novi)
        : args.ot === "stari"
          ? scoped.filter(stari)
          : args.ot === "neuebinar"
            ? scoped.filter(zaKanene)
            : args.ot === "dokraya"
              ? scoped.filter(doKraya)
              : args.ot === "ostavat"
                ? scoped.filter(ostavat)
            : args.ot === "prateni"
              ? scoped.filter((r) => r.prateni)
              : args.ot === "firmi"
                ? scoped.filter((r) => r.produkt === "ai_avtomatizacii")
                : args.ot === "programa"
                  ? scoped.filter((r) => r.produkt === "programa")
                  : scoped;
  const counts = Object.fromEntries([["all", inScope.length], ...LEAD_STATUSES.map((s) => [s, 0])]) as Record<LeadStatus | "all", number>;
  for (const r of inScope) counts[r.status] += 1;

  const status = (LEAD_STATUSES as readonly string[]).includes(args.status ?? "") ? (args.status as LeadStatus) : null;
  const rows = status ? inScope.filter((r) => r.status === status) : inScope;

  const people = [...new Set(all.flatMap((r) => [r.owner, r.setter]).filter((n): n is string => !!n))]
    .sort((a, b) => a.localeCompare(b, "bg"))
    .map((name) => ({ id: name, name }));

  return {
    rows,
    counts,
    uebinar,
    neuebinar,
    zaKaneneLabel: predstoyashto?.label ?? null,
    aktivno: aktivno.label,
    uebinarNovi,
    uebinarStari,
    doKraya: scoped.filter(doKraya).length,
    ostavat: scoped.filter(ostavat).length,
    prateni,
    poProdukt,
    total: all.length,
    people,
    bezplatno: scoped.filter((r) => r.neSeZvani),
  };
}
