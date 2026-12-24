import { describe, expect, it } from "vitest";
import { STALBOVE, rakovodstvaZa } from "@/lib/seo/klasteri";
import { rakovodstvaNaKartata, rakovodstvaZaBlok } from "./izbor";

describe("ръководствата при стълбовете", () => {
  it.each(STALBOVE.map((s) => s.path))("%s: 5 карти без повторение, своите са първи", (path) => {
    const { karti, oshte } = rakovodstvaZaBlok(path);
    const slugove = [...karti, ...oshte].map((g) => g.slug);
    expect(karti).toHaveLength(5);
    expect(new Set(slugove).size).toBe(slugove.length);
    const svoi = rakovodstvaZa(path).map((g) => g.slug);
    expect(slugove.slice(0, svoi.length)).toEqual(svoi);
  });

  it("картата дава по 2-3 на всеки стълб и нито едно ръководство два пъти", () => {
    const karta = rakovodstvaNaKartata((p) => (p === "/ai-crm" || p === "/ai-marketing" ? 3 : 2));
    for (const { path } of STALBOVE) expect(karta[path].length, path).toBeGreaterThanOrEqual(2);
    const vsichki = Object.values(karta).flat().map((g) => g.slug);
    expect(new Set(vsichki).size).toBe(vsichki.length);
  });
});
