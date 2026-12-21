import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import { isLiveBooking } from "@/lib/crm/booking-status";
import { listMembers } from "./repository";
import { loadOwnedKontakti, sreshtaInfo } from "./sreshta-kontakt";
import { outcomesByBooking } from "./izhodi-rules";
import { readMeetingNotes, type MeetingNote } from "./sreshta-belezhki";
import {
  bukerNaSreshta,
  izhodNaSreshta,
  posledenZvanSled,
  setterDqSreshti,
  vidimaZa,
  type PosledenZvan,
  type SreshtaZaFiltar,
  type ZvanRed,
} from "./sreshti-filtar-rules";
import type { TeamMember } from "./types";
import { loadBukval, PRAZEN_BUKVAL } from "./bukval";
import { drugBukval } from "./bukval-rules";
import { loadZatvoreni, PRAZNI_ZATVORENI } from "./zatvoreni";
import type { ZatvorenChip } from "./zatvoren-rules";

/**
 * Срещите за филтрите в „💜 Срещите“ (09.12.2026, Сезер): последните 30 дни и
 * предстоящите, всяка с кой я е букнал, за кое е (🏢/🎓), кой я води, как е минала
 * и дали последното обаждане след записването е „не вдигна“. Правилата са в
 * sreshti-filtar-rules.ts; тук е само четенето.
 */

export interface SreshtaFiltarRed extends SreshtaZaFiltar {
  id: string;
  ime: string;
  phone: string | null;
  whenIso: string;
  createdIso: string;
  status: string;
  business: string | null;
  closerId: string | null;
  closer: string | null;
  /** линкът за срещата (bookings.meeting_url), ако го има — за „📋 Текст за Viber група“ */
  meetingUrl?: string | null;
  /** последното обаждане след записването (call), ако има */
  zvan: PosledenZvan | null;
  notes: MeetingNote[];
  /** коя поред е срещата на човека — „записа 2-рата среща: Джордж“ (18.12.2026) */
  poredna?: number | null;
  /** ✅ Затворен лийд (етап won) — чипът */
  zatvoren?: ZatvorenChip | null;
}

export const SRESHTI_DNI_NAZAD = 30;
export const SRESHTI_DNI_NAPRED = 45;

const DAY = 86_400_000;
/** id-та в един `.in()` — дълъг списък чупи адреса (като в produkt-db.ts) */
const NA_ZAYAVKA = 150;

type BookingRow = {
  id: string;
  attendee_name: string | null;
  attendee_phone: string | null;
  attendee_email: string | null;
  scheduled_at: string;
  created_at: string;
  status: string | null;
  business: string | null;
  cal_booking_id: string | null;
  meeting_url?: string | null;
  raw_payload: Record<string, unknown> | null;
};

type AktRed = ZvanRed & { id: string; contact_id: string };

