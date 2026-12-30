import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Трите покани от /booking тръгват успоредно (lib/team/public-booking.ts, Promise.all).
 * Всяка пише своя ключ в bookings.raw_payload с „чети → добави → запиши“. Без подреждане
 * (lib/team/po-red.ts) последният запис трие другите → на срещата на Петър Петров от 05.12
 * остана само owner_invite. Тук базата е подменена с бавна памет, за да се види надпреварата.
 */

type Row = { id: string; raw_payload: Record<string, unknown> } & Record<string, unknown>;
const db = new Map<string, Row>();
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({
    from: () => ({
      select: () => ({
        eq: (_c: string, id: string) => ({
          maybeSingle: async () => {
            await pause(5);
            const r = db.get(id);
            return { data: r ? JSON.parse(JSON.stringify(r)) : null, error: null };
          },
        }),
      }),
      update: (patch: Record<string, unknown>) => ({
        eq: async (_c: string, id: string) => {
          await pause(5);
          const r = db.get(id);
          if (r) db.set(id, { ...r, ...JSON.parse(JSON.stringify(patch)) });
          return { error: null };
        },
      }),
    }),
  }),
}));
vi.mock("@/lib/email/resend", () => ({ sendEmail: vi.fn(async () => ({ id: "mail-1", error: null })) }));
vi.mock("./closer", () => ({
  listClosers: vi.fn(async () => []),
  activeCloser: vi.fn(async () => null),
  meetUrlFor: vi.fn(() => "https://meet.google.com/teo-teo-teo"),
}));

vi.mock("./izvestie-closer", () => ({ izvestiKlouzara: vi.fn(async () => true) }));

import { sendCloserInvite, sendLeadInvite, sendOwnerInvite, syncCloserInvite } from "./closer-calendar";
import { prehvarliSreshta } from "./prehvarli-sreshta";
import { sendEmail } from "@/lib/email/resend";

describe("поканите от /booking не се трият една друга", () => {
  beforeEach(() => {
    db.clear();
    db.set("b1", {
      id: "b1",
      attendee_name: "Петър Петров",
      attendee_email: "petar@example.com",
      attendee_phone: "+359888000111",
      scheduled_at: "2026-12-10T08:00:00.000Z",
      status: "accepted",
      business: null,
      meeting_url: "https://meet.google.com/teo-teo-teo",
      raw_payload: { source: "booking", notes: "Записа се сам от /razgovor · води Теодор", closer: { id: "m-teo", name: "Теодор", at: "x", by: "сайта" } },
    });
  });

  it("успоредно пратени: и трите ключа остават, клоузърът е запазен", async () => {
    const r = await Promise.all([
      sendCloserInvite({ bookingId: "b1", why: "записа се сам от /razgovor", leadInvited: true, recipient: { name: "Теодор", email: "teo@example.com" } }),
      sendLeadInvite("b1"),
      sendOwnerInvite("b1", { closerName: "Теодор", bookedBy: "сайта (/booking)" }),
    ]);
    expect(r.every((x) => x.ok)).toBe(true);
    const raw = db.get("b1")!.raw_payload;
    expect(raw.closer_invite).toMatchObject({ to: "teo@example.com", cancelled_at: null });
    expect(raw.lead_invite).toMatchObject({ to: "petar@example.com" });
    expect(raw.owner_invite).toMatchObject({ closer: "Теодор", booked_by: "сайта (/booking)" });
    expect(raw.closer).toMatchObject({ id: "m-teo" });
  });
});

/**
 * Изход на минала среща от екипа (15.12.2026, бележка 2): в поканата на човека е останал стар час
 * напред → без флага `cancelParty` щеше да му прати „Срещата отпада“. С `bezPismoKamLead` — нищо към него.
 */
describe("изход на минала среща → нищо към човека", () => {
  const NOW = new Date("2026-12-15T10:00:00Z");
  const party = (uid: string, to: string) => ({ uid, seq: 0, to, start: "2026-12-20T08:00:00.000Z", sent_at: "2026-12-05T09:25:00Z", cancelled_at: null });
  beforeEach(() => {
    db.clear();
    vi.mocked(sendEmail).mockClear();
    db.set("b2", {
      id: "b2",
      attendee_name: "Петър Петров",
      attendee_email: "petar@example.com",
      attendee_phone: "+359888000111",
      scheduled_at: "2026-12-10T08:00:00.000Z",
      status: "cancelled",
      business: null,
      meeting_url: null,
      raw_payload: { lead_invite: party("klient-b2@promarketing.pw", "petar@example.com"), owner_invite: party("ekip-b2@promarketing.pw", "ivo@example.com") },
    });
  });

  it("с флага: поканата на човека не се пипа, на Ивайло се чисти", async () => {
    await syncCloserInvite("b2", NOW, { bezPismoKamLead: true });
    const to = vi.mocked(sendEmail).mock.calls.map((c) => (c[0] as { to: string }).to);
    expect(to).not.toContain("petar@example.com");
    const raw = db.get("b2")!.raw_payload as Record<string, { cancelled_at: string | null }>;
    expect(raw.lead_invite.cancelled_at).toBeNull();
    expect(raw.owner_invite.cancelled_at).not.toBeNull();
  });

  it("без флага (старото поведение) човекът щеше да получи „Срещата отпада“", async () => {
    await syncCloserInvite("b2", NOW);
    const to = vi.mocked(sendEmail).mock.calls.map((c) => (c[0] as { to: string }).to);
    expect(to).toContain("petar@example.com");
  });
});

