import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Afiliat } from "./baza";

/* Записът от партньора срещу подменена база: чий е клиентът, лимитът, предстоящата среща. */

type Red = Record<string, unknown>;
const h = vi.hoisted(() => ({
  klient: null as Record<string, unknown> | null,
  kontakt: null as Record<string, unknown> | null,
  sreshti: [] as Record<string, unknown>[],
  drugImeil: [] as Record<string, unknown>[],
  broy: 0,
  padaBroy: false,
  filtri: [] as [string, string, unknown][],
  zapisi: [] as [string, string, unknown][],
  book: vi.fn(),
  zapishi: vi.fn(),
  slotove: ["2099-01-05T14:00"],
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/team/public-booking", () => ({ bookWithCloser: h.book, publicCloserSlots: async () => [{ slots: h.slotove }] }));
vi.mock("./zapishi", () => ({ zapishiKlient: h.zapishi }));
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({
    from: (t: string) => {
      let broene = false;
      const otgovor = (edin: boolean) => {
        if (t === "afiliat_klienti") return { data: h.klient, error: null };
        if (t === "bookings" && broene) return h.padaBroy ? { count: null, error: { message: "timeout" } } : { count: h.broy, error: null };
        if (t === "bookings") return { data: h.sreshti, error: null };
        return { data: edin ? h.kontakt : h.drugImeil, error: null };
      };
      const q: Record<string, unknown> = {
        maybeSingle: async () => otgovor(true),
        then: (f: (v: unknown) => unknown) => Promise.resolve(otgovor(false)).then(f),
        insert: (v: Red) => (h.zapisi.push([t, "insert", v]), Promise.resolve({ error: null })),
        update: (v: Red) => (h.zapisi.push([t, "update", v]), q),
      };
      for (const m of ["in", "gt", "order", "limit", "neq"]) q[m] = () => q;
      q.select = (_k: string, o?: { count?: string }) => ((broene = !!o?.count), q);
      for (const m of ["gte", "not"]) q[m] = (k: string, ...v: unknown[]) => (h.filtri.push([t, `${m} ${k}`, v.at(-1)]), q);
      q.eq = (k: string, v: unknown) => (h.filtri.push([t, k, v]), q);
      return q;
    },
  }),
}));

import { zapishiSreshta, zapishiSreshtaNov, zaSreshta } from "./sreshta";

const A = { id: "af1", full_name: "Мария Иванова", city: "Русе", phone: "0888111222", test: false } as Afiliat;
const SLOT = "2099-01-05T14:00";
const pusni = (a = A, imeil: string | null = null) => zapishiSreshta(a, "kl1", SLOT, imeil);

beforeEach(() => {
  Object.assign(h, {
    klient: { id: "kl1", person: "Петър Димитров", company: "Сервиз", industry: null, phone: "0888999000", kak: "forma", sastoyanie: "priet", contact_id: "c1" },
    kontakt: { id: "c1", phone: "+359888999000", email: null, stage: "lead", followup_status: "needs_call" },
    sreshti: [],
    drugImeil: [],
    broy: 0,
    padaBroy: false,
    filtri: [],
    zapisi: [],
    slotove: [SLOT],
  });
  h.zapishi.mockReset().mockResolvedValue({ ok: true, sastoyanie: "priet", id: "kl1" });
  h.book.mockReset().mockResolvedValue({ ok: true, bookingId: "b1", when: "пн 05.01, 14:00", closer: "Теодор", meetUrl: "https://meet.google.com/x", pokana: false });
});

