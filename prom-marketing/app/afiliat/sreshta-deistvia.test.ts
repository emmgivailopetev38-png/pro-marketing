// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

/* Действията срещу истинската lib/afiliat/sreshta.ts и подменени база, календар и „Запиши клиент“:
   бележката от скрипта за чат стига до клиента и до срещата. */

const h = vi.hoisted(() => ({ book: vi.fn(), zapishi: vi.fn() }));
const SLOT = "2099-01-05T14:00";
const ID = "00000000-0000-4000-8000-000000000001";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/afiliat/baza", () => ({ segashen: async () => ({ id: "af1", full_name: "Мария Иванова", city: "Русе", phone: "0888111222", test: false }) }));
vi.mock("@/lib/afiliat/limiti", () => ({ nadLimit: () => false }));
vi.mock("@/lib/afiliat/zapishi", () => ({ zapishiKlient: h.zapishi }));
vi.mock("@/lib/team/public-booking", () => ({ bookWithCloser: h.book, publicCloserSlots: async () => [{ slots: [SLOT] }] }));
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({
    from: (t: string) => {
      const red = {
        afiliat_klienti: { id: ID, person: "Петър Димитров", company: "сервиз", industry: null, phone: "0888999000", kak: "forma", sastoyanie: "priet", contact_id: "c1" },
        contacts: { id: "c1", phone: "+359888999000", email: null, stage: "lead", followup_status: null },
      }[t];
      const q: Record<string, unknown> = {
        maybeSingle: async () => ({ data: red, error: null }),
        then: (f: (v: unknown) => unknown) => Promise.resolve({ data: [], count: 0, error: null }).then(f),
      };
      for (const m of ["select", "not", "eq", "neq", "in", "gt", "gte", "order", "limit", "insert", "update"]) q[m] = () => q;
      return q;
    },
  }),
}));

const { zapishiSreshtaNaNov } = await import("./sreshta-deistvia");

const forma = (oshte: Record<string, string> = {}) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries({ slot: SLOT, znae: "on", ime: "Петър Димитров", telefon: "0888 999 000", firma: "сервиз", ...oshte })) fd.set(k, v);
  return fd;
};
const BELEZHKA = "Проблем: няма време · Цел: по-малко писане";

beforeEach(() => {
  h.zapishi.mockReset().mockResolvedValue({ ok: true, sastoyanie: "priet", id: ID });
  h.book.mockReset().mockResolvedValue({ ok: true, bookingId: "b1", when: "вт 05.01, 14:00", closer: "Теодор", meetUrl: null, pokana: false });
});

it("с бележка: стига до клиента и до срещата", async () => {
  expect(await zapishiSreshtaNaNov(null, forma({ belezhka: BELEZHKA }))).toMatchObject({ chas: { slot: SLOT }, klient: { id: ID } });
  expect(h.zapishi.mock.calls[0][1]).toMatchObject({ firma: "сервиз", belezhka: `Записан час по чат. ${BELEZHKA}` });
  expect(h.book.mock.calls[0][0]).toMatchObject({ note: BELEZHKA, contactId: "c1" });
});

it("без бележка е както преди", async () => {
  await zapishiSreshtaNaNov(null, forma());
  expect(h.zapishi.mock.calls[0][1].belezhka).toBe("Записан час по чат.");
  expect(h.book.mock.calls[0][0].note).toBeNull();
});

it("над 600 знака се реже", async () => {
  await zapishiSreshtaNaNov(null, forma({ belezhka: "а".repeat(900) }));
  expect(h.book.mock.calls[0][0].note).toHaveLength(600);
});

it("часът не мине от първия път: вторият опит пак носи бележката", async () => {
  h.book.mockResolvedValueOnce({ ok: false, code: "taken", error: "Този час току-що беше зает. Избери друг." });
  const s = await zapishiSreshtaNaNov(null, forma({ belezhka: BELEZHKA }));
  expect(s).toMatchObject({ klient: { id: ID }, greshka: expect.stringContaining("остава часът") });
  expect(await zapishiSreshtaNaNov(s, forma({ klient: ID, imeNaKlienta: "Петър Димитров", belezhka: BELEZHKA }))).toMatchObject({ chas: { slot: SLOT } });
  expect(h.zapishi).toHaveBeenCalledOnce();
  expect(h.book.mock.calls[1][0]).toMatchObject({ note: BELEZHKA });
});