/**
 * Картонът се връща при Ивайло (`closer: null`, бележка 4): поканата на стария клоузър се отменя
 * И ключът `closer_invite` се маха — иначе при следващото местене на часа nextInviteStep дава „move“
 * и поканата отива пак у стария клоузър.
 */
describe("върната при Ивайло → старият клоузър не получава нова покана при местене", () => {
  const NOW = new Date("2026-12-15T10:00:00Z");
  beforeEach(() => {
    db.clear();
    vi.mocked(sendEmail).mockClear();
    db.set("b3", {
      id: "b3",
      attendee_name: "Петър Петров",
      attendee_email: "petar@example.com",
      attendee_phone: "+359888000111",
      scheduled_at: "2026-12-20T08:00:00.000Z",
      status: "accepted",
      business: null,
      meeting_url: null,
      raw_payload: { closer_invite: { uid: "sreshta-b3@promarketing.pw", seq: 0, to: "teo@example.com", start: "2026-12-20T08:00:00.000Z", sent_at: "2026-12-05T09:25:00Z", cancelled_at: null } },
    });
  });

  it("отмяна към стария, ключът изчезва, местенето после не праща нищо на стария", async () => {
    await prehvarliSreshta({ bookingId: "b3", closer: null, by: "Ивайло", predi: "Теодор" });
    const posle = vi.mocked(sendEmail).mock.calls.map((c) => (c[0] as { to: string; subject: string }).to);
    expect(posle).toEqual(["teo@example.com"]); // само отмяната
    expect(db.get("b3")!.raw_payload).not.toHaveProperty("closer_invite");
    vi.mocked(sendEmail).mockClear();
    db.set("b3", { ...db.get("b3")!, scheduled_at: "2026-12-21T08:00:00.000Z" });
    await syncCloserInvite("b3", NOW);
    const to = vi.mocked(sendEmail).mock.calls.map((c) => (c[0] as { to: string }).to);
    expect(to).not.toContain("teo@example.com");
  });
});

/** Часът е запазен от партньор на /afiliat (30.12.2026): писмото до консултанта казва истината за поканата. */
describe("писмото до консултанта за клиент без имейл", () => {
  const sreshta = (booked_by?: Record<string, string>) =>
    db.set("b1", {
      id: "b1",
      attendee_name: "Петър Петров",
      attendee_email: "bez-imeil@promarketing.pw",
      attendee_phone: "+359888000111",
      scheduled_at: "2027-01-05T12:00:00.000Z",
      status: "accepted",
      business: null,
      meeting_url: "https://meet.google.com/teo-teo-teo",
      raw_payload: { source: "booking", ...(booked_by ? { booked_by } : {}) },
    });
  const pismo = async (why: string) => {
    vi.mocked(sendEmail).mockClear();
    await sendCloserInvite({ bookingId: "b1", why, leadInvited: false, recipient: { name: "Теодор", email: "teo@example.com" } });
    const [p] = vi.mocked(sendEmail).mock.calls[0];
    return `${p.html}\n${p.text}`;
  };
  beforeEach(() => db.clear());

  it("от партньор: няма имейл, поканата не е пратена, прати му линка; без Cal.com", async () => {
    sreshta({ id: "afiliat:af1", name: "Афилиейт Мария Иванова" });
    const t = await pismo("записа го афилиейт Мария Иванова (Русе)");
    expect(t).not.toContain("Cal.com");
    expect(t).toContain("Към срещата няма имейл на клиента и поканата до него не е пратена. Часът му е казан от партньора. Прати му линка за срещата по телефона или във Viber.");
    expect(t).toContain("Готово съобщение за Viber");
  });

  it("от екипа: текстът за отказания от Cal.com час е както преди", async () => {
    sreshta({ id: "m-teo", name: "Теодор" });
    const t = await pismo("часът е извън графика");
    expect(t).toContain("Cal.com не записа този час (часът е извън графика)");
    expect(t).toContain("Не мина през Cal.com: часът е извън графика.");
  });
});
