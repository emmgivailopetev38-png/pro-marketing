import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Баджът „⚠️ N без изход“ е в менюто на всяка страница (бележка 6, 15.12.2026): четем само
 * замразения клоузър от raw_payload, не целия raw_payload за до 500 реда. Числото — същото.
 */
const selects: string[] = [];
let rows: Array<Record<string, unknown>> = [];

vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({
    from: (table: string) => {
      const q = {
        select: (cols: string) => {
          if (table === "bookings") selects.push(cols);
          return q;
        },
        in: () => q,
        lt: () => q,
        order: () => q,
        limit: async () => ({ data: table === "bookings" ? rows : [], error: null }),
      };
      return q;
    },
  }),
}));
vi.mock("./repository", () => ({ listActiveMembers: vi.fn(async () => [{ id: "m-teo", role: "sales" }]) }));

import { hangingCount } from "./visyashti";
import type { TeamActor } from "./session";

describe("баджът „без изход“ — само нужното от raw_payload", () => {
  beforeEach(() => {
    selects.length = 0;
    rows = [
      // води го Теодор (замразен), картонът е при сетъра → брои се на Теодор
      { id: "1", scheduled_at: "2026-12-10T08:00:00Z", status: "accepted", attendee_email: "a@example.com", attendee_phone: null, closer: { id: "m-teo", name: "Теодор" } },
      // води го друг → не е негова
      { id: "2", scheduled_at: "2026-12-10T09:00:00Z", status: "accepted", attendee_email: "b@example.com", attendee_phone: null, closer: { id: "m-drug", name: "Друг" } },
      // стара, незамразена (ключа го няма) → по картона; картони няма → не
      { id: "3", scheduled_at: "2026-12-10T10:00:00Z", status: "accepted", attendee_email: "c@example.com", attendee_phone: null, closer: null },
    ];
  });

  it("не тегли целия raw_payload, а брои по замразения клоузър", async () => {
    const actor = { kind: "member", name: "Теодор", slug: "teo", member: { id: "m-teo", role: "sales" } } as unknown as TeamActor;
    const n = await hangingCount(actor, new Date("2026-12-15T10:00:00Z"));
    expect(n).toBe(1);
    expect(selects).toHaveLength(1);
    expect(selects[0]).toContain("closer:raw_payload->closer");
    expect(selects[0]).not.toMatch(/(^|,\s*)raw_payload(\s*,|$)/);
  });
});
