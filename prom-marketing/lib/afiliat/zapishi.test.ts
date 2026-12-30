import { beforeEach, expect, it, vi } from "vitest";
import type { Afiliat } from "./baza";

/* Кога екипът получава „звънни му днес“: при „Запиши клиент“ веднага, при бързото записване само ако часът не мине. */

const h = vi.hoisted(() => ({ ekip: vi.fn<(v: unknown) => Promise<void>>(async () => {}), route: vi.fn(async () => null) }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/contacts/repository", () => ({ upsertContactAndLog: async () => ({ contact_id: "c1" }) }));
vi.mock("@/lib/team/notify", () => ({ notifyTeamNewLead: h.ekip }));
vi.mock("@/lib/team/ruchen-liid", () => ({ nameriVBazata: async () => null }));
vi.mock("@/lib/team/routing", () => ({ routeNewLead: h.route }));
vi.mock("./saobshtenia", () => ({ tgPreporaka: async () => {} }));
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({
    from: (t: string) => {
      const q: Record<string, unknown> = {
        maybeSingle: async () => ({ data: t === "contacts" ? { source: "afiliat", source_ref: "af1", created_at: new Date().toISOString() } : null, error: null }),
        single: async () => ({ data: { id: "kl1" }, error: null }),
        then: (f: (v: unknown) => unknown) => Promise.resolve({ data: [], count: 0, error: null }).then(f),
      };
      for (const m of ["select", "eq", "gte", "limit", "insert", "update"]) q[m] = () => q;
      return q;
    },
  }),
}));

import { zapishiKlient } from "./zapishi";

const A = { id: "af1", full_name: "Мария Иванова", city: "Русе", phone: "0888111222", phone_key: "888111222", test: false } as Afiliat;
const K = { ime: "Петър", telefon: "0888999000", phoneKey: "888999000", firma: null, grad: null, deynost: null, belezhka: "Иска AI.", govoriliNa: "2026-12-30" };
beforeEach(() => {
  h.ekip.mockClear();
  h.route.mockClear();
});

it("„Запиши клиент“: известието до екипа е както досега", async () => {
  expect(await zapishiKlient(A, K)).toEqual({ ok: true, sastoyanie: "priet", id: "kl1" });
  expect(h.ekip).toHaveBeenCalledOnce();
  expect(h.ekip.mock.calls[0][0]).toMatchObject({
    podzaglavie: "Мария Иванова (Русе) вече е говорил с човека. Звънни му днес и кажи, че се обаждаш по препоръка.",
    extra: expect.arrayContaining([{ label: "Какво са си говорили", value: "Иска AI." }]),
  });
});

it("бързото записване: „звънни му“ не тръгва, но се връща за случая, в който часът не мине", async () => {
  const r = await zapishiKlient(A, { ...K, belezhka: "Записан час по чат.", sledvaChas: true });
  expect(h.route).toHaveBeenCalledOnce();
  expect(h.ekip).not.toHaveBeenCalled();
  if (!r.ok) throw new Error(r.greshka);
  await r.izvesti?.();
  expect(h.ekip.mock.calls[0][0]).toMatchObject({ podzaglavie: expect.stringContaining("часът не се записа. Звънни му днес") });
  expect(JSON.stringify(h.ekip.mock.calls[0][0])).not.toContain("Записан час по чат");
});