export async function loadSreshtiZaFiltar(
  now: Date = new Date(),
  viewer: "owner" | "member" = "member",
  given?: { members?: TeamMember[] }
): Promise<SreshtaFiltarRed[]> {
  const sb = createServiceClient();
  const [bookings, members, index] = await Promise.all([
    allRows<BookingRow>((from, to) =>
      sb
        .from("bookings")
        .select("id, attendee_name, attendee_phone, attendee_email, scheduled_at, created_at, status, business, cal_booking_id, meeting_url, raw_payload")
        .gte("scheduled_at", new Date(now.getTime() - SRESHTI_DNI_NAZAD * DAY).toISOString())
        .lte("scheduled_at", new Date(now.getTime() + SRESHTI_DNI_NAPRED * DAY).toISOString())
        .order("scheduled_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to)
    ),
    given?.members ? Promise.resolve(given.members) : listMembers(),
    loadOwnedKontakti(sb, { all: true }),
  ]);
  if (bookings.error) console.error("[sreshti-filtar] срещите:", bookings.error);
  // Преместената е заменена от новия час — брои се веднъж, с новия.
  const rows = bookings.rows.filter((b) => !(b.raw_payload ?? {}).moved_to);
  if (rows.length === 0) return [];

  const [info, bukvalIdx, zatvoreni] = await Promise.all([
    sreshtaInfo(
      sb,
      rows.map((b) => ({ id: b.id, phone: b.attendee_phone, email: b.attendee_email, raw_payload: b.raw_payload })),
      { index, members }
    ),
    // 👤 Букна (лийдът) и ✅ Затворен — 18.12.2026, Сезер.
    loadBukval(sb, members).catch(() => PRAZEN_BUKVAL),
    loadZatvoreni(sb).catch(() => PRAZNI_ZATVORENI),
  ]);
  const kontakt = new Map(rows.map((b) => [b.id, index.find(b.attendee_phone, b.attendee_email)]));

  // Обажданията и изходите — на хората от срещите (по картона) и на самите срещи (metadata.booking_id:
  // „📵 Не вдигна“ / „✅ Вдигна“ и изходът), за да не зависи от това кой от два еднакви картона е намерен.
  const kontaktIds = [...new Set([...kontakt.values()].filter(Boolean).map((k) => k!.id))];
  const odIso = new Date(Math.min(...rows.map((b) => Date.parse(b.created_at) || now.getTime())) - DAY).toISOString();
  const parcheta = (list: string[]) => {
    const out: string[][] = [];
    for (let i = 0; i < list.length; i += NA_ZAYAVKA) out.push(list.slice(i, i + NA_ZAYAVKA));
    return out;
  };
  const chetene = (kolona: "contact_id" | "metadata->>booking_id", chunk: string[]) =>
    allRows<AktRed>((from, to) =>
      sb
        .from("contact_activities")
        .select("id, contact_id, activity_type, occurred_at, title, created_by, metadata")
        .in(kolona, chunk)
        .in("activity_type", ["call", "meeting_outcome"])
        .gte("occurred_at", odIso)
        .order("id", { ascending: true })
        .range(from, to)
    );
  const pages = await Promise.all([
    ...parcheta(kontaktIds).map((c) => chetene("contact_id", c)),
    ...parcheta(rows.map((b) => b.id)).map((c) => chetene("metadata->>booking_id", c)),
  ]);
  const akt = new Map<string, AktRed>();
  for (const p of pages) {
    if (p.error) console.error("[sreshti-filtar] активностите:", p.error);
    for (const a of p.rows) akt.set(a.id, a);
  }
  const vsichki = [...akt.values()];
  const izhodOtAkt = outcomesByBooking(vsichki);
  const setterDq = setterDqSreshti(vsichki);
  const poKontakt = new Map<string, AktRed[]>();
  const poSreshta = new Map<string, AktRed[]>();
  for (const a of vsichki) {
    poKontakt.set(a.contact_id, [...(poKontakt.get(a.contact_id) ?? []), a]);
    const bid = typeof a.metadata?.booking_id === "string" ? a.metadata.booking_id : "";
    if (bid) poSreshta.set(bid, [...(poSreshta.get(bid) ?? []), a]);
  }

  const out: SreshtaFiltarRed[] = [];
  for (const b of rows) {
    const raw = b.raw_payload ?? {};
    const k = kontakt.get(b.id) ?? null;
    const i = info.get(b.id);
    const status = String(b.status ?? "");
    const izhod = izhodNaSreshta({
      status,
      rawOutcome: raw.outcome,
      aktIzhod: izhodOtAkt.get(b.id) ?? null,
      setterDq: setterDq.has(b.id),
      stage: k?.stage ?? null,
    });
    const zvanove = [...new Map([...(k ? poKontakt.get(k.id) ?? [] : []), ...(poSreshta.get(b.id) ?? [])].map((a) => [a.id, a])).values()];
    const zvan = posledenZvanSled(zvanove, b.created_at, now);
    const zhiva = izhod === null && isLiveBooking(status);
    const buker = bukerNaSreshta(raw, b.cal_booking_id, members);
    const bi = bukvalIdx.zaSreshta(b.id);
    const red: SreshtaFiltarRed = {
      id: b.id,
      ime: (b.attendee_name ?? "").trim() || "Без име",
      phone: b.attendee_phone,
      whenIso: b.scheduled_at,
      createdIso: b.created_at,
      status,
      business: b.business,
      closerId: i?.closerId ?? null,
      closer: i?.closer ?? null,
      meetingUrl: b.meeting_url ?? null,
      buker,
      bukval: drugBukval(buker, bi?.liid ?? null),
      poredna: bi?.poredna ?? null,
      zatvoren: zatvoreni.poChovek(b.attendee_email, b.attendee_phone),
      produkt: i?.produkt ?? null,
      izhod,
      predstoi: zhiva && Date.parse(b.scheduled_at) > now.getTime(),
      neVdigna: zhiva && zvan?.neVdigna === true,
      zvan,
      notes: readMeetingNotes(raw),
    };
    if (vidimaZa(red, viewer)) out.push(red);
  }
  return out;
}

