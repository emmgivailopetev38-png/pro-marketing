import { describe, expect, it } from "vitest";
import { statSync } from "node:fs";
import path from "node:path";
import { VIBER_ODOBRENI, VIBER_POSTOVE, VIBER_REZERVA_VIDEO, dalzhimiPostove } from "./viber-postove";

const T = (iso: string) => new Date(iso).getTime();
const PUB = path.join(process.cwd(), "public", "ivailo", "viber");

describe("Viber постовете (26.11.2026: кратки, с видео и картинки)", () => {
  it("всеки файл го има, с точния размер и в лимитите на Viber", () => {
    for (const p of [...VIBER_POSTOVE, ...VIBER_REZERVA_VIDEO]) {
      if (p.kartina) {
        expect(p.kartina, p.kluch).toMatch(/\.jpeg$/); // Viber иска .jpeg
        expect(statSync(path.join(PUB, p.kartina)).size, p.kluch).toBeLessThan(1_000_000);
      }
      if (p.video) {
        expect(statSync(path.join(PUB, p.video.fajl)).size, p.kluch).toBe(p.video.razmer);
        expect(p.video.razmer).toBeLessThan(50_000_000);
        expect(p.video.sekundi).toBeLessThanOrEqual(180);
        expect(statSync(path.join(PUB, p.video.thumb)).size, p.kluch).toBeLessThan(100_000);
      }
    }
  });

  it("кратки, без „—“, по ред и с уникални ключове", () => {
    const k = VIBER_POSTOVE.map((p) => p.kluch);
    expect(new Set(k).size).toBe(k.length);
    for (let i = 1; i < VIBER_POSTOVE.length; i++) expect(T(VIBER_POSTOVE[i].koga)).toBeGreaterThan(T(VIBER_POSTOVE[i - 1].koga));
    for (const p of VIBER_POSTOVE) {
      expect(p.tekst.length, p.kluch).toBeLessThanOrEqual(320);
      expect(p.tekst, p.kluch).not.toContain("—");
      expect(p.tekst, p.kluch).not.toMatch(/гарантира/i);
    }
  });

  it("линкът за влизане е във Viber чак в последните 15 минути (Стефчо, Loom 25.11)", () => {
    for (const k of ["15min", "11"]) expect(VIBER_POSTOVE.find((p) => p.kluch === k)!.tekst).toContain("https://ivailopetev.com/vlez");
    for (const p of VIBER_POSTOVE.filter((x) => !["15min", "11"].includes(x.kluch))) expect(p.tekst, p.kluch).not.toContain("/vlez");
    expect(VIBER_POSTOVE.find((p) => p.kluch === "10")!.tekst).toContain("18:45");
  });

  it("само един пост наведнъж: последният дължим (четвъртък, 03.12)", () => {
    expect(dalzhimiPostove(T("2026-12-01T18:00:00+02:00"), new Set())).toEqual([]);
    expect(dalzhimiPostove(T("2026-12-02T09:59:00+02:00"), new Set())).toEqual([]);
    expect(dalzhimiPostove(T("2026-12-02T10:03:00+02:00"), new Set())).toEqual(["6"]);
    expect(dalzhimiPostove(T("2026-12-02T10:08:00+02:00"), new Set(["6"]))).toEqual([]);
    // пуснато следобед: тръгва пропуснатият от 10:00, веднъж
    expect(dalzhimiPostove(T("2026-12-02T15:00:00+02:00"), new Set())).toEqual(["6"]);
    // пуснато вечерта: само „утре в 19:00“, не и пропуснатият от сутринта
    expect(dalzhimiPostove(T("2026-12-02T20:00:00+02:00"), new Set())).toEqual(["8"]);
    expect(dalzhimiPostove(T("2026-12-03T09:05:00+02:00"), new Set(["6", "8"]))).toEqual(["9"]);
    // спрян Viber до 18:50 в четвъртък: само „15 минути“, не и „1 час“
    expect(dalzhimiPostove(T("2026-12-03T18:50:00+02:00"), new Set())).toEqual(["15min"]);
    expect(dalzhimiPostove(T("2026-12-03T19:02:00+02:00"), new Set(["15min"]))).toEqual(["11"]);
    expect(dalzhimiPostove(T("2026-12-03T19:40:00+02:00"), new Set())).toEqual([]);
  });

  it("в графика няма „неделя“ — видеата (казват „в неделя“) са в резервата", () => {
    for (const p of VIBER_POSTOVE) {
      expect(p.tekst, p.kluch).not.toMatch(/недел/i);
      expect(p.video, p.kluch).toBeUndefined();
    }
    expect(VIBER_REZERVA_VIDEO.map((p) => p.kluch)).toEqual(["2", "3", "4", "5", "7"]);
  });

  it("спрени на 01.12.2026, докато Ивайло не одобри новите постове за новия канал", () => {
    expect(VIBER_ODOBRENI).toBe(false);
  });
});
