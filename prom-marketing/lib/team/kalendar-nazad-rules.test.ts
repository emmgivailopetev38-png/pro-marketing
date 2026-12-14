import { describe, expect, it } from "vitest";
import { broiPoIzhod, kalendarHref, periodOt, plusDni, ponedelnik } from "./kalendar-nazad-rules";

const DNES = "2026-12-15"; // вторник
const PARVA = "2026-08-21"; // петък — първата среща в базата

describe("седмиците и месеците", () => {
  it("понеделникът и дните", () => {
    expect(ponedelnik("2026-12-15")).toBe("2026-12-14");
    expect(ponedelnik("2026-12-14")).toBe("2026-12-14");
    expect(ponedelnik("2026-12-20")).toBe("2026-12-14");
    expect(plusDni("2026-12-28", 7)).toBe("2027-01-04");
  });

  it("без параметър — тази седмица; напред няма, назад има", () => {
    const p = periodOt({}, DNES, PARVA);
    expect(p).toMatchObject({ vid: "sedmica", ot: "2026-12-14", doIzkl: "2026-12-21", tekusht: true, next: null, prev: "sedmica=2026-12-07", smeni: "mesec=2026-12" });
    expect(p.label).toBe("14–20 декември 2026");
  });

  it("седмица назад, през месеца; бъдеща седмица се свива до днешната", () => {
    const p = periodOt({ sedmica: "2026-11-04" }, DNES, PARVA);
    expect(p.ot).toBe("2026-11-02");
    expect(p.next).toBe("sedmica=2026-11-09");
    expect(periodOt({ sedmica: "2026-11-30" }, DNES, PARVA).label).toBe("30 ноември – 6 декември 2026");
    expect(periodOt({ sedmica: "2027-03-01" }, DNES, PARVA).ot).toBe("2026-12-14");
    expect(periodOt({ sedmica: "глупост" }, DNES, PARVA).ot).toBe("2026-12-14");
    expect(periodOt({ sedmica: "2026-02-31" }, DNES, PARVA).ot).toBe("2026-12-14");
  });

  it("назад до седмицата на първата среща, не по-далеч", () => {
    const p = periodOt({ sedmica: "2026-08-19" }, DNES, PARVA);
    expect(p.ot).toBe("2026-08-17");
    expect(p.prev).toBeNull();
    expect(periodOt({ sedmica: "2025-01-01" }, DNES, PARVA).ot).toBe("2026-08-17");
    expect(periodOt({}, DNES, null).prev).toBeNull();
  });

  it("месецът", () => {
    const p = periodOt({ mesec: "2026-11" }, DNES, PARVA);
    expect(p).toMatchObject({ vid: "mesec", ot: "2026-11-01", doIzkl: "2026-12-01", label: "ноември 2026", prev: "mesec=2026-10", next: "mesec=2026-12", smeni: "sedmica=2026-10-26", tekusht: false });
    expect(periodOt({ mesec: "2026-08" }, DNES, PARVA).prev).toBeNull();
    expect(periodOt({ mesec: "2026-12" }, DNES, PARVA).next).toBeNull();
    expect(periodOt({ mesec: "2027-05" }, DNES, PARVA).ot).toBe("2026-12-01");
    expect(periodOt({ mesec: "2025-01" }, DNES, PARVA).ot).toBe("2026-08-01");
  });
});

describe("адресът и броят", () => {
  it("пази филтрите ?v, ?c, ?g", () => {
    expect(kalendarHref({ v: "all", c: "abc", g: null }, "sedmica=2026-12-07")).toBe("/ekip/kalendar?v=all&c=abc&sedmica=2026-12-07#istoria");
    expect(kalendarHref({}, null)).toBe("/ekip/kalendar#istoria");
  });

  it("изходите", () => {
    const now = new Date("2026-12-15T12:00:00Z");
    expect(
      broiPoIzhod(
        [
          { status: "completed", at: "2026-12-14T10:00:00Z" },
          { status: "no_show", at: "2026-12-14T11:00:00Z" },
          { status: "cancelled", at: "2026-12-14T12:00:00Z" },
          { status: "accepted", at: "2026-12-14T13:00:00Z" },
          { status: "accepted", at: "2026-12-16T13:00:00Z" },
        ],
        now
      )
    ).toEqual({ vsichki: 5, doshli: 1, neDoshli: 1, otmeneni: 1, bezIzhod: 1, predstoyat: 1 });
  });
});
