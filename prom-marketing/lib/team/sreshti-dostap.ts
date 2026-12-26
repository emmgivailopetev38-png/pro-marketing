import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { findContactByEmailOrPhone } from "./cancelled";
import { listMembers } from "./repository";
import type { TeamActor } from "./session";
import { closerNaSreshta, readZamrazenCloser } from "./sreshta-closer-rules";
import { mozhePoSreshta, otkazPoSreshta } from "./sreshti-dostap-rules";
import { bukerNaSreshta } from "./sreshti-filtar-rules";
import type { MeetingMsgKind } from "./sreshta-saobshtenia";
import { kartonZaEkipa } from "./za-ekipa";

/** Проверката преди всяко писане по среща от /ekip. null = може; иначе грешката за екрана. Правилото е в sreshti-dostap-rules.ts. */

const NYAMA = "Срещата не е намерена.";

type Red = { attendee_email: string | null; attendee_phone: string | null; raw_payload: unknown; cal_booking_id: string | null };

async function chetiSreshta(bookingId: string): Promise<Red | null> {
  const { data } = await createServiceClient()
    .from("bookings")
    .select("attendee_email, attendee_phone, raw_payload, cal_booking_id")
    .eq("id", bookingId)
    .maybeSingle();
  return (data as Red | null) ?? null;
}

async function otkazZa(actor: Extract<TeamActor, { kind: "member" }>, b: Red): Promise<string | null> {
  const members = await listMembers();
  const byId = new Map(members.map((m) => [m.id, m]));
  // Замразеният в срещата клоузър; стара среща без него: собственикът на картона (както в календара).
  let owner = null;
  if (readZamrazenCloser(b.raw_payload) === undefined) {
    const k = await findContactByEmailOrPhone(b.attendee_email, b.attendee_phone).catch(() => null);
    if (k) {
      const { data } = await createServiceClient().from("contacts").select("owner_id").eq("id", k.id).maybeSingle();
      const ownerId = (data as { owner_id: string | null } | null)?.owner_id ?? null;
      owner = ownerId ? byId.get(ownerId) ?? null : null;
    }
  }
  const { closerId } = closerNaSreshta(b.raw_payload, owner, byId);
  const raw = b.raw_payload && typeof b.raw_payload === "object" ? (b.raw_payload as Record<string, unknown>) : null;
  const zapisalId = bukerNaSreshta(raw, b.cal_booking_id, members).memberId;
  // И бивш клоузър води среща на екипа, както в историята на календара.
  const ekipIds = new Set(members.filter((m) => m.role !== "owner").map((m) => m.id));
  return mozhePoSreshta(actor.member, { closerId, zapisalId }, ekipIds) ? null : otkazPoSreshta(actor.member.role);
}

export async function otkazSreshta(actor: TeamActor, bookingId: string): Promise<string | null> {
  if (actor.kind === "owner") return null;
  const b = await chetiSreshta(bookingId);
  return b ? otkazZa(actor, b) : NYAMA;
}

/**
 * „Изпратих“: срещата по същото правило, картонът да е на екипа. Съобщението след пропусната
 * среща тръгва от картата в „🙈 Не се яви“, където човекът вече е за нов час при екипа; затова
 * там стига срещата да е на същия човек.
 */
export async function otkazSaobshtenie(
  actor: TeamActor,
  a: { bookingId: string | null; contactId: string | null; kind: MeetingMsgKind }
): Promise<string | null> {
  if (actor.kind === "owner") return null;
  if (a.contactId) {
    const sb = createServiceClient();
    const { data: c } = await sb.from("contacts").select("source").eq("id", a.contactId).maybeSingle();
    if (!c || !(await kartonZaEkipa(a.contactId, (c as { source: string | null }).source, sb, true))) return "Картонът не е намерен.";
  }
  if (!a.bookingId) return a.contactId ? null : NYAMA;
  const b = await chetiSreshta(a.bookingId);
  if (!b) return NYAMA;
  const otkaz = await otkazZa(actor, b);
  if (!otkaz || a.kind !== "noshow" || !a.contactId) return otkaz;
  const k = await findContactByEmailOrPhone(b.attendee_email, b.attendee_phone).catch(() => null);
  return k?.id === a.contactId ? null : otkaz;
}
