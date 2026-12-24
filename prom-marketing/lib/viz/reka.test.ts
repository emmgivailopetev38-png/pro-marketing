import { describe, expect, it } from "vitest";
import {
  cvyatNaStapka, dyalNadpis, izvodNaRekata, kadeEKapkata, lachi, MAX_IZTOCHNICI, MIN_DEBELINA, napraviKapki, narediLenta, narediPari, narediReka, sabranite, smetkaCel,
  type RekaGeometriya, type RekaVhod,
} from "./reka";

const IMENA = ["Meta реклама", "Сайт", "Академия", "Cal.com", "Ръчно", "Афилиейт", "Имейл", "Оферта", "Презентация"];
const iz = (b: number[]) => b.map((broi, i) => ({ kluch: `z${i}`, ime: IMENA[i], broi, cvyat: "--iz-meta" }));
function vhod(b: number[], izt: number[], dop: Partial<RekaVhod> = {}): RekaVhod {
  const kl = ["kontakt", "razg", "sresh", "ofer", "klient"], ime = ["контакта", "разговора", "срещи", "оферти", "клиента"], bez = ["без разговор", "без среща", "без оферта", "без отговор"];
  return {
    iztochnici: iz(izt),
    stapki: b.map((broi, i) => ({ kluch: kl[i], ime: ime[i], broi, ...(i === 0 ? { ime1: "контакт", imeOt: "контактите" } : {}) })),
    rakavi: b.slice(0, -1).map((x, i) => ({ sledStapka: kl[i], ime: bez[i], broi: x - b[i + 1] })),
    ...dop,
  };
}
const OBICHAEN = vhod([220, 104, 52, 14, 5], [141, 34, 18, 12, 9, 6], { tesnina: { sledStapka: "sresh", etiket: "Тук се запушва" } });
const SHIRINI = [318, 350, 520, 719, 720, 900, 1180, 1600];

/** Нито едно NaN, нито безкрайност, никъде в геометрията. */
const zdravo = (g: unknown) => expect(JSON.stringify(g, (_, v) => (typeof v === "number" && !Number.isFinite(v) ? "ЛОШО" : v))).not.toMatch(/ЛОШО|NaN|Infinity|undefined/);
const korito = (g: RekaGeometriya, kl: string) => g.koryta.find((k) => k.kluch === kl);

