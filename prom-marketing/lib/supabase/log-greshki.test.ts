// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { logGreshki, tekstNaGreshka } from "./log-greshki";

afterEach(() => vi.restoreAllMocks());

describe("logGreshki: тихите провали оставят следа", () => {
  it("пише по един ред за всеки провален резултат и връща имената им", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const r = logGreshki("tablo", {
      contacts: { error: "allRows връща низ" },
      invoices: { error: { message: "column x does not exist" } },
      offers: { error: null },
      projects: {},
      gps: null,
      pari: undefined,
    });
    expect(r).toEqual(["contacts", "invoices"]);
    expect(spy.mock.calls).toEqual([["[tablo] contacts: allRows връща низ"], ["[tablo] invoices: column x does not exist"]]);
  });

  it("⛔ в лога влиза само текстът: без данни, details и hint", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    logGreshki("tablo", { contacts: { error: { message: "грешка", details: "0888123456", hint: "ivan@x.bg" }, data: [{ phone: "0899" }] } as { error: unknown } });
    expect(JSON.stringify(spy.mock.calls)).not.toMatch(/0888|0899|ivan/);
  });

  it("всичко наред → нищо не се пише", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(logGreshki("tablo", { a: { error: null } })).toEqual([]);
    expect(spy).not.toHaveBeenCalled();
  });

  it("текстът на грешката: Error, низ, празно и непознато", () => {
    expect(tekstNaGreshka(new Error("бум"))).toBe("бум");
    expect(tekstNaGreshka("низ")).toBe("низ");
    expect(tekstNaGreshka({ message: "" })).toBe("непозната грешка");
    expect(tekstNaGreshka({ phone: "0888" })).toBe("непозната грешка");
  });
});
