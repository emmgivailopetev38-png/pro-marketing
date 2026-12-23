import { describe, expect, it } from "vitest";
import { tabloPoChovek } from "./tablo-po-chovek";
import type { DashChovek, DashCloserRed, DashSetterRed } from "./dashboard-types";

const ch = (key: string, name: string, role: DashChovek["role"], active = true): DashChovek => ({ key, name, role, memberId: null, active });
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
      { key: "sezer", ime: "Сезер", nabirania: 40, vdignali: 12, razgovori: 8, zapisani: 5, doshli: 0, sdelki: 0, bezRabota: false },
      { key: "georgi", ime: "Джордж", nabirania: 3, vdignali: 1, razgovori: 1, zapisani: 0, doshli: 4, sdelki: 1, bezRabota: false },
      { key: "teodor", ime: "Теодор", nabirania: 0, vdignali: 0, razgovori: 0, zapisani: 0, doshli: 0, sdelki: 0, bezRabota: true },
    ]);
    expect(JSON.stringify(r)).not.toContain("999");
  });

  it("активен сетър или продавач с нули остава, с bezRabota", () => {
    const r = tabloPoChovek({ setteri: [setter(sezer, 0, 0, 0, 0)], closeri: [closer(prazen, 0, 0)] });
    expect(r.map((x) => [x.key, x.bezRabota])).toEqual([["sezer", true], ["teodor", true]]);
  });

  it("продавач със срещи по график, предстоящи или оферти не е „без работа“", () => {
    const s = (o: Partial<DashCloserRed>) => tabloPoChovek({ setteri: [], closeri: [{ ...closer(prazen, 0, 0), ...o }] });
    expect(s({ poGrafik: 3, oferti: 1 })).toMatchObject([{ key: "teodor", doshli: 0, sdelki: 0, bezRabota: false }]);
    expect(s({ poGrafik: 3 })[0].bezRabota).toBe(false);
    expect(s({ predstoyat: 1 })[0].bezRabota).toBe(false);
    expect(s({ oferti: 1 })[0].bezRabota).toBe(false);
    expect(s({})[0].bezRabota).toBe(true);
  });

  it("сетър с DQ, пратен на уебинара или повторно набиране не е „без работа“", () => {
    const s = (o: Partial<DashSetterRed>) => tabloPoChovek({ setteri: [{ ...setter(sezer, 0, 0, 0, 0), ...o }], closeri: [] })[0].bezRabota;
    expect([s({ dq: 1 }), s({ naUebinar: 1 }), s({ followUp: 1 }), s({})]).toEqual([false, false, false, true]);
  });

  it("работата от двата отчета се събира: нулите като клоузър не скриват сетъра и обратно", () => {
    const r = tabloPoChovek({ setteri: [setter(georgi, 0, 0, 0, 0)], closeri: [{ ...closer(georgi, 0, 0), oferti: 2 }] });
    expect(r).toMatchObject([{ key: "georgi", bezRabota: false }]);
  });

  it("собственик само с предстоящи срещи (всички колони 0) не излиза", () => {
    expect(tabloPoChovek({ setteri: [], closeri: [{ ...closer(ch("ivailo", "Ивайло", "owner"), 0, 0), predstoyat: 2 }] })).toEqual([]);
  });

  it("неактивен с нули не излиза, а с работа излиза", () => {
    const napusnal = ch("dimitar", "Димитър", "setter", false);
    expect(tabloPoChovek({ setteri: [setter(napusnal, 0, 0, 0, 0)], closeri: [] })).toEqual([]);
    expect(tabloPoChovek({ setteri: [setter(napusnal, 2, 0, 0, 0)], closeri: [] })).toMatchObject([{ key: "dimitar", bezRabota: false }]);
  });

  it("мениджър или собственик с нули не излиза", () => {
    const m = ch("menidzhar", "Мениджър", "manager");
    const o = ch("ivailo", "Ивайло", "owner");
    expect(tabloPoChovek({ setteri: [setter(m, 0, 0, 0, 0)], closeri: [closer(o, 0, 0)] })).toEqual([]);
  });

  it("работилите са отгоре, после тези без работа по име", () => {
    const r = tabloPoChovek({
      setteri: [setter(ch("ya", "Яна", "setter"), 0, 0, 0, 0), setter(ch("an", "Ани", "setter"), 0, 0, 0, 0), setter(sezer, 1, 0, 0, 0)],
      closeri: [closer(georgi, 1, 0)],
    });
    expect(r.map((x) => x.key)).toEqual(["sezer", "georgi", "an", "ya"]);
  });
});
