import { describe, expect, it } from "vitest";
import { GUIDES } from "./guides";
import { KLASTER, STALBOVE, TEMI, rakovodstvaZa, stalbZa } from "./klasteri";
import { PILLAR_PAGES, SUPPORTING_PAGES } from "./site";
import { tekstoveSVrazki, vatreshniVrazki } from "./tekst";

const stalbove = new Set(STALBOVE.map((s) => s.path));
const stranici = new Set([...PILLAR_PAGES, ...SUPPORTING_PAGES].map((p) => p.path));

describe("клъстерите стълб ↔ ръководство", () => {
  it("всяко ръководство има ред в KLASTER", () => {
    const bez = GUIDES.filter((g) => !KLASTER[g.slug]).map((g) => g.slug);
    expect(bez, `ръководства без клъстер (добави ред в lib/seo/klasteri.ts): ${bez.join(", ")}`).toEqual([]);
  });

  it("няма ред за ръководство, което не съществува", () => {
    const slugove = new Set(GUIDES.map((g) => g.slug));
    expect(Object.keys(KLASTER).filter((s) => !slugove.has(s))).toEqual([]);
  });

  it("стълбовете в KLASTER са истински стълбове, а демото е страница от картата", () => {
    for (const [slug, k] of Object.entries(KLASTER)) {
      expect(stalbove.has(k.stalb), `${slug}: непознат стълб ${k.stalb}`).toBe(true);
      for (const o of k.oshte ?? []) expect(stalbove.has(o), `${slug}: непознат стълб ${o}`).toBe(true);
      expect(k.oshte ?? []).not.toContain(k.stalb);
      if (k.demo) expect(stranici.has(k.demo), `${slug}: демото ${k.demo} не е в картата`).toBe(true);
      expect(TEMI.some((t) => t.kluch === k.tema)).toBe(true);
    }
  });

  it("всеки стълб от клъстерите е страница от картата на сайта", () => {
    for (const s of STALBOVE) expect(stranici.has(s.path), `${s.path} липсва в lib/seo/site.ts`).toBe(true);
  });

  it("stalbZa и rakovodstvaZa са съгласувани", () => {
    for (const g of GUIDES) {
      const s = stalbZa(g.slug);
      expect(s, g.slug).toBeDefined();
      expect(rakovodstvaZa(s!.path).map((x) => x.slug)).toContain(g.slug);
    }
  });
});

describe("ръководствата: данните са здрави", () => {
  it("slug-овете са уникални и related сочи към съществуващи ръководства", () => {
    const slugove = GUIDES.map((g) => g.slug);
    expect(new Set(slugove).size).toBe(slugove.length);
    for (const g of GUIDES) {
      for (const r of g.related) expect(slugove, `${g.slug}: related сочи към липсващото ${r}`).toContain(r);
      expect(g.related).not.toContain(g.slug);
    }
  });

  it("вътрешните връзки в текста сочат към страници, които съществуват", () => {
    const poznati = new Set<string>([
      "/",
      "/rakovodstva",
      "/uspehi",
      "/portfolio",
      "/otzivi",
      "/obuchenia-s-vaucher",
      "/obuchenie-az",
      ...stranici,
      ...GUIDES.map((g) => `/rakovodstva/${g.slug}`),
    ]);
    const schupeni: string[] = [];
    for (const g of GUIDES) {
      for (const b of g.sections.flatMap((s) => s.blocks)) {
        for (const t of tekstoveSVrazki(b)) {
          for (const href of vatreshniVrazki(t)) {
            const pat = href.split("#")[0].split("?")[0];
            if (!poznati.has(pat)) schupeni.push(`${g.slug} → ${href}`);
          }
        }
      }
    }
    expect(schupeni, `връзки към непозната страница: ${schupeni.join("; ")}`).toEqual([]);
  });

  it("няма връзки там, където текстът отива в meta и структурираните данни", () => {
    const sVrazka = (t: string) => /\]\((\/|https:\/\/)/.test(t);
    for (const g of GUIDES) {
      const chisti = [g.title, g.metaTitle, g.description, g.answer, ...g.sections.map((s) => s.h2), ...g.faq.flatMap((f) => [f.q, f.a])];
      for (const t of chisti) expect(sVrazka(t), `${g.slug}: връзка в поле за чист текст: ${t.slice(0, 60)}`).toBe(false);
    }
  });
});
