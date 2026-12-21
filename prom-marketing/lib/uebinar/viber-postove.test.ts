import { describe, expect, it } from "vitest";
import { statSync } from "node:fs";
import path from "node:path";
import { VIBER_ODOBRENI, VIBER_POSTOVE, VIBER_ZAKACHEN, dalzhimiPostove } from "./viber-postove";

const T = (iso: string) => new Date(iso).getTime();
const PUB = path.join(process.cwd(), "public", "ivailo", "viber");
const k = (n: number) => VIBER_POSTOVE[n - 1].kluch;

describe("Viber постовете за изданието в четвъртък, 03.12.2026 (чисто нови, 01.12)", () => {
  it("всеки файл го има, с точния размер и в лимитите на Viber", () => {
    for (const p of VIBER_POSTOVE) {
      if (p.kartina) {
        expect(p.kartina, p.kluch).toMatch(/^0312-.*\.jpeg$/); // нов файл + Viber иска .jpeg
        expect(statSync(path.join(PUB, p.kartina)).size, p.kluch).toBeLessThan(1_000_000);
      }
      if (p.video) {
        expect(p.video.fajl, p.kluch).toMatch(/^0312-.*\.mp4$/);
        expect(statSync(path.join(PUB, p.video.fajl)).size, p.kluch).toBe(p.video.razmer);
        expect(p.video.razmer).toBeLessThan(50_000_000);
        expect(p.video.sekundi).toBeLessThanOrEqual(180);
        expect(statSync(path.join(PUB, p.video.thumb)).size, p.kluch).toBeLessThan(100_000);
      }
    }
  });

  it("нови ключове (не се смесват със старите в automation_events), по ред, кратки, без „—“", () => {
    const kl = VIBER_POSTOVE.map((p) => p.kluch);
    expect(new Set(kl).size).toBe(kl.length);
    for (const x of kl) {
      expect(x).toMatch(/^0312-/);
      expect(x).not.toContain(":"); // ключът в базата е uebinar:<slug>:viber:<kluch>
    }
    for (let i = 1; i < VIBER_POSTOVE.length; i++) expect(T(VIBER_POSTOVE[i].koga)).toBeGreaterThan(T(VIBER_POSTOVE[i - 1].koga));
    for (const p of [...VIBER_POSTOVE, { kluch: "zakachen", tekst: VIBER_ZAKACHEN }]) {
      expect(p.tekst.length, p.kluch).toBeLessThanOrEqual(320);
      expect(p.tekst, p.kluch).not.toContain("—");
      expect(p.tekst, p.kluch).not.toMatch(/гарантира|№ ?1|най-добри|Petev\.ai|недел/i);
    }
  });

  it("графикът: вт 01.12 вечер → чт 03.12 19:00, 2 видеа, всичко преди обучението", () => {
    expect(VIBER_POSTOVE.length).toBeGreaterThanOrEqual(8);
    expect(VIBER_POSTOVE.length).toBeLessThanOrEqual(10);
    expect(VIBER_POSTOVE.filter((p) => p.video)).toHaveLength(2);
    expect(T(VIBER_POSTOVE[0].koga)).toBeGreaterThanOrEqual(T("2026-12-01T18:00:00+02:00"));
    expect(VIBER_POSTOVE.at(-1)!.koga).toBe("2026-12-03T19:00:00+02:00");
  });

  it("линкът за влизане е във Viber чак в последните 15 минути (Стефчо, Loom 25.11)", () => {
    const sLinka = VIBER_POSTOVE.filter((p) => p.tekst.includes("/vlez"));
    expect(sLinka.map((p) => p.koga)).toEqual(["2026-12-03T18:45:00+02:00", "2026-12-03T19:00:00+02:00"]);
    expect(VIBER_POSTOVE.find((p) => p.koga === "2026-12-03T18:00:00+02:00")!.tekst).toContain("18:45");
    expect(VIBER_ZAKACHEN).not.toContain("/vlez");
  });

  it("само един пост наведнъж: последният дължим, минал час не се трупа", () => {
    expect(dalzhimiPostove(T("2026-12-01T19:59:00+02:00"), new Set())).toEqual([]);
    expect(dalzhimiPostove(T("2026-12-01T20:03:00+02:00"), new Set())).toEqual([k(1)]);
    expect(dalzhimiPostove(T("2026-12-01T20:08:00+02:00"), new Set([k(1)]))).toEqual([]);
    // слято в сряда в 11:00: тръгва само постът от 10:00, не и видеото от вторник
    expect(dalzhimiPostove(T("2026-12-02T11:00:00+02:00"), new Set())).toEqual([k(2)]);
    // слято в сряда вечерта: само видеото от 20:30, нищо от деня
    expect(dalzhimiPostove(T("2026-12-02T21:00:00+02:00"), new Set())).toEqual([k(5)]);
    expect(dalzhimiPostove(T("2026-12-03T09:05:00+02:00"), new Set([k(5)]))).toEqual([k(6)]);
    // спрян Viber до 18:50 в четвъртък: само „15 минути“ (с линка), не и „1 час“
    expect(dalzhimiPostove(T("2026-12-03T18:50:00+02:00"), new Set())).toEqual([k(9)]);
    expect(dalzhimiPostove(T("2026-12-03T19:02:00+02:00"), new Set([k(9)]))).toEqual([k(10)]);
    expect(dalzhimiPostove(T("2026-12-03T19:40:00+02:00"), new Set())).toEqual([]);
  });

  it("в този клон са одобрени (сливането на PR-а е одобрението на Ивайло)", () => {
    expect(VIBER_ODOBRENI).toBe(true);
  });
});
