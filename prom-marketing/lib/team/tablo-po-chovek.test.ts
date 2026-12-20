import { describe, expect, it } from "vitest";
import { tabloPoChovek } from "./tablo-po-chovek";
import type { DashChovek, DashCloserRed, DashSetterRed } from "./dashboard-types";

const ch = (key: string, name: string, role: DashChovek["role"]): DashChovek => ({ key, name, role, memberId: null, active: true });
const setter = (c: DashChovek, n: number, v: number, r: number, z: number): DashSetterRed => ({
  chovek: c, nabirania: n, vdignali: v, razgovori: r, followUp: 0, zapisani: z, dq: 0, naUebinar: 0,
  vdignaliPct: null, zapisvanePct: null, showRate: null, prediNabirania: 0, prediZapisani: 0,
});
const closer = (c: DashChovek, prov: number, sd: number): DashCloserRed => ({
  chovek: c, poGrafik: prov, provedeni: prov, neDoshli: 0, otmeneni: 0, bezIzhod: 0, predstoyat: 0, dq: 0,
  oferti: 0, sdelki: sd, showRate: null, closeRate: null, stoinost: 999,
});

describe("таблото: екипът по човек", () => {
  const sezer = ch("sezer", "Сезер", "setter");
  const georgi = ch("georgi", "Джордж", "sales");
  const prazen = ch("teodor", "Теодор", "sales");

  it("сглобява сетъра и клоузъра на един ред, без пари", () => {
    const r = tabloPoChovek({
      setteri: [setter(sezer, 40, 12, 8, 5), setter(georgi, 3, 1, 1, 0)],
      closeri: [closer(georgi, 4, 1), closer(prazen, 0, 0)],
    });
    expect(r).toEqual([
      { key: "sezer", ime: "Сезер", nabirania: 40, vdignali: 12, razgovori: 8, zapisani: 5, doshli: 0, sdelki: 0 },
      { key: "georgi", ime: "Джордж", nabirania: 3, vdignali: 1, razgovori: 1, zapisani: 0, doshli: 4, sdelki: 1 },
    ]);
    expect(JSON.stringify(r)).not.toContain("999");
  });

  it("човек само с нули не излиза", () => {
    expect(tabloPoChovek({ setteri: [setter(prazen, 0, 0, 0, 0)], closeri: [] })).toEqual([]);
  });
});
