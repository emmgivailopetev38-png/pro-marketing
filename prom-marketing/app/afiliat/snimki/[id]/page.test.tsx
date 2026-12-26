// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ ekip: null as unknown, afiliat: null as unknown, obhvat: null as Set<string> | null, contact: "c1" as string | null, vKartona: true }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("404"); } }));
vi.mock("@/components/afiliat/Rama", () => ({ Glava: () => null, Karta: () => null }));
vi.mock("@/lib/afiliat/baza", () => ({ segashen: async () => h.afiliat }));
vi.mock("@/lib/team/session", () => ({ getTeamActor: async () => h.ekip }));
vi.mock("@/lib/team/messages", () => ({ partnerContactScope: async () => h.obhvat }));
vi.mock("@/lib/afiliat/snimki", () => ({
  belezhkaSasSnimki: async () => ({ id: "b", afiliat_id: "a1", contact_id: h.contact, tekst: "x", v_kartona: h.vKartona, created_at: "2026-12-26T10:00:00Z", klient: "Иван Примеров", firma: null, kak: "forma", afiliat: "А", grad: null, snimki: [] }),
}));
const { default: Page } = await import("./page");
const otvarya = () => Page({ params: Promise.resolve({ id: "b" }) }).then(() => true, (e: Error) => { if (e.message !== "404") throw e; return false; });

beforeEach(() => Object.assign(h, { ekip: { kind: "member" }, afiliat: null, obhvat: null, contact: "c1", vKartona: true }));

describe("Снимките към бележка", () => {
  it("нашите: щом бележката е в картона", async () => {
    expect(await otvarya()).toBe(true);
    h.vKartona = false;
    expect(await otvarya()).toBe(false);
  });
  it("външна фирма: само клиент от обхвата ѝ", async () => {
    h.obhvat = new Set(["drug"]);
    expect(await otvarya()).toBe(false);
    h.obhvat = new Set(["c1"]);
    expect(await otvarya()).toBe(true);
    h.contact = null;
    expect(await otvarya()).toBe(false);
  });
  it("Ивайло и авторът на бележката я отварят и без обхват", async () => {
    h.obhvat = new Set();
    h.afiliat = { id: "a1" };
    expect(await otvarya()).toBe(true);
    h.afiliat = null;
    h.ekip = { kind: "owner" };
    expect(await otvarya()).toBe(true);
  });
});