describe("партньорът записва час", () => {
  it("записва през календара на сайта, с готовия картон и с името си; после следа в картона", async () => {
    expect(await pusni()).toEqual({ ok: true, chas: { slot: SLOT, meet: "https://meet.google.com/x" }, pokana: false });
    expect(h.filtri).toContainEqual(["afiliat_klienti", "afiliat_id", "af1"]);
    expect(h.book).toHaveBeenCalledWith(expect.objectContaining({ contactId: "c1", slot: SLOT, email: null, phone: "+359888999000", name: "Петър Димитров", zapisal: { vid: "afiliat", id: "af1", ime: "Мария Иванова", grad: "Русе" } }));
    expect(h.zapisi).toContainEqual(["contact_activities", "insert", expect.objectContaining({ contact_id: "c1", activity_type: "afiliat", metadata: expect.objectContaining({ kind: "sreshta", booking_id: "b1" }) })]);
    expect(h.zapisi).toContainEqual(["contacts", "update", { stage: "discovery" }]);
  });

  it.each<[string, () => void, RegExp]>([
    ["чужд клиент", () => (h.klient = null), /не можеш/],
    ["дошъл през линк", () => (h.klient = { ...h.klient, kak: "link" }), /не можеш/],
    ["чака „Признай“", () => (h.klient = { ...h.klient, sastoyanie: "dublikat" }), /не можеш/],
    ["спечелен", () => (h.kontakt = { ...h.kontakt, stage: "won" }), /затворен/],
    ["десет срещи за денонощие", () => (h.broy = 10), /до 10 срещи/],
    ["броят не се чете", () => (h.padaBroy = true), /не се записа/],
    ["има среща по телефона", () => (h.sreshti = [{ scheduled_at: "2099-01-04T12:00:00.000Z", attendee_phone: "0888 999 000", attendee_email: "bez-imeil@promarketing.pw", booked_by: null }]), /Вече има записана среща на/],
  ])("%s → нищо не се записва", async (_, nastroi, tekst) => {
    nastroi();
    const r = await pusni();
    expect(r).toMatchObject({ ok: false, greshka: expect.stringMatching(tekst) });
    expect(h.book).not.toHaveBeenCalled();
  });

  it("пробен профил не прави истинска среща", async () => {
    expect(await pusni({ ...A, test: true })).toMatchObject({ ok: false });
    expect(h.book).not.toHaveBeenCalled();
  });

  it("имейл на друг картон: срещата се записва без него и без покана, а партньорът не научава защо", async () => {
    h.drugImeil = [{ id: "c2" }];
    expect(await pusni(A, "Drug@Example.com")).toEqual({ ok: true, chas: { slot: SLOT, meet: "https://meet.google.com/x" }, pokana: false });
    // Консултантът вижда причината в бележката.
    expect(h.book).toHaveBeenCalledWith(expect.objectContaining({ contactId: "c1", email: null, note: "Имейлът drug@example.com е на друг картон в CRM-а" }));
  });

  it("свободен имейл отива в записа и поканата тръгва", async () => {
    h.book.mockResolvedValue({ ok: true, bookingId: "b1", when: "x", closer: "Теодор", meetUrl: null, pokana: true });
    expect(await pusni(A, "Petar@Example.com")).toMatchObject({ ok: true, pokana: true });
    expect(h.book).toHaveBeenCalledWith(expect.objectContaining({ email: "petar@example.com", note: null }));
  });

  it("лимитът брои самите срещи на партньора от последното денонощие, без отменените", async () => {
    const predi = Date.now();
    await pusni();
    expect(h.filtri).toContainEqual(["bookings", "raw_payload->booked_by->>id", "afiliat:af1"]);
    expect(h.filtri).toContainEqual(["bookings", "not status", "(cancelled,rejected)"]);
    const ot = h.filtri.find(([t, k]) => t === "bookings" && k === "gte created_at")![2] as string;
    expect(Math.abs(Date.parse(ot) - (predi - 86_400_000))).toBeLessThan(5_000);
  });

  it("зает час: отговорът на календара стига до него, следа няма", async () => {
    h.book.mockResolvedValue({ ok: false, code: "taken", error: "Този час току-що беше зает. Избери друг." });
    expect(await pusni()).toEqual({ ok: false, greshka: "Този час току-що беше зает. Избери друг." });
    expect(h.zapisi).toEqual([]);
  });
});

it("линкът на среща, която не е записал той, не му се показва", async () => {
  const s = { scheduled_at: "2099-01-05T12:00:00.000Z", meeting_url: "https://meet.google.com/x", attendee_phone: "0888999000", attendee_email: null };
  h.sreshti = [{ ...s, booked_by: { id: "m-sezer" } }];
  expect((await zaSreshta(A, "kl1"))?.predstoyashta).toEqual({ slot: SLOT, meet: null, moya: false });
  h.sreshti = [{ ...s, booked_by: { id: "afiliat:af1" } }];
  expect((await zaSreshta(A, "kl1"))?.predstoyashta).toEqual({ slot: SLOT, meet: "https://meet.google.com/x", moya: true });
});

describe("бързо записване по чат: нов човек и час наведнъж", () => {
  const NOV = { ime: "Петър Димитров", telefon: "0888999000", phoneKey: "888999000", firma: "Сервиз" };
  const nov = (a = A) => zapishiSreshtaNov(a, NOV, SLOT, null);

  it("първо клиентът, после часът му", async () => {
    expect(await nov()).toMatchObject({ ok: true, klientId: "kl1", chas: { slot: SLOT } });
    expect(h.zapishi).toHaveBeenCalledWith(A, expect.objectContaining({ ime: "Петър Димитров", firma: "Сервиз", belezhka: "Записан час по чат.", govoriliNa: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) }));
    expect(h.zapishi.mock.invocationCallOrder[0]).toBeLessThan(h.book.mock.invocationCallOrder[0]);
  });
  it("вече е при нас: час не се записва", async () => {
    h.zapishi.mockResolvedValue({ ok: true, sastoyanie: "dublikat", id: "kl9" });
    expect(await nov()).toEqual({ ok: false, vid: "dublikat", greshka: "Този човек вече е при нас. Ивайло ще прегледа и ще ти пише." });
    expect(h.book).not.toHaveBeenCalled();
  });
  it("зает час или пробен профил: и клиентът не се записва", async () => {
    expect(await nov({ ...A, test: true })).toMatchObject({ ok: false });
    h.slotove = [];
    expect(await nov()).toMatchObject({ ok: false, greshka: expect.stringMatching(/зает/) });
    expect(h.zapishi).not.toHaveBeenCalled();
  });
  it("часът пада след записа на клиента: връща кой е, за да се избере друг час", async () => {
    const izvesti = vi.fn(async () => {});
    h.zapishi.mockResolvedValue({ ok: true, sastoyanie: "priet", id: "kl1", izvesti });
    await nov();
    expect(izvesti).not.toHaveBeenCalled(); // часът мина: екипът научава от известието за срещата
    h.book.mockResolvedValue({ ok: false, code: "taken", error: "Този час току-що беше зает. Избери друг." });
    expect(await nov()).toMatchObject({ ok: false, klientId: "kl1", greshka: expect.stringMatching(/^Клиентът е записан, остава часът\./) });
    expect(izvesti).toHaveBeenCalledOnce(); // човекът не изпада
  });
});
