// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ZaDnevnika } from "@/lib/afiliat/pomoshtnik/tipove";

const h = vi.hoisted(() => ({ afiliat: null as unknown, strogo: vi.fn(), nad: vi.fn(() => false), zapishi: vi.fn(), prati: vi.fn(), vidyani: vi.fn(), zaredi: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }) }));
vi.mock("@/lib/afiliat/baza", () => ({ segashen: async () => h.afiliat, segashenIliGreshka: h.strogo }));
vi.mock("@/lib/afiliat/limiti", () => ({ nadLimit: h.nad }));
vi.mock("@/lib/afiliat/pomoshtnik/zapis", () => ({ zapishiVapros: h.zapishi, pratiNaIvailo: h.prati, otbelezhiVidyani: h.vidyani, zaredi: h.zaredi }));

const d = await import("./pomoshtnik-deistvia");
const A = { id: "a1" };

beforeEach(() => {
  vi.clearAllMocks();
  h.nad.mockReturnValue(false);
  h.afiliat = A;
});

describe("зареждането", () => {
  it("падне ли базата, хвърля, вместо да върне гост", async () => {
    h.afiliat = null;
    h.strogo.mockRejectedValue(new Error("базата"));
    await expect(d.pomoshtnikZaredi()).rejects.toThrow("базата");
    expect(h.zaredi).not.toHaveBeenCalled();
  });
  it("изтекъл вход е гост; временно паднало четене си остава влязъл", async () => {
    h.afiliat = null;
    h.strogo.mockResolvedValue(null);
    await d.pomoshtnikZaredi();
    expect(h.zaredi).toHaveBeenLastCalledWith(null);
    h.strogo.mockResolvedValue(A);
    await d.pomoshtnikZaredi();
    expect(h.zaredi).toHaveBeenLastCalledWith(A);
  });
});

describe("действията на помощника", () => {
  it("записът: типовете се проверяват, ip идва от заглавката", async () => {
    h.afiliat = null;
    await d.pomoshtnikZapishi({ tekst: "как", tema: "x", tochki: "9", razbran: "да", prateno: true } as unknown as ZaDnevnika);
    expect(h.zapishi).toHaveBeenCalledWith(null, { tekst: "как", tema: "x", tochki: 0, razbran: false }, "203.0.113.7");
    await d.pomoshtnikZapishi(null as unknown as ZaDnevnika);
    await d.pomoshtnikZapishi({ tekst: { a: 1 }, tema: "x" } as unknown as ZaDnevnika);
    expect(h.zapishi).toHaveBeenCalledTimes(1);
  });

  it("„Прати на Ивайло“ иска вход и пази лимита преди базата", async () => {
    h.afiliat = null;
    expect(await d.pomoshtnikPrati({ tekst: "въпрос" })).toEqual({ ok: false, greshka: "Входът ти е изтекъл. Влез пак." });
    h.afiliat = A;
    h.nad.mockReturnValue(true);
    expect(await d.pomoshtnikPrati({ tekst: "въпрос" })).toMatchObject({ ok: false });
    expect(h.prati).not.toHaveBeenCalled();
    h.nad.mockReturnValue(false);
    h.prati.mockResolvedValue({ ok: true });
    expect(await d.pomoshtnikPrati({ tekst: "въпрос" })).toEqual({ ok: true });
    expect(h.prati).toHaveBeenCalledWith(A, "въпрос");
  });

  it("видените: само низове, до 20, само с вход", async () => {
    await d.pomoshtnikVidyani([1, ...Array.from({ length: 30 }, (_, i) => `i${i}`)] as unknown as string[]);
    expect(h.vidyani.mock.calls[0][1]).toHaveLength(20);
    h.afiliat = null;
    await d.pomoshtnikVidyani(["i1"]);
    await d.pomoshtnikVidyani("i1" as unknown as string[]);
    expect(h.vidyani).toHaveBeenCalledTimes(1);
  });
});
