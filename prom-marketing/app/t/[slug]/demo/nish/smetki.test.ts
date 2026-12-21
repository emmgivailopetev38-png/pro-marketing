// @vitest-environment node
import { describe, expect, it } from "vitest";
import { SABITIA, SPECIALISTI, ZAPISI } from "./danni";
import { aktivni, broyachi, celiyDen, min, sedmica, svobodni, utre } from "./smetki";

/* Данните на демото трябва да са честни: без двойни часове, в работното време,
   а обобщението и събитията да отговарят на масива. */

describe("демото за детския център: един масив, верни числа", () => {
  it("в целия ден няма два часа един върху друг", () => {
    const vse = celiyDen([]);
    for (const a of vse)
      for (const b of vse) {
        if (a === b || a.spec !== b.spec || a.den !== b.den) continue;
        const prepokriva = min(a.chas) < min(b.chas) + b.dalzh && min(b.chas) < min(a.chas) + a.dalzh;
        expect(prepokriva, `${a.id} и ${b.id}`).toBe(false);
      }
  });

  it("всеки час от седмицата е в работното време на специалиста", () => {
    for (const z of ZAPISI.filter((x) => x.den <= 5)) {
      const r = SPECIALISTI.find((s) => s.id === z.spec)!.rabota[z.den];
      expect(r, z.id).toBeTruthy();
      expect(min(z.chas) >= min(r![0]) && min(z.chas) + z.dalzh <= min(r![1]), z.id).toBe(true);
    }
  });

  it("обобщението на деня: 23 записани, 9 след 18:30, 1 отменен и запълнен", () => {
    const b = broyachi(SABITIA.length, []);
    expect(b).toMatchObject({ dnes: 23, sled1830: 9, otmeneni: 1, zapalneni: 1, prekasvania: 0 });
  });

  it("всеки час от събитията е свободен точно преди събитието", () => {
    SABITIA.forEach((s, i) => {
      if (!s.zapis || s.id === "e3") return;
      const z = ZAPISI.find((x) => x.id === s.zapis)!;
      if (z.den > 5) return;
      const predi = aktivni(i, []).filter((x) => x.id !== z.id);
      const sv = svobodni(z.usluga, z.den, z.dalzh, predi).map((x) => x.chas);
      expect(sv, s.id).toContain(z.chas);
    });
  });

  it("събитие 2: първият свободен час при педиатрите днес е 09:30 в каб. 2", () => {
    const sv = svobodni("pediatar", 0, 30, aktivni(1, []), min("08:05"));
    expect(sv[0]).toEqual({ chas: "09:30", spec: "ped2" });
  });

  it("събитие 7: след 18:45 единственият свободен масаж до петък е пт 12:00", () => {
    const zaeti = aktivni(6, []);
    const sv = [1, 2, 3, 4].flatMap((d) => svobodni("masazh", d, 30, zaeti).map((x) => `${d} ${x.chas}`));
    expect(sv).toEqual(["4 12:00"]);
  });

  it("отчетът се смята от масива и опитът Ви го сменя", () => {
    const s = sedmica([]);
    expect(s.otmeneni).toBe(6);
    expect(s.zapalneni).toBe(5);
    expect(s.poGrupi.reduce((a, g) => a + g.n, 0)).toBe(s.obshto);
    const opit = { ...ZAPISI[0], id: "o1", opit: true, den: 4, chas: "12:00", spec: "masazh" as const, usluga: "masazh" as const };
    expect(sedmica([opit]).obshto).toBe(s.obshto + 1);
    expect(utre(celiyDen([])).semeistva).toBeGreaterThan(20);
  });
});