describe("narediReka", () => {
  it("0 контакта е празна река, без фигури", () => {
    for (const W of SHIRINI) {
      const g = narediReka(vhod([0, 0, 0, 0, 0], [0, 0]), W);
      expect(g.prazna).toBe(true);
      expect(g.koryta).toHaveLength(0);
      expect(napraviKapki(g)).toEqual([]);
      zdravo(g);
    }
    expect(narediReka({ iztochnici: [], stapki: [], rakavi: [] }, 1000).prazna).toBe(true);
  });

  it("ширината е точната бройка в един мащаб", () => {
    const g = narediReka(OBICHAEN, 1180);
    expect(g.posoka).toBe("legnala");
    expect(korito(g, "gl-0")!.debelina).toBeCloseTo(104 * g.mashtab, 6);
    expect(korito(g, "iz-z0")!.debelina).toBeCloseTo(141 * g.mashtab, 6);
    expect(korito(g, "ra-0")!.debelina).toBeCloseTo(116 * g.mashtab, 6);
    expect(korito(g, "gl-0")!.debelina + korito(g, "ra-0")!.debelina).toBeCloseTo(korito(g, "stvol")!.debelina, 6);
  });

  it("под прага се изправя: стъпките вървят надолу и нищо не излиза встрани", () => {
    const g = narediReka(OBICHAEN, 318);
    expect(g.posoka).toBe("izpravena");
    const y = g.stapki.map((s) => s.y);
    expect([...y].sort((a, b) => a - b)).toEqual(y);
    for (const r of g.rakavi) expect(r.ezero.x + Math.max(r.ezero.r, 44)).toBeLessThanOrEqual(318);
    for (const s of g.stapki) expect(s.x).toBeGreaterThanOrEqual(70);
  });

  it("надписите не се застъпват в никоя ширина", () => {
    const sluchai = [OBICHAEN, vhod([640, 90, 41, 12, 3], [300, 120, 80, 60, 40, 20, 10, 6, 4]), vhod([7, 1, 0, 0, 0], [4, 2, 1]), vhod([500, 498, 497, 3, 1], [500])];
    for (const v of sluchai) for (const W of SHIRINI) {
      const g = narediReka(v, W);
      zdravo(g);
      const leg = g.posoka === "legnala";
      for (let i = 1; i < g.stapki.length; i++) {
        const d = leg ? g.stapki[i].x - g.stapki[i - 1].x : g.stapki[i].y - g.stapki[i - 1].y;
        expect(d).toBeGreaterThanOrEqual(leg ? 84 : 72);
      }
      for (let i = 1; i < g.rakavi.length; i++) {
        const d = leg ? g.rakavi[i].x - g.rakavi[i - 1].x : g.rakavi[i].y - g.rakavi[i - 1].y;
        expect(d).toBeGreaterThanOrEqual(leg ? 92 : 46);
      }
      for (let i = 1; i < g.iztochnici.length; i++) {
        const d = leg ? g.iztochnici[i].y - g.iztochnici[i - 1].y : g.iztochnici[i].x - g.iztochnici[i - 1].x;
        expect(d).toBeGreaterThanOrEqual(leg ? 24 : 27);
      }
      for (const r of g.rakavi) expect(r.y + 46).toBeLessThanOrEqual(g.H);
    }
  });

  it("1–2 души: коритата се виждат и не са по-дебели от мащаба на малките бройки", () => {
    for (const b of [[1, 0, 0, 0, 0], [2, 1, 1, 0, 0], [1, 1, 1, 1, 1]]) {
      const g = narediReka(vhod(b, [b[0]]), 1100);
      zdravo(g);
      expect(g.mashtab).toBe(12);
      for (const k of g.koryta) expect(k.debelina).toBeGreaterThanOrEqual(MIN_DEBELINA);
    }
  });

  it("над 500: малките корита пазят поне 3 px", () => {
    const g = narediReka(vhod([640, 90, 41, 12, 3], [640]), 1180);
    expect(3 * g.mashtab).toBeLessThan(MIN_DEBELINA);
    expect(korito(g, "gl-3")!.debelina).toBe(MIN_DEBELINA);
    expect(g.rakavi[0].broi).toBe(550);
    expect(g.rakavi[0].ezero.tochki).toHaveLength(160);
  });

  it("стъпка с 0: няма корито след нея, остава сухо русло до края и няма край", () => {
    const g = narediReka(vhod([7, 1, 0, 0, 0], [4, 2, 1]), 1180);
    expect(korito(g, "gl-0")).toBeDefined();
    expect(korito(g, "gl-1")).toBeUndefined();
    expect(g.rakavi.map((r) => r.sledStapka)).toEqual(["kontakt", "razg"]);
    expect(g.krai).toBeNull();
    expect(g.suho).toHaveLength(4);
    expect(g.stapki[2].dyalKratak).toBe("0\u00a0%");
    expect(g.stapki[3].dyalKratak).toBeNull(); // 0 от 0 няма дял
  });

  it("стъпка, по-голяма от предишната, не прелива коритото", () => {
    const g = narediReka(vhod([10, 14, 3, 1, 1], [10]), 1180);
    zdravo(g);
    expect(korito(g, "gl-0")!.debelina).toBeLessThanOrEqual(korito(g, "stvol")!.debelina);
  });

  it("отбелязва теснината само на нейния ръкав", () => {
    expect(narediReka(OBICHAEN, 1180).rakavi.map((r) => r.tesnina)).toEqual([null, null, "Тук се запушва", null]);
  });
});

describe("sabranite", () => {
  it("над 7 източника: излишните се сливат в „Друго“, сборът се пази", () => {
    const s = sabranite(iz([100, 80, 60, 40, 30, 20, 10, 5, 4]), 349);
    expect(s).toHaveLength(MAX_IZTOCHNICI);
    expect(s.at(-1)).toMatchObject({ ime: "Друго", broi: 19 });
    expect(s.reduce((a, z) => a + z.broi, 0)).toBe(349);
  });
  it("точно 7 остават 7, без „Друго“", () => {
    const s = sabranite(iz([7, 6, 5, 4, 3, 2, 1]), 28);
    expect(s).toHaveLength(7);
    expect(s.some((z) => z.ime === "Друго")).toBe(false);
  });
  it("липсващите до общото влизат в „Друго“ и пак са най-много 7", () => {
    const s = sabranite(iz([7, 6, 5, 4, 3, 2, 1]), 30);
    expect(s).toHaveLength(7);
    expect(s.at(-1)).toMatchObject({ ime: "Друго", broi: 3 });
  });
  it("нулите отпадат", () => expect(sabranite(iz([3, 0, 2]), 5).map((z) => z.broi)).toEqual([3, 2]));
});

