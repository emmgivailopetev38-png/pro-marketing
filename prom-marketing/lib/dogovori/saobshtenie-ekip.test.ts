// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ sabitia: new Set<string>(), pisma: [] as string[], nishka: 0, pada: "", hora: [] as unknown[] }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/crm/repository", () => ({ recordAutomationEvent: async (a: { idempotency_key: string }) => (h.sabitia.has(a.idempotency_key) ? { id: a.idempotency_key, created: false } : (h.sabitia.add(a.idempotency_key), { id: a.idempotency_key, created: true })) }));
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => ({ from: () => ({ delete: () => ({ eq: async (_: string, id: string) => void h.sabitia.delete(id) }) }) }) }));
vi.mock("@/lib/email/resend", () => ({ sendEmail: async (p: { to: string }) => (p.to === h.pada ? { id: null, error: "не" } : (h.pisma.push(p.to), { id: "e", error: null })) }));
vi.mock("@/lib/team/messages", () => ({ postMessage: async () => (h.nishka++, { id: "m", error: null }) }));
vi.mock("@/lib/team/repository", () => ({ listActiveMembers: async () => h.hora }));
const { TEKST_SAOBSHTENIE, pusniSaobshtenieEkip } = await import("./saobshtenie-ekip");
const chlen = (id: string) => ({ id, full_name: id, role: "sales", email: `${id}@example.com`, permissions: {}, active: true, org: null });

beforeEach(() => {
  h.sabitia.clear();
  h.pisma.length = 0;
  h.nishka = 0;
  h.pada = "p2@example.com";
  h.hora = [chlen("p1"), chlen("p2")];
  vi.spyOn(console, "error").mockImplementation(() => {});
});

it("следващото натискане стига само до пропуснатите и новите, а нишката е една", async () => {
  expect(await pusniSaobshtenieEkip()).toEqual({ status: "prateno", pisma: 1, neuspeshni: 1 });
  h.pada = "";
  h.hora.push(chlen("p3"));
  expect(await pusniSaobshtenieEkip()).toEqual({ status: "prateno", pisma: 2, neuspeshni: 0 });
  expect(await pusniSaobshtenieEkip()).toEqual({ status: "veche" });
  expect(h.pisma).toEqual(["p1@example.com", "p2@example.com", "p3@example.com"]);
  expect(h.nishka).toBe(1);
});

it("казва всичко, което минава през Ивайло, без цени", () => {
  for (const x of ["хостингът е при нас", "записват разговори", "платил нещо преди подписването", "живее в чужбина", "човек без фирма", "Предай на Ивайло", "автоматично до него и до нас"]) expect(TEKST_SAOBSHTENIE).toContain(x);
  expect(TEKST_SAOBSHTENIE).not.toMatch(/€|евро(?!п)/);
});
