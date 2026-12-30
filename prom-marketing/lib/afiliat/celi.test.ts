import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CELI, celPoPat } from "./celi";

describe("целите на линковете", () => {
  it("всяка води към съществуваща страница и е без повторения", () => {
    expect(new Set(CELI.map((c) => c.path)).size).toBe(CELI.length);
    for (const c of CELI) {
      const p = c.path.split("#")[0];
      expect(existsSync(`app${p === "/" ? "" : p}/page.tsx`), c.path).toBe(true);
      expect(c.path).toMatch(/^\/([^/\\]|$)/);
    }
  });
  it("без лични демота и без чужди адреси", () => {
    for (const c of CELI.filter((x) => x.grupa === "demo")) expect(c.path).toMatch(/^\/demo\/[a-z0-9-]+$/);
    for (const x of ["//evil.com", "https://evil.com", "/demo/interior/iliyan", "/admin", null]) expect(celPoPat(x)).toBeNull();
  });
});

describe("календарът и презентацията", () => {
  it("страниците с услуги са сред целите: личен линк и за определена страница", () => {
    for (const p of ["/ai-avtomatizacia", "/glasov-ai-agent", "/ai-chatbot", "/ai-crm", "/ai-agenti", "/ai-marketing", "/kibersigurnost"]) expect(celPoPat(p)?.grupa, p).toBe("usluga");
  });
  it("записването на час е първо, после презентацията, а /booking не е сред целите", () => {
    expect(CELI[0]).toMatchObject({ path: "/chas", ime: "📅 Записване на час" });
    expect(CELI[1]).toMatchObject({ path: "/prezentacia", ime: "📊 Презентация" });
    expect(celPoPat("/booking")).toBeNull();
  });
});
