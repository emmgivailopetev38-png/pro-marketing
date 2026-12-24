import { describe, expect, it } from "vitest";
import { FILMI, TEMI_VIDEO, dalzhina, dumiFilm, filmiPoTema, plakatFilm, srodniFilmi, videoZaKartata } from "@/lib/seo/filmi";
import { getGuide } from "@/lib/seo/guides";
import { STALBOVE } from "@/lib/seo/klasteri";
import { vatreshniVrazki } from "@/lib/seo/tekst";
import { filmShema, stranitsaHab } from "./shema";

const TEKST = (f: (typeof FILMI)[number]) => JSON.stringify([f.zaglavie, f.metaTitle, f.description, f.nakratko, f.uslovia, f.razdeli]);

describe("филмите на сайта", () => {
  it("са поне 10, с различни адреси и видеа", () => {
    expect(FILMI.length).toBeGreaterThanOrEqual(10);
    for (const k of ["slug", "youtubeId", "metaTitle", "description", "zaglavie"] as const) {
      expect(new Set(FILMI.map((f) => f[k])).size).toBe(FILMI.length);
    }
  });

  it("най-новият е пръв и всяка тема има филми", () => {
    const dati = FILMI.map((f) => f.kacheno);
    expect(dati).toEqual([...dati].sort().reverse());
    expect(TEMI_VIDEO.flatMap((t) => filmiPoTema(t.kluch))).toHaveLength(FILMI.length);
  });

  it.each(FILMI.map((f) => [f.slug, f] as const))("%s: дължини, връзки, дата", (_, f) => {
    expect(f.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(f.youtubeId).toMatch(/^[\w-]{11}$/);
    expect(f.metaTitle.length).toBeLessThanOrEqual(60);
    expect(f.description.length).toBeGreaterThanOrEqual(120);
    expect(f.description.length).toBeLessThanOrEqual(160);
    const dumi = dumiFilm(f);
    expect(dumi).toBeGreaterThanOrEqual(300);
    expect(dumi).toBeLessThanOrEqual(600);
    expect(getGuide(f.rakovodstvo)).toBeDefined();
    expect(STALBOVE.map((s) => s.path)).toContain(f.stalb);
    expect(f.kachenoV.startsWith(f.kacheno)).toBe(true);
    expect(new Set(f.razdeli.map((r) => r.id)).size).toBe(f.razdeli.length);
  });

  it.each(FILMI.map((f) => [f.slug, f] as const))("%s: вътрешните връзки сочат към живи страници", (_, f) => {
    const znaini = new Set([
      ...STALBOVE.map((s) => s.path),
      ...FILMI.map((x) => `/video/${x.slug}`),
    ]);
    for (const v of vatreshniVrazki(TEKST(f))) {
      const r = v.match(/^\/rakovodstva\/(.+)$/);
      expect(r ? Boolean(getGuide(r[1])) : znaini.has(v), v).toBe(true);
    }
  });

  it.each(FILMI.map((f) => [f.slug, f] as const))("%s: законите за текста", (_, f) => {
    const t = TEKST(f);
    expect(t).not.toMatch(/—|\s–\s/);
    expect(t).not.toMatch(/№\s?1|най-добрият|гарантира/i);
    expect(t).not.toMatch(/уебинар|втори доход|белцов/i);
    // Гласът е копие с AI → казва се и на страницата, не само на етикета.
    if (f.ai.length) expect(f.uslovia).toMatch(/с AI|ElevenLabs/);
  });

  it("VideoObject има всичко, което Google иска", () => {
    for (const f of FILMI) {
      const v = filmShema(f);
      for (const k of ["name", "description", "thumbnailUrl", "uploadDate", "duration", "embedUrl"]) {
        expect(v[k], `${f.slug}.${k}`).toBeTruthy();
      }
      // contentUrl е за видео файл; страница в YouTube там е грешка.
      expect(v.contentUrl, f.slug).toBeUndefined();
      expect(v.duration).toMatch(/^PT(\d+M)?(\d+S)?$/);
      expect(plakatFilm(f)).toContain(f.youtubeId);
    }
    const hab = stranitsaHab({ path: "/video", name: "x", description: "y" }).map((v) => v["@type"]);
    for (const t of ["WebPage", "CollectionPage", "BreadcrumbList", "ItemList"]) expect(hab, t).toContain(t);
  });

  it("помощниците", () => {
    expect(dalzhina(197)).toBe("3:17");
    expect(dalzhina(662)).toBe("11:02");
    expect(videoZaKartata()).toHaveLength(FILMI.length + 1);
    for (const f of FILMI) {
      const s = srodniFilmi(f);
      expect(s).toHaveLength(3);
      expect(s).not.toContain(f);
    }
  });
});
