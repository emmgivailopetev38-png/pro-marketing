// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { falshivaBaza } from "@/lib/dogovori/falshiva-baza";

/** Отказът от lib/team/sreshti-dostap.ts спира всяко писане по срещата, преди базата да е пипната. */
const h = vi.hoisted(() => ({
  baza: null as unknown as ReturnType<typeof import("@/lib/dogovori/falshiva-baza").falshivaBaza>,
  otkaz: "отказ" as string | null,
  zapisi: 0,
}));
const B = "33333333-3333-4333-8333-333333333333";
const actor = (id: string, role: string) =>
  ({ kind: "member", name: id, slug: id, member: { id, full_name: id, role, slug: id, permissions: null, active: true, org: null } }) as never;
let koi = actor("m1", "manager");
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/server", async (o) => ({ ...(await o<object>()), after: () => {} }));
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => h.baza.klient }));
vi.mock("@/lib/team/session", () => ({ getTeamActor: async () => koi, requireTeamActor: async () => koi }));
vi.mock("@/lib/team/sreshti-dostap", () => ({ otkazSreshta: async () => h.otkaz, otkazSaobshtenie: async () => h.otkaz }));
vi.mock("@/lib/crm/repository", async (o) => ({ ...(await o<object>()), recordActivity: async () => (h.zapisi++, { error: null }) }));
const s = await import("@/lib/team/sreshti");
const { meetingCallAction } = await import("./sreshti-actions");

const AT = "2026-12-20T10:00:00.000Z";
const nachalo = () => ({ id: B, status: "accepted", scheduled_at: "2027-01-05T10:00:00Z", attendee_name: "Х", attendee_email: null, attendee_phone: null, raw_payload: { ekip_notes: [], team_notes: [], notes: "" } });

beforeEach(() => {
  h.baza = falshivaBaza();
  h.baza.t.bookings = [nachalo()];
  Object.assign(h, { otkaz: "отказ", zapisi: 0 });
  koi = actor("m1", "manager");
});

describe("Писане по срещата", () => {
  it("отмяна, бележка, „Изпратих“ и обаждане спират при отказ", async () => {
    const f = new FormData();
    for (const [k, v] of Object.entries({ booking_id: B, izhod: "no_answer", outcome: "no_answer", kind: "no_answer" })) f.set(k, v);
    const r = [
      await s.cancelMeetingByTeam(koi, B),
      await s.saveMeetingNote({ actor: koi, bookingId: B, text: "проба" } as never),
      await s.markMessageSent({ actor: koi, bookingId: B, contactId: null, kind: "confirm", text: "проба" }),
      await meetingCallAction(null as never, f),
    ];
    for (const x of r) expect(x).toMatchObject({ ok: false, error: "отказ" });
    expect(h.baza.t.bookings).toEqual([nachalo()]);
    expect(h.zapisi).toBe(0);
  });
  it("без отказ бележката се записва; после мениджърът пипа чужда само по среща на екипа, авторът своята винаги", async () => {
    h.otkaz = null;
    const n = await s.saveMeetingNote({ actor: actor("s1", "setter"), bookingId: B, text: "проба" } as never);
    expect(n.ok).toBe(true);
    h.otkaz = "отказ";
    const smeni = (a: never) => s.changeMeetingNoteByTeam({ actor: a, bookingId: B, at: n.note?.at ?? AT, op: "edit", text: "ново" } as never);
    expect(await smeni(koi)).toMatchObject({ ok: false, error: "отказ" });
    expect((await smeni(actor("s1", "setter"))).ok).toBe(true);
  });
});
