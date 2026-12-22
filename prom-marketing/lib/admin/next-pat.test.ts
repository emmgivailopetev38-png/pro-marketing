import { describe, expect, it } from "vitest";
import { nextPat } from "./next-pat";

describe("nextPat", () => {
  it("път в сайта минава", () => {
    expect(nextPat("/puls")).toBe("/puls");
    expect(nextPat("/puls?s=1")).toBe("/puls?s=1");
    expect(nextPat("/admin/offers")).toBe("/admin/offers");
  });
  it("чужд адрес, боклук и самият вход падат до /admin", () => {
    for (const x of ["//zlo.com", "/\\zlo.com", "/\t/zlo.com", "https://zlo.com", "javascript:alert(1)", "", undefined, ["/puls"], "/admin/login?next=/x"]) {
      expect(nextPat(x)).toBe("/admin");
    }
  });
});
