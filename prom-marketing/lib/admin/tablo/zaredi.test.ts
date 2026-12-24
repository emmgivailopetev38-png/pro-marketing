// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => {
    // Всяка заявка: веригата връща себе си, а await дава празен, но успешен отговор.
    const z: unknown = new Proxy({}, { get: (_, k) => (k === "then" ? (f: (x: unknown) => unknown) => Promise.resolve({ data: [], count: 0, error: null }).then(f) : () => z) });
    return z;
  },
}));
vi.mock("@/lib/team/dashboard", () => ({ loadDashboard: async () => null }));
const loadPari = vi.hoisted(() => vi.fn());
vi.mock("@/lib/crm/pari-data", () => ({ loadPari }));

import { zarediTablo } from "./zaredi";

const PRAZNO = { debts: [], movements: [], summaries: [] };
beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));
afterEach(() => void vi.restoreAllMocks());

it("празният списък кредити е истински, докато заявката не е паднала", async () => {
  loadPari.mockResolvedValueOnce(PRAZNO);
  expect((await zarediTablo()).pari).toEqual(PRAZNO);
});
it("паднала заявка или изключение в „Пари“: null, а таблото се зарежда", async () => {
  loadPari.mockResolvedValueOnce({ ...PRAZNO, greshka: true });
  expect((await zarediTablo()).pari).toBeNull();
  loadPari.mockRejectedValueOnce(new Error("няма връзка"));
  const v = await zarediTablo();
  expect([v.pari, v.greshki, v.kontakti]).toEqual([null, [], []]);
});
