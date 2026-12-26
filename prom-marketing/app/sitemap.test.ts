import { describe, expect, it } from "vitest";
import { FILMI, patFilm } from "@/lib/seo/filmi";
import { GUIDES } from "@/lib/seo/guides";
import { PILLAR_PAGES, abs } from "@/lib/seo/site";
import sitemap from "./sitemap";

describe("sitemap.xml", () => {
  const adresi = sitemap().map((x) => x.url);

  it("няма повторен адрес", () => expect(new Set(adresi).size).toBe(adresi.length));

  it("има хъбовете, всяко ръководство и всеки филм", () => {
    for (const p of ["/rakovodstva", "/video", ...GUIDES.map((g) => `/rakovodstva/${g.slug}`), ...FILMI.map(patFilm)]) {
      expect(adresi, p).toContain(abs(p));
    }
  });

  it("има всяка страница за услуга, включително киберсигурността", () => {
    for (const p of ["/kibersigurnost", ...PILLAR_PAGES.map((x) => x.path)]) expect(adresi, p).toContain(abs(p));
  });

  it("страниците с noindex ги няма", () => {
    for (const p of ["/robot", "/jarvis", "/trading", "/ai-trading"]) expect(adresi, p).not.toContain(abs(p));
  });
});
