import { describe, expect, it } from "vitest";
import { statSync } from "node:fs";
import path from "node:path";
import { VIBER_POSTOVE } from "./viber-postove";
import { SLED_KRAI, SLED_MIN_BROI, VIBER_SLED, VIBER_SLED_ODOBRENI, dalzhimiSled, sglobiSled, sledZaKanal } from "./viber-sled";

const T = (iso: string) => new Date(iso).getTime();
const PUB = path.join(process.cwd(), "public", "ivailo", "viber");

describe("Viber постовете след уебинара 03.12 (записване за разговор до нд 06.12, 22:00)", () => {
  it("всеки файл го има, с точния размер и в лимитите на Viber", () => {
    for (const p of VIBER_SLED) {
      if (p.kartina) {
        expect(p.kartina, p.kluch).toMatch(/^0412-.*\.jpeg$/);
        expect(statSync(path.join(PUB, p.kartina)).size, p.kluch).toBeLessThan(1_000_000);
      }
      if (p.video) {
        expect(p.video.fajl, p.kluch).toMatch(/^0412-.*\.mp4$/);
        expect(statSync(path.join(PUB, p.video.fajl)).size, p.kluch).toBe(p.video.razmer);
        expect(p.video.razmer).toBeLessThan(50_000_000);
        expect(p.video.sekundi).toBeLessThanOrEqual(180);
        expect(statSync(path.join(PUB, p.video.thumb)).size, p.kluch).toBeLessThan(100_000);
      }
    }
  });

  it("ключовете са нови и не се бият с постовете преди уебинара", () => {
    const kl = [...VIBER_POSTOVE, ...VIBER_SLED].map((p) => p.kluch);
    expect(new Set(kl).size).toBe(kl.length);
    for (const p of VIBER_SLED) {
      expect(p.kluch).toMatch(p.kanal === "nov" ? /^0412-n\d/ : /^0412-s\d/);
      expect(p.kluch).not.toContain(":");
    }
  });

  it("по канал: по ред, от петък следобед до неделя преди 22:00, не в минутата на имейлите", () => {
    for (const k of ["nov", "star"] as const) {
      const s = sledZaKanal(k);
      expect(s.length).toBeGreaterThanOrEqual(4);
      for (let i = 1; i < s.length; i++) expect(T(s[i].koga)).toBeGreaterThan(T(s[i - 1].koga));
      expect(T(s[0].koga)).toBeGreaterThanOrEqual(T("2026-12-04T12:00:00+02:00"));
      expect(T(s.at(-1)!.koga)).toBeLessThan(SLED_KRAI);
      for (const p of s) expect(["2026-12-05T19:00:00+02:00", "2026-12-06T12:30:00+02:00"]).not.toContain(p.koga);
    }
  });

  it("текстовете: линк с номер на поста, кратки, без „—“, без „може да не е за теб“", () => {
    const v = new Set<string>();
    for (const p of VIBER_SLED) {
      for (const t of [p.tekst, p.bezBroi].filter(Boolean) as string[]) {
        expect(t.length, p.kluch).toBeLessThanOrEqual(480); // Viber позволява 768
        expect(t, p.kluch).not.toContain("—");
        expect(t, p.kluch).not.toMatch(/гарантира|№ ?1|най-добри|Petev\.ai|ако изобщо|пасва|откаж/i);
        const m = t.match(/https:\/\/ivailopetev\.com\/razgovor\?v=(\d+)/g);
        expect(m, p.kluch).toHaveLength(1);
        v.add(`${p.kluch}:${m![0]}`);
      }
    }
    const nomera = VIBER_SLED.map((p) => p.tekst.match(/\?v=(\d+)/)![1]);
    expect(new Set(nomera).size).toBe(nomera.length);
  });

  it("{zapisani}: истинското число от 5 нагоре, под това — текстът без брой", () => {
    const sBroi = VIBER_SLED.filter((p) => p.tekst.includes("{zapisani}"));
    expect(sBroi.length).toBeGreaterThan(0);
    for (const p of sBroi) {
      expect(p.bezBroi, p.kluch).toBeTruthy();
      expect(p.bezBroi).not.toContain("{zapisani}");
      expect(sglobiSled(p, 12).tekst).toContain("Вече 12 души");
      expect(sglobiSled(p, SLED_MIN_BROI - 1).tekst).toBe(p.bezBroi);
      expect(sglobiSled(p, null).tekst).toBe(p.bezBroi);
    }
    const bez = VIBER_SLED.find((p) => !p.tekst.includes("{zapisani}"))!;
    expect(sglobiSled(bez, 12)).toBe(bez);
  });

  it("само един пост наведнъж на канал, минал час не се трупа, след 22:00 в неделя нищо", () => {
    const n = sledZaKanal("nov").map((p) => p.kluch);
    const s = sledZaKanal("star").map((p) => p.kluch);
    expect(dalzhimiSled("nov", T("2026-12-04T16:59:00+02:00"), new Set())).toEqual([]);
    expect(dalzhimiSled("nov", T("2026-12-04T17:03:00+02:00"), new Set())).toEqual([n[0]]);
    expect(dalzhimiSled("nov", T("2026-12-04T17:08:00+02:00"), new Set([n[0]]))).toEqual([]);
    // слято в събота по обед: само постът от 10:30, не и петъчните
    expect(dalzhimiSled("nov", T("2026-12-05T12:00:00+02:00"), new Set())).toEqual([n[2]]);
    expect(dalzhimiSled("star", T("2026-12-05T12:00:00+02:00"), new Set())).toEqual([s[0]]);
    expect(dalzhimiSled("nov", T("2026-12-06T21:50:00+02:00"), new Set())).toEqual([n.at(-1)]);
    expect(dalzhimiSled("nov", T("2026-12-06T22:01:00+02:00"), new Set())).toEqual([]);
    expect(dalzhimiSled("star", T("2026-12-07T10:00:00+02:00"), new Set())).toEqual([]);
  });

  it("в този клон са одобрени (сливането на PR-а е одобрението на Ивайло)", () => {
    expect(VIBER_SLED_ODOBRENI).toBe(true);
  });
});
