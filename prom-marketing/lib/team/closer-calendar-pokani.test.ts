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

import { sendCloserInvite, sendLeadInvite, sendOwnerInvite } from "./closer-calendar";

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
