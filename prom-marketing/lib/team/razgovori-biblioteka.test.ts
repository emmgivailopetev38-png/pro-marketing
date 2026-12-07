import { describe, expect, it } from "vitest";
import { BIBLIOTEKA, filterBiblioteka, fmtDen, shareUrl, topBiblioteka, vodiList } from "./razgovori-biblioteka";

describe("📚 Библиотека с разговори", () => {
  it("уникални id, най-новите отгоре, урок навсякъде", () => {
    const ids = BIBLIOTEKA.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (let i = 1; i < BIBLIOTEKA.length; i++) expect(BIBLIOTEKA[i - 1].data >= BIBLIOTEKA[i].data).toBe(true);
    for (const r of BIBLIOTEKA) {
      expect(r.urok.trim().length).toBeGreaterThan(10);
      expect(r.data).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("без телефони, имейли и проценти/комисионни", () => {
    for (const r of BIBLIOTEKA) {
      const txt = [r.kto, r.bransh, r.tarsi, r.izhod, r.urok].join(" ");
      expect(txt).not.toMatch(/@|\+359|\b0[89]\d{8}\b/);
      expect(txt).not.toMatch(/комисион|\d+\s?%\s*(от|комис)/i);
    }
  });

  it("записът е само share линк или празно", () => {
    for (const r of BIBLIOTEKA) if (r.share) expect(r.share).toMatch(/^[A-Za-z0-9_-]{20,}$/);
    expect(shareUrl("abc")).toBe("https://fathom.video/share/abc");
    expect(shareUrl(null)).toBeNull();
  });

  it("филтрите", () => {
    expect(filterBiblioteka(BIBLIOTEKA, "b2b").every((r) => r.tip === "B2B")).toBe(true);
    expect(filterBiblioteka(BIBLIOTEKA, "b2c").every((r) => r.tip === "B2C")).toBe(true);
    expect(filterBiblioteka(BIBLIOTEKA, "primeri").every((r) => r.vid === "primer")).toBe(true);
    expect(filterBiblioteka(BIBLIOTEKA, "anti").every((r) => r.vid === "antiprimer")).toBe(true);
    expect(filterBiblioteka(BIBLIOTEKA, "v:Георги").every((r) => r.vodi === "Георги")).toBe(true);
    expect(filterBiblioteka(BIBLIOTEKA, "глупост")).toHaveLength(BIBLIOTEKA.length);
    expect(filterBiblioteka(BIBLIOTEKA, undefined)).toHaveLength(BIBLIOTEKA.length);
  });

  it("⭐ топ 8 и кой води", () => {
    expect(topBiblioteka(BIBLIOTEKA)).toHaveLength(8);
    expect(vodiList(BIBLIOTEKA)[0]).toBe("Ивайло");
    expect(vodiList(BIBLIOTEKA)).toContain("Георги");
    expect(fmtDen("2026-12-07")).toBe("07.12.2026");
  });
});
