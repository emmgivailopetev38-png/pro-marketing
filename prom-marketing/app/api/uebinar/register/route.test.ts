// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  after: [] as Array<() => unknown>,
  allowed: vi.fn(async (..._a: unknown[]) => true),
  vednaga: vi.fn(async (_id: string) => null),
  zapis: vi.fn(async (..._a: unknown[]) => ({ already: false, activityId: "a1" as string | null, error: null })),
}));
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: (f: () => unknown) => void h.after.push(f) }));
vi.mock("@/lib/security/form-guard", () => ({ confirmationAllowed: h.allowed }));
vi.mock("@/lib/uebinar/izprashtane", () => ({ vednagaSledZapisvane: h.vednaga }));
vi.mock("@/lib/uebinar/zapisvane", () => ({ zapishiZaIzdanieto: h.zapis }));
vi.mock("@/lib/afiliat/zakachi", () => ({ zakachiOtLink: async () => {} }));
vi.mock("@/lib/email/resend", () => ({ sendEmail: async () => ({}) }));
vi.mock("@/lib/team/notify", () => ({ ownerEmail: () => "x@example.com", notifyTeamNewLead: async () => {} }));
vi.mock("@/lib/team/routing", () => ({ routeNewLead: async () => null }));
vi.mock("@/lib/meta/conversions-api", () => ({ sendCapiEvent: async () => ({ ok: true }) }));
vi.mock("@/lib/supabase/service", () => {
  const red = { id: "k1", full_name: "Мария", phone: "+359888123456", email: "maria@example.com", stage: "lead" };
  const q = { select: () => q, eq: () => q, in: () => q, limit: () => q, update: () => q, maybeSingle: async () => ({ data: red }) };
  return { createServiceClient: () => ({ from: () => q }) };
});

import { POST } from "./route";

const zapishi = async () => {
  const res = await POST(
    new Request("https://promarketing.pw/api/uebinar/register", {
      method: "POST",
      headers: { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Safari/604.1" },
      body: JSON.stringify({ name: "Мария Петрова", phone: "0888123456", email: "maria@example.com", consent: true }),
    }),
  );
  for (const f of h.after) await f();
  return res;
};

describe("uebinar/register: потвърждението минава през confirmationAllowed", () => {
  beforeEach(() => {
    h.after.length = 0;
    h.allowed.mockReset().mockResolvedValue(true);
    h.vednaga.mockClear();
    h.zapis.mockReset().mockResolvedValue({ already: false, activityId: "a1", error: null });
  });

  it("позволено → тръгва веднъж", async () => {
    expect((await zapishi()).status).toBe(200);
    expect(h.allowed).toHaveBeenCalledWith(expect.anything(), "uebinar_registration", "maria@example.com", { perRoutePerHour: 60 });
    expect(h.vednaga).toHaveBeenCalledTimes(1);
  });
  it("над тавана → записан е, но без писмо и SMS", async () => {
    h.allowed.mockResolvedValue(false);
    const res = await zapishi();
    expect(await res.json()).toEqual({ ok: true });
    expect(h.zapis).toHaveBeenCalledTimes(1);
    expect(h.vednaga).not.toHaveBeenCalled();
  });
  it("повторно записване → същата преграда", async () => {
    h.zapis.mockResolvedValue({ already: true, activityId: null, error: null });
    h.allowed.mockResolvedValue(false);
    expect(await (await zapishi()).json()).toEqual({ ok: true, already: true });
    expect(h.vednaga).not.toHaveBeenCalled();
  });
});
