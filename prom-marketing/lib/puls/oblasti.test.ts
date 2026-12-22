import { describe, expect, it } from "vitest";
import { chislaDnes, oblastiDnes, type VhodDnes } from "./oblasti";
import type { PulsSabitie } from "./types";

const SEGA = new Date("2026-12-22T13:00:00Z");
const kpi = (key: string, value: number, predi: number) => ({ key, value, predi, label: "", vid: "broi", delta: 0, poyasnenie: "", nagoreEDobre: true });
const PRAZNO: VhodDnes = { tablo: null, razhod: null, eurNaSreshta: null, posledenSinhron: null, rangove: [], neprocheteni: {}, neprocheteniVazhni: {}, poslednoPoTema: {} };
const PALNO: VhodDnes = {
  ...PRAZNO,
  tablo: {
    kpi: [kpi("liidove", 7, 5), kpi("zapisani", 2, 2), kpi("nabirania", 30, 41)],
    sreshti: { poGrafik: 4, provedeni: 1, neDoshli: 0, otmeneni: 0, premesteni: 0, bezIzhod: 0, predstoyat: 3, showRate: null, showRatePredi: null },
  } as unknown as VhodDnes["tablo"],
  razhod: { eur: 42.5, sinhron: "2026-12-22T08:00:00Z" },
  eurNaSreshta: 14.8,
  posledenSinhron: "2026-12-22T08:00:00Z",
  rangove: [
    { at: "2026-09-01T00:00:00Z", results: { a: 1 } },
    { at: "2026-12-20T04:11:59Z", results: { a: 3, b: null, c: 11 } },
  ],
};
const posl = { id: "1", tema: "pari", zaglavie: "Плащане 100 €" } as PulsSabitie;
const red = (v: VhodDnes, t: string) => oblastiDnes(v, SEGA).find((o) => o.tema === t)!;

describe("числата за „Днес“", () => {
  it("шест плочки с посока и предишния ден", () => {
    const c = chislaDnes(PALNO);
    expect(c.map((x) => x.stoinost.replace(/\s/g, " "))).toEqual(["7", "2", "4", "30", "42,50 €", "14,80 €"]);
    expect(c.map((x) => x.promiana)).toEqual(["nagore", "ravno", null, "nadolu", null, null]);
    expect(c[0].pod).toBe("вчера по това време 5");
    expect(c[5].nagoreEDobre).toBe(false);
  });
  it("без източници — тирета, не нули", () => {
    expect(chislaDnes(PRAZNO).map((x) => x.stoinost)).toEqual(["—", "—", "—", "—", "—", "—"]);
  });
  it("няма ред за днес от Meta → „—“, не „0 €“", () => {
    expect(chislaDnes({ ...PALNO, razhod: { eur: 0, sinhron: null } })[4]).toMatchObject({ stoinost: "—", pod: "няма данни за днес" });
  });
});

describe("областите", () => {
  it("десет теми, без обзора", () => {
    const o = oblastiDnes(PALNO, SEGA);
    expect(o).toHaveLength(10);
    expect(o.some((x) => x.tema === "obzor")).toBe(false);
    expect(red(PALNO, "zapitvane").red).toBe("7 нови днес");
    expect(red(PALNO, "sreshta").red).toBe("4 днес");
    expect(red(PALNO, "ekip").red).toBe("30 набирания днес");
    expect(red(PALNO, "reklama")).toMatchObject({ sastoyanie: "ok" });
  });
  it("спрял синхрон с Meta → внимание с датата", () => {
    expect(red({ ...PALNO, posledenSinhron: "2026-12-19T08:00:00Z" }, "reklama")).toMatchObject({
      sastoyanie: "vnimanie",
      red: "Meta синхронът не е вървял от 19.12",
    });
  });
  it("SEO: последната проверка, над месец е внимание", () => {
    expect(red(PALNO, "seo")).toMatchObject({ sastoyanie: "ok", red: "1 от 3 думи в топ 10 · проверено 20.12" });
    expect(red({ ...PALNO, rangove: [{ at: "2026-10-07T04:11:59Z", results: { a: 3 } }] }, "seo").sastoyanie).toBe("vnimanie");
  });
  it("последното събитие, празно и проблем в системата", () => {
    expect(red({ ...PALNO, poslednoPoTema: { pari: posl }, neprocheteni: { pari: 2 } }, "pari")).toMatchObject({ red: "последно: Плащане 100 €", neprocheteni: 2 });
    expect(red(PALNO, "sait")).toMatchObject({ sastoyanie: "nyama", red: "Още няма събития" });
    expect(red({ ...PALNO, neprocheteniVazhni: { sistema: 1 } }, "sistema").sastoyanie).toBe("problem");
  });
});
