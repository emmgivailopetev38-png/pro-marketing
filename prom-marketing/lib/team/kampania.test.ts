import { beforeEach, describe, expect, it, vi } from "vitest";

/* loadKampania чете срещите със следа от /kampania. Тук базата е подменена: важни са трите неща,
   които четенето решава само: преместените срещи, етапът на картона и какво излиза при грешка. */

type Red = Record<string, unknown> & { id: string };
const h = vi.hoisted(() => ({
  sSleda: [] as Record<string, unknown>[],
  vsichki: [] as Record<string, unknown>[],
  greshka: null as string | null,
  etapi: {} as Record<string, string>,
  filtri: [] as unknown[][],
  poId: [] as string[][],
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({
    from: () => ({
      select: () => {
        const spisak = {
          not: (...a: unknown[]) => (h.filtri.push(["not", ...a]), spisak),
          gte: (...a: unknown[]) => (h.filtri.push(["gte", ...a]), spisak),
          lte: (...a: unknown[]) => (h.filtri.push(["lte", ...a]), spisak),
          order: () => spisak,
          range: async () => (h.greshka ? { data: null, error: { message: h.greshka } } : { data: h.sSleda, error: null }),
          in: async (_kolona: string, ids: string[]) => {
            h.poId.push(ids);
            return { data: h.vsichki.filter((r) => ids.includes(String(r.id))), error: null };
          },
        };
        return spisak;
      },
    }),
  }),
}));
vi.mock("./sreshta-kontakt", () => ({
  loadOwnedKontakti: async () => ({ find: (phone: string | null) => (phone && h.etapi[phone] ? { id: "k", owner_id: null, source: null, company: null, business: null, stage: h.etapi[phone] } : null) }),
}));

import { loadKampania } from "./kampania";

const SEGA = new Date("2027-01-10T12:00:00Z");
const PERIOD = { from: "2027-01-01T00:00:00Z", to: "2027-01-10T12:00:00Z" };
const SLEDA = { ot: "vsl-1", utm: { utm_source: "facebook" }, fbclid: true };
const red = (v: Partial<Red> & { id: string }): Red => ({
  attendee_name: "Мария Иванова",
  attendee_phone: "0888123456",
  attendee_email: "maria@example.com",
  business: "Салон",
  scheduled_at: "2027-01-05T12:00:00Z",
  created_at: "2027-01-03T09:00:00Z",
  status: "accepted",
  raw_payload: { source: "booking", kampania: SLEDA, closer: { id: "m-teo", name: "Теодор Иванов", at: "", by: "сайта" } },
  ...v,
});

beforeEach(() => {
  Object.assign(h, { sSleda: [], vsichki: [], greshka: null, etapi: {}, filtri: [], poId: [] });
});

describe("loadKampania: записаните през календара на кампанията", () => {
  it("чете само срещите със следа, записани в периода", async () => {
    h.sSleda = [red({ id: "b1" })];
    const d = await loadKampania(PERIOD, SEGA);
    expect(h.filtri).toEqual([
      ["not", "raw_payload->>kampania", "is", null],
      ["gte", "created_at", PERIOD.from],
      ["lte", "created_at", PERIOD.to],
    ]);
    expect(d?.link).toBe("https://promarketing.pw/kampania");
    expect(d?.sreshti).toEqual([
      { id: "b1", zapisanNa: "2027-01-03T09:00:00Z", sreshtaNa: "2027-01-05T12:00:00Z", ime: "Мария Иванова", biznes: "Салон", etiket: "vsl-1", podrobno: "source: facebook · клик от Facebook/Instagram", vodi: "Теодор Иванов", sastoyanie: "bez_izhod" },
    ]);
    expect(d?.poEtiket).toMatchObject([{ etiket: "vsl-1", zapisani: 1, bezIzhod: 1 }]);
  });

  it("преместена от картона: показва се с новия час и изход, под същия източник и със стария ден на записване", async () => {
    const star = red({ id: "b1", status: "cancelled", raw_payload: { source: "booking", kampania: SLEDA, moved_to: { booking_id: "b2", at: "2027-01-07T12:00:00Z" } } });
    const nov = red({ id: "b2", created_at: "2027-01-05T10:00:00Z", scheduled_at: "2027-01-07T12:00:00Z", raw_payload: { source: "ekip", outcome: "closed", closer: { id: "m-geo", name: "Георги Мандаджиев", at: "", by: "Георги" } } });
    h.sSleda = [star];
    h.vsichki = [star, nov];
    const d = await loadKampania(PERIOD, SEGA);
    expect(h.poId).toEqual([["b2"]]);
    expect(d?.sreshti).toEqual([expect.objectContaining({ id: "b2", zapisanNa: "2027-01-03T09:00:00Z", sreshtaNa: "2027-01-07T12:00:00Z", etiket: "vsl-1", vodi: "Георги Мандаджиев", sastoyanie: "zatvorena" })]);
    expect(d?.obshto).toMatchObject({ zapisani: 1, provedeni: 1, zatvoreni: 1, otmeneni: 0 });
  });

  it("новият ред не се намира: старият остава както е (отменена)", async () => {
    h.sSleda = [red({ id: "b1", status: "cancelled", raw_payload: { kampania: SLEDA, moved_to: { booking_id: "b9" } } })];
    const d = await loadKampania(PERIOD, SEGA);
    expect(d?.sreshti).toMatchObject([{ id: "b1", sastoyanie: "otmenena" }]);
  });

  it("човекът пак се е записал през календара: новият ред носи своя следа и се брои веднъж", async () => {
    const star = red({ id: "b1", status: "cancelled", raw_payload: { kampania: SLEDA, moved_to: { booking_id: "b2" } } });
    const nov = red({ id: "b2", created_at: "2027-01-04T09:00:00Z", scheduled_at: "2027-01-12T12:00:00Z", raw_payload: { kampania: { ot: "banner-2", utm: {}, fbclid: false } } });
    h.sSleda = [nov, star];
    h.vsichki = [star, nov];
    const d = await loadKampania(PERIOD, SEGA);
    expect(d?.sreshti).toMatchObject([{ id: "b2", etiket: "banner-2", sastoyanie: "predstoi" }]);
    expect(d?.obshto.zapisani).toBe(1);
  });

  it("оферта на срещата, после платил (картонът е won): затворена", async () => {
    h.sSleda = [red({ id: "b1", raw_payload: { kampania: SLEDA, outcome: "offered" } })];
    h.etapi = { "0888123456": "won" };
    expect((await loadKampania(PERIOD, SEGA))?.sreshti[0].sastoyanie).toBe("zatvorena");
    h.etapi = {};
    expect((await loadKampania(PERIOD, SEGA))?.sreshti[0].sastoyanie).toBe("oferta");
  });

  it("никой не се е записал: празен раздел с линка; грешка от базата: null", async () => {
    expect(await loadKampania(PERIOD, SEGA)).toMatchObject({ link: "https://promarketing.pw/kampania", sreshti: [], poEtiket: [] });
    h.greshka = "timeout";
    expect(await loadKampania(PERIOD, SEGA)).toBeNull();
  });
});
