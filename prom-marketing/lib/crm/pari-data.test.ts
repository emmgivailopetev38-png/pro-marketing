// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const otgovori = vi.hoisted(() => ({ debts: {} as unknown, cash_movements: {} as unknown }));
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({
    from: (t: "debts" | "cash_movements") => {
      // Веригата на заявката: всяко звено връща себе си, а await дава подготвения отговор.
      const z: Record<string, unknown> = { then: (f: (x: unknown) => unknown) => Promise.resolve(otgovori[t]).then(f) };
      for (const m of ["select", "neq", "order", "gte", "limit"]) z[m] = () => z;
      return z;
    },
  }),
}));

import { loadPari } from "./pari-data";

const SEGA = new Date("2026-12-24T10:00:00Z");
const NARED = { data: [], error: null };
const PADNALA = { data: null, error: { message: "relation does not exist" } };

describe("loadPari казва, че заявка е паднала", () => {
  beforeEach(() => void Object.assign(otgovori, { debts: NARED, cash_movements: NARED }));

  it("нито един кредит и нито едно движение не са грешка", async () => {
    const p = await loadPari(3, SEGA);
    expect(p.greshka).toBeUndefined();
    expect([p.debts, p.movements, p.totals.payableCompany]).toEqual([[], [], 0]);
  });
  it.each(["debts", "cash_movements"] as const)("паднала заявка към %s вдига greshka, а останалото е както преди", async (t) => {
    otgovori[t] = PADNALA;
    const { greshka, ...p } = await loadPari(3, SEGA);
    expect(greshka).toBe(true);
    otgovori[t] = NARED;
    expect(p).toEqual(await loadPari(3, SEGA));
  });
});
