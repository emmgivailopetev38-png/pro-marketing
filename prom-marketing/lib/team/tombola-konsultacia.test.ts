import { afterEach, describe, expect, it, vi } from "vitest";
import { bookTombola, ePechelivsh } from "./tombola-konsultacia";

afterEach(() => vi.unstubAllEnvs());

describe("ePechelivsh", () => {
  it("познава печеливш от променливата, както и да е изписан номерът", () => {
    vi.stubEnv("TOMBOLA_PECHELIVSHI", "888000001, +359 888 000 002");
    for (const t of ["0888000001", "+359888000001", "0888 000 002"]) expect(ePechelivsh(t)).toBe(true);
    expect(ePechelivsh("0888000003")).toBe(false);
    expect(ePechelivsh("")).toBe(false);
  });

  it("без променлива или с празна стойност никой не е печеливш", async () => {
    for (const v of [undefined, "", " , ,"]) {
      vi.stubEnv("TOMBOLA_PECHELIVSHI", v);
      expect(ePechelivsh("0888000001")).toBe(false);
      expect(ePechelivsh("")).toBe(false);
    }
    const r = await bookTombola({ slot: "2026-12-07T13:00", name: "Проба", email: "proba@primer.bg", phone: "0888000001" });
    expect(r).toMatchObject({ ok: false, code: "ne_pechelivsh" });
  });
});
