import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GUIDES } from "./guides";
import { STALBOVE } from "./klasteri";
import { KADRI, koricaNaStalb, koricaZa } from "./korici";

describe("кориците", () => {
  it("всеки кадър от списъка е файл в public/demo-3d", () => {
    for (const k of Object.keys(KADRI)) {
      expect(existsSync(join(process.cwd(), "public/demo-3d", `${k}.webp`)), `липсва public/demo-3d/${k}.webp`).toBe(true);
    }
  });

  it("всяко ръководство и всеки стълб имат корица с описание", () => {
    for (const g of GUIDES) {
      const k = koricaZa(g.slug);
      expect(k.src).toMatch(/^\/demo-3d\/[a-z0-9]+\.webp$/);
      expect(k.alt.length).toBeGreaterThan(20);
    }
    for (const s of STALBOVE) expect(koricaNaStalb(s.path).alt.length).toBeGreaterThan(20);
  });

  it("/kibersigurnost има своя корица, макар че още няма ръководства", () => {
    expect(koricaNaStalb("/kibersigurnost").kadar).toBe("ohrana");
  });

  it("непознато ръководство пак получава корица", () => {
    expect(koricaZa("neshto-novo").src).toBe("/demo-3d/b2b.webp");
  });
});
