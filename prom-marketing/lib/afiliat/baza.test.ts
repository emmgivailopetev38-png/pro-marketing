// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ token: undefined as string | undefined, otgovor: { data: null as unknown, error: null as unknown }, linkove: [] as object[], novi: [] as object[] }));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (h.token ? { value: h.token } : undefined) }) }));
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => h.otgovor, order: () => ({ limit: async () => ({ data: h.linkove }) }) }) }),
      insert: (red: object) => {
        h.novi.push(red);
        return { select: () => ({ single: async () => ({ data: { id: "nov", ...red }, error: null }) }) };
      },
    }),
  }),
}));
vi.stubEnv("ADMIN_SESSION_SECRET", "taen-klyuch-za-testa-0123456789-0123456789");

const { ePrezentacia, linkoveNa, linkoveSPrezentacia, segashenIliGreshka } = await import("./baza");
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

describe("линкът за покана", () => {
  it("не излиза сред линковете за клиенти", async () => {
    h.linkove = [{ id: "1", cel: "/", etiket: "Моят линк" }, { id: "9", cel: "/afiliat/registracia", etiket: "Покана за екипа ми" }];
    expect((await linkoveNa(ID)).map((l) => l.id)).toEqual(["1"]);
  });
});

describe("линкът за среща", () => {
  beforeEach(() => void (h.novi = []));
  const PREZ = { id: "2", cel: "/prezentacia", etiket: "Моята презентация" };
  it("липсва ли, се прави сам; презентацията не се пипа", async () => {
    h.linkove = [PREZ];
    expect(await linkoveSPrezentacia(ID)).toHaveLength(2);
    expect(h.novi).toEqual([expect.objectContaining({ afiliat_id: ID, cel: "/chas", etiket: "Линк за среща" })]);
  });
  it("линк към /chas с друго име не замества готовия", async () => {
    h.linkove = [PREZ, { id: "5", cel: "/chas", etiket: "Група Русе" }];
    await linkoveSPrezentacia(ID);
    expect(h.novi).toHaveLength(1);
  });
  it("нов профил получава и двата", async () => {
    h.linkove = [];
    expect((await linkoveSPrezentacia(ID)).map((l) => l.cel)).toEqual(["/prezentacia", "/chas"]);
  });
});

describe("линкът с презентацията", () => {
  beforeEach(() => {
    h.linkove = [{ id: "1", cel: "/", etiket: "Моят линк" }, { id: "s", cel: "/chas", etiket: "Линк за среща" }];
    h.novi = [];
  });
  it("липсва ли, се прави сам", async () => {
    const l = await linkoveSPrezentacia(ID);
    expect(h.novi).toEqual([expect.objectContaining({ afiliat_id: ID, cel: "/prezentacia", etiket: "Моята презентация" })]);
    expect(l).toHaveLength(3);
  });
  it("старият линк за среща се чете като презентация и втори не се прави", async () => {
    h.linkove.push({ id: "2", kod: "abc", cel: "/booking", etiket: "Линк за среща" });
    expect((await linkoveSPrezentacia(ID))[2]).toEqual({ id: "2", kod: "abc", cel: "/prezentacia", etiket: "Моята презентация" });
    expect(h.novi).toEqual([]);
    expect(ePrezentacia("/booking")).toBe(true);
    expect(ePrezentacia("/")).toBe(false);
  });
  it("името, което човекът сам е дал, остава", async () => {
    h.linkove.push({ id: "3", cel: "/booking", etiket: "Група Русе" });
    expect((await linkoveSPrezentacia(ID))[2]).toMatchObject({ cel: "/prezentacia", etiket: "Група Русе" });
    expect(h.novi).toEqual([]);
  });
});