describe("течението", () => {
  it("една точка на човек, до тавана, и точно толкова стигат до всяка стъпка", () => {
    const k = napraviKapki(narediReka(OBICHAEN, 1180));
    expect(k).toHaveLength(220);
    expect(k.filter((q) => q.klient)).toHaveLength(5);
    expect(napraviKapki(narediReka(vhod([640, 90, 41, 12, 3], [640]), 1180))).toHaveLength(250);
  });
  it("точките са вътре в картината, по всяко време и в двете подредби", () => {
    for (const W of [318, 1180]) {
      const g = narediReka(OBICHAEN, W);
      for (const q of napraviKapki(g)) for (const t of [0, 3.3, 41, 500]) {
        const m = kadeEKapkata(g, q, t)!;
        expect(m).not.toBeNull();
        expect(m[0]).toBeGreaterThanOrEqual(0);
        expect(m[0]).toBeLessThanOrEqual(g.W);
        expect(m[1]).toBeLessThanOrEqual(g.H);
      }
    }
  });
});

describe("narediPari", () => {
  it("обичаен месец: остават и разходи в един мащаб", () => {
    const p = narediPari({ polucheni: 8700, razhodi: 4400 });
    expect(p.sastoyanie).toBe("na-plyus");
    expect(p.ostavat).toBe(4300);
    expect(p.potoci.map((x) => x.vid)).toEqual(["ostavat", "razhodi"]);
    expect(p.potoci[0].w / p.potoci[1].w).toBeCloseTo(4300 / 4400, 2);
  });
  it("месец на минус: каквото не достига е отделен поток", () => {
    const p = narediPari({ polucheni: 2100, razhodi: 3900 });
    expect(p).toMatchObject({ sastoyanie: "na-minus", ostavat: -1800 });
    expect(p.potoci.map((x) => x.vid)).toEqual(["razhodi", "nedostig"]);
    expect(p.vhod.map((x) => x.vid)).toEqual(["polucheni", "nedostig"]);
  });
  it("само разходи, само приход, нищо и счупени числа", () => {
    expect(narediPari({ polucheni: 0, razhodi: 500 }).potoci.map((x) => x.vid)).toEqual(["nedostig"]);
    expect(narediPari({ polucheni: 500, razhodi: 0 }).potoci.map((x) => x.vid)).toEqual(["ostavat"]);
    for (const p of [narediPari({ polucheni: 0, razhodi: 0 }), narediPari({ polucheni: NaN, razhodi: NaN })]) {
      expect(p.sastoyanie).toBe("prazno");
      zdravo(p);
    }
  });
});

describe("думите и цветовете", () => {
  it("дял", () => {
    expect(dyalNadpis(104, 220)).toBe("47\u00a0%");
    expect(dyalNadpis(1, 640)).toBe("под 1\u00a0%");
    expect(dyalNadpis(0, 0)).toBeNull();
  });
  it("от вода към златно", () => {
    expect(cvyatNaStapka(0, 5)).toBe("var(--reka-1)");
    expect(cvyatNaStapka(4, 5)).toBe("var(--reka-4)");
    expect(cvyatNaStapka(1, 5)).toContain("75%");
    expect(cvyatNaStapka(0, 1)).toBe("var(--reka-1)");
  });
  it("изводът за четец казва стъпките и къде се запушва", () => {
    expect(izvodNaRekata(OBICHAEN)).toBe("Пътят до клиент: 220 контакта, 104 разговора, 52 срещи, 14 оферти, 5 клиента. Тук се запушва: 38 без оферта.");
    expect(izvodNaRekata(vhod([1, 0], [1]))).toContain("1 контакт,");
  });
});

describe("лентата и целта", () => {
  it("минимум 3 px, нулата е 0, мащабът е общ", () => {
    const l = narediLenta([412, 186, 41, 23, 14, 0, 38], 84, 60);
    expect(l.debelini[0]).toBe(84);
    expect(l.debelini[4]).toBe(3);
    expect(l.debelini[5]).toBe(0);
    expect(l.debelini[1]).toBeCloseTo((186 / 412) * 84, 1);
    zdravo(l);
  });
  it("празна лента и две стъпки", () => {
    expect(narediLenta([0, 0], 84, 60).put).toBe("");
    expect(narediLenta([], 84, 60).put).toBe("");
    expect(narediLenta([2, 1], 84, 60).debelini).toEqual([24, 12]);
  });
  it("целта: 0, по пътя, над нея и без цел", () => {
    expect(smetkaCel(0, 15000)).toMatchObject({ izvarvyano: 0, minata: false, razlika: 15000 });
    expect(smetkaCel(3240, 15000).izvarvyano).toBeCloseTo(0.216);
    expect(smetkaCel(16200, 15000)).toMatchObject({ izvarvyano: 1, minata: true, razlika: 1200 });
    expect(smetkaCel(500, 0)).toMatchObject({ izvarvyano: 0, minata: false, imaCel: false });
    zdravo(smetkaCel(NaN, NaN));
    expect(lachi(0, 0, 96, 60, 1)).toBe("");
    expect(lachi(0, 1.2, 96, 60, 1)).not.toContain("NaN");
  });
});
