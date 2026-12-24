import { describe, expect, it } from "vitest";
import { GUIDES } from "@/lib/seo/guides";
import { klasterZa } from "@/lib/seo/klasteri";
import { kartiVTeksta, prodalzhava, sasedi } from "./sasedi";

describe("още едно ръководство", () => {
  it("първо са избраните на ръка, в техния ред", () => {
    for (const g of GUIDES) {
      expect(kartiVTeksta(g.slug, g.related.length).map((x) => x.slug), g.slug).toEqual(g.related);
    }
  });

  it("няма самото ръководство, повторения и далечни теми", () => {
    for (const g of GUIDES) {
      const spisak = sasedi(g.slug);
      expect(new Set(spisak).size).toBe(spisak.length);
      expect(spisak).not.toContain(g);
      const svoi = klasterZa(g.slug)!;
      for (const x of spisak) {
        const k = klasterZa(x.slug)!;
        const izbran = g.related.includes(x.slug) || x.related.includes(g.slug);
        expect(izbran || k.stalb === svoi.stalb || k.tema === svoi.tema, `${g.slug} → ${x.slug}`).toBe(true);
      }
    }
  });

  it("„Продължава в“ първо показва непоказаните", () => {
    for (const g of GUIDES) {
      const veche = kartiVTeksta(g.slug, 2);
      const nakraya = prodalzhava(g.slug, veche);
      expect(nakraya.length, g.slug).toBeGreaterThanOrEqual(3);
      expect(nakraya.slice(0, 2).some((x) => veche.includes(x)), g.slug).toBe(false);
    }
  });
});
