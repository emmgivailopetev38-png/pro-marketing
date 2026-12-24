import { describe, expect, it } from "vitest";
import { FILMI, tekstNaFilmBlok } from "./filmi";
import { GUIDES, type GuideBlock } from "./guides";
import { KONKURENTI, relVanshna } from "./tekst";

const DUMI = new RegExp(KONKURENTI.map((d) => d.replace(/[.-]/g, "\\$&")).join("|"), "i");
/** Имената без домейна, както биха се написали в изречение. */
const IMENA = new RegExp(KONKURENTI.map((d) => d.split(".")[0]).filter((x) => x !== "nula").join("|"), "i");
const bezIztochnici = (b: GuideBlock) => b.type !== "iztochnici";

describe("конкурентите в текстовете", () => {
  it("ръководствата ги споменават само в „Източници“", () => {
    for (const g of GUIDES) {
      const sechen = { ...g, sections: g.sections.map((s) => ({ ...s, blocks: s.blocks.filter(bezIztochnici) })) };
      const t = JSON.stringify(sechen);
      expect(t.match(DUMI)?.[0], g.slug).toBeUndefined();
      expect(t.match(IMENA)?.[0], g.slug).toBeUndefined();
    }
  });

  it("филмите също", () => {
    for (const f of FILMI) {
      for (const b of f.razdeli.flatMap((r) => r.blocks)) {
        expect(tekstNaFilmBlok(b), f.slug).not.toMatch(IMENA);
      }
    }
  });

  it("връзките към тях са nofollow, първоизточниците не са", () => {
    for (const d of KONKURENTI) expect(relVanshna(`https://www.${d}/ceni`), d).toBe("nofollow noopener noreferrer");
    for (const u of ["https://eur-lex.europa.eu/eli/reg/2026/1744/oj/bul", "https://www.make.com/en/pricing", "https://notlevel8.bg/"]) {
      expect(relVanshna(u), u).toBe("noopener noreferrer");
    }
  });
});

describe("валутата", () => {
  // Изключението е цитат: Gemini върна стария праг за ДДС, написан в левове.
  it("в ръководствата сумите са в евро", () => {
    for (const g of GUIDES) {
      const t = JSON.stringify(g).replace(/върна старото, 100\s000\sлева/, "");
      expect(t.match(/\d\s?лв|(?<!\p{L})лева?(?!\p{L})|BGN/u)?.[0], g.slug).toBeUndefined();
    }
  });
});
