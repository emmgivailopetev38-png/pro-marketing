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

describe("🗓 календарите назад и напред (18.12.2026)", () => {
  const DO = "2027-01-25"; // 6 седмици напред от 15.12
  it("без ?sedmica — днес + 6 дни; първото „←“ е цялата тази седмица", async () => {
    const { kalendarProzorec } = await import("./kalendar-nazad-rules");
    const p = kalendarProzorec({}, DNES, PARVA, DO);
    expect(p.podrazbirane).toBe(true);
    expect(p.dni).toEqual(["2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21"]);
    expect(p.prev).toBe("sedmica=2026-12-14");
    expect(p.next).toBe("sedmica=2026-12-21");
    expect(p.minal).toBe(false);
  });
  it("в понеделник „←“ скача на миналата седмица", async () => {
    const { kalendarProzorec } = await import("./kalendar-nazad-rules");
    expect(kalendarProzorec({}, "2026-12-14", PARVA, DO).prev).toBe("sedmica=2026-12-07");
  });
  it("минала седмица — пон–нед, цялата минала, ← и → по седмица", async () => {
    const { kalendarProzorec } = await import("./kalendar-nazad-rules");
    const p = kalendarProzorec({ sedmica: "2026-12-09" }, DNES, PARVA, DO);
    expect(p).toMatchObject({ podrazbirane: false, ot: "2026-12-07", minal: true, prev: "sedmica=2026-11-30", next: "sedmica=2026-12-14", label: "7–13 декември 2026" });
    expect(p.dni[6]).toBe("2026-12-13");
  });
  it("напред до границата, назад до първата среща", async () => {
    const { kalendarProzorec } = await import("./kalendar-nazad-rules");
    expect(kalendarProzorec({ sedmica: "2026-12-21" }, DNES, PARVA, DO)).toMatchObject({ ot: "2026-12-21", minal: false, next: "sedmica=2026-12-28" });
    expect(kalendarProzorec({ sedmica: "2027-01-25" }, DNES, PARVA, DO).next).toBeNull();
    expect(kalendarProzorec({ sedmica: "2027-06-01" }, DNES, PARVA, DO).ot).toBe("2027-01-25");
    expect(kalendarProzorec({ sedmica: "2026-08-17" }, DNES, PARVA, DO).prev).toBeNull();
    expect(kalendarProzorec({}, DNES, null, DO).prev).toBeNull();
  });
  it("историята върви по същата седмица и напред; без граница — както досега", () => {
    expect(periodOt({ sedmica: "2026-12-21" }, DNES, PARVA, DO).ot).toBe("2026-12-21");
    expect(periodOt({}, DNES, PARVA, DO).next).toBe("sedmica=2026-12-21");
    expect(periodOt({ sedmica: "2026-12-21" }, DNES, PARVA).ot).toBe("2026-12-14");
    expect(kalendarHref({ v: "all" }, "sedmica=2026-12-07", "kalendar")).toBe("/ekip/kalendar?v=all&sedmica=2026-12-07#kalendar");
  });
});
