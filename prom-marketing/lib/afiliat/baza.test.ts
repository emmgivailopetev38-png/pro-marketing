// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ token: undefined as string | undefined, otgovor: { data: null as unknown, error: null as unknown } }));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (h.token ? { value: h.token } : undefined) }) }));
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => h.otgovor }) }) }) }) }));
vi.stubEnv("ADMIN_SESSION_SECRET", "taen-klyuch-za-testa-0123456789-0123456789");

const { segashenIliGreshka } = await import("./baza");
const { izdaiToken } = await import("./session");
const ID = "00000000-0000-4000-8000-000000000001";
const A = { id: ID, enabled: true, password_hash: "scrypt$proba" };

beforeEach(() => {
  h.token = izdaiToken(ID, A.password_hash);
  h.otgovor = { data: A, error: null };
});

describe("segashenIliGreshka", () => {
  it("валиден вход връща профила", async () => expect(await segashenIliGreshka()).toEqual(A));
  it("паднала база хвърля, не е „гост“", async () => {
    h.otgovor = { data: null, error: { message: "timeout" } };
    await expect(segashenIliGreshka()).rejects.toThrow("timeout");
  });
  it.each([
    ["без бисквитка", () => (h.token = undefined)],
    ["повредена бисквитка", () => (h.token = "нещо.друго")],
    ["изтрит профил", () => (h.otgovor.data = null)],
    ["спрян профил", () => (h.otgovor.data = { ...A, enabled: false })],
    ["сменена парола", () => (h.otgovor.data = { ...A, password_hash: "scrypt$drugo" })],
  ])("%s: null", async (_, nastroi) => {
    nastroi();
    expect(await segashenIliGreshka()).toBeNull();
  });
});
