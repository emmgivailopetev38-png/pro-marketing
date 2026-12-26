// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { falshivaBaza } from "@/lib/dogovori/falshiva-baza";
import type { TeamActor } from "./session";

const h = vi.hoisted(() => ({
  baza: null as unknown as ReturnType<typeof import("@/lib/dogovori/falshiva-baza").falshivaBaza>,
  kontakt: null as { id: string } | null,
}));
const HORA = [
  { id: "k1", full_name: "Клоузър Едно", role: "sales", active: true },
  { id: "k2", full_name: "Клоузър Две", role: "sales", active: true },
  { id: "s1", full_name: "Сетър Едно", role: "setter", active: true },
  { id: "m1", full_name: "Мениджър Едно", role: "manager", active: true },
];
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => h.baza.klient }));
vi.mock("./repository", () => ({ listMembers: async () => HORA }));
vi.mock("./cancelled", () => ({ findContactByEmailOrPhone: async () => h.kontakt }));
vi.mock("./za-ekipa", () => ({ kartonZaEkipa: async (_i: string, s: string | null) => s === "meta_lead" }));
const { otkazSreshta, otkazSaobshtenie } = await import("./sreshti-dostap");

const kato = (id: string) => ({ kind: "member", name: "x", slug: id, member: HORA.find((x) => x.id === id)! }) as unknown as TeamActor;
const SHEF = { kind: "owner", name: "Шеф", slug: null, member: null } as unknown as TeamActor;
const NYAMA = "Срещата не е намерена.";
const sreshta = (raw: object) => (h.baza.t.bookings = [{ id: "b", attendee_email: null, attendee_phone: "0", cal_booking_id: null, raw_payload: raw }]);
const mozhe = async () => {
  const out: string[] = [];
  for (const m of HORA) if ((await otkazSreshta(kato(m.id), "b")) === null) out.push(m.id);
  return out;
};

beforeEach(() => {
  h.baza = falshivaBaza();
  h.kontakt = null;
});

describe("Кой пипа срещата", () => {
  it("срещата на клоузър: той, сетърът и мениджърът; колегата клоузър не", async () => {
    sreshta({ closer: { id: "k1", name: "Клоузър Едно" } });
    expect(await mozhe()).toEqual(["k1", "s1", "m1"]);
  });
  it("срещата на Ивайло: само който я е записал", async () => {
    sreshta({ closer: { id: null, name: null } });
    expect(await mozhe()).toEqual([]);
    sreshta({ closer: { id: null, name: null }, booked_by: { id: "s1", name: "Сетър Едно" } });
    expect(await mozhe()).toEqual(["s1"]);
  });
  it("клоузър, записал среща на колега, също може", async () => {
    sreshta({ closer: { id: "k1", name: "Клоузър Едно" }, booked_by: { id: "k2", name: "Клоузър Две" } });
    expect(await mozhe()).toEqual(["k1", "k2", "s1", "m1"]);
  });
  it("стара среща без записан водещ: по собственика на картона", async () => {
    sreshta({});
    expect(await mozhe()).toEqual([]);
    h.kontakt = { id: "c" };
    h.baza.t.contacts.push({ id: "c", owner_id: "k2" });
    expect(await mozhe()).toEqual(["k2", "s1", "m1"]);
  });
  it("Ивайло може всичко; няма среща: отказ", async () => {
    expect(await otkazSreshta(SHEF, "b")).toBeNull();
    expect(await otkazSreshta(kato("s1"), "b")).toBe(NYAMA);
  });
});

describe("„Изпратих“", () => {
  const prati = (o: object) => otkazSaobshtenie(kato("s1"), { bookingId: null, contactId: null, kind: "confirm", ...o });
  it("картонът трябва да е на екипа", async () => {
    h.baza.t.contacts.push({ id: "c", source: "bni" }, { id: "e", source: "meta_lead" });
    expect(await prati({ contactId: "c" })).toBe("Картонът не е намерен.");
    expect(await prati({ contactId: "nyama" })).toBe("Картонът не е намерен.");
    expect(await prati({ contactId: "e" })).toBeNull();
    expect(await prati({})).toBe(NYAMA);
  });
  it("след пропусната среща с Ивайло: само за същия човек", async () => {
    sreshta({ closer: { id: null, name: null } });
    h.baza.t.contacts.push({ id: "e", source: "meta_lead" });
    h.kontakt = { id: "e" };
    expect(await prati({ bookingId: "b", contactId: "e", kind: "noshow" })).toBeNull();
    expect(await prati({ bookingId: "b", contactId: "e", kind: "confirm" })).not.toBeNull();
    h.kontakt = { id: "drug" };
    expect(await prati({ bookingId: "b", contactId: "e", kind: "noshow" })).not.toBeNull();
  });
});
