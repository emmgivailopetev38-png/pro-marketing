import { describe, expect, it } from "vitest";
import {
  applyPreset,
  canBookLate,
  fitsGrafik,
  grafikPoDni,
  grafikRed,
  fitsGrafikOrLate,
  isLateSlot,
  lateSlots,
  freeSlots,
  grafikMessage,
  grafikMessageAll,
  hasAnyHour,
  hoursFor,
  hoursLabel,
  isDayOverride,
  nextDays,
  readGrafik,
  slotLabel,
  toggleDayHour,
  toggleWeekHour,
  toggleWeekRow,
  type Grafik,
} from "./grafik-rules";

// 26.11.2026 е четвъртък (ISO „4“); зимно време в София = UTC+2.
const THU = "2026-11-26";
const teodor: Grafik = { week: { "4": [18, 19, 20], "5": [10, 11] }, days: {} };

describe("графикът · четене", () => {
  it("без график (null, масив, текст) → null", () => {
    expect(readGrafik(null)).toBeNull();
    expect(readGrafik([1, 2])).toBeNull();
    expect(readGrafik("18-21")).toBeNull();
  });

  it("чисти часовете: извън 10–21, повторени и дробни отпадат", () => {
    const g = readGrafik({ week: { "1": [9, 10, 10, 21, 22, 12.5, "13"] }, days: {} })!;
    expect(g.week["1"]).toEqual([10, 13, 21]);
  });

  it("празен ден в „конкретни дни“ се пази (= не е на линия), миналите дни отпадат", () => {
    const g = readGrafik({ week: {}, days: { "2026-11-20": [18], [THU]: [] } }, "2026-11-25")!;
    expect(g.days).toEqual({ [THU]: [] });
    expect(isDayOverride(g, THU)).toBe(true);
    expect(hasAnyHour(g)).toBe(false);
  });
});

describe("графикът · побира ли се срещата", () => {
  it("без график — всеки час е позволен (както досега)", () => {
    expect(fitsGrafik(null, "2026-11-26T08:00:00Z")).toBe(true);
  });

  it("18:00 в четвъртък е на линия; 17:00 — не", () => {
    expect(fitsGrafik(teodor, "2026-11-26T16:00:00Z")).toBe(true); // 18:00 София
    expect(fitsGrafik(teodor, "2026-11-26T15:00:00Z")).toBe(false); // 17:00 София
  });

  it("среща в 20:30 (60 мин) стига до 21:30 → трябва и 21:00, а него го няма", () => {
    expect(fitsGrafik(teodor, "2026-11-26T18:00:00Z")).toBe(true); // 20:00
    expect(fitsGrafik(teodor, "2026-11-26T18:30:00Z")).toBe(false); // 20:30
  });

  it("конкретният ден заменя обичайната седмица", () => {
    const off = { ...teodor, days: { [THU]: [] } };
    expect(fitsGrafik(off, "2026-11-26T16:00:00Z")).toBe(false);
    expect(hoursFor(off, "2026-12-03")).toEqual([18, 19, 20]);
  });
});

describe("графикът · свободните часове", () => {
  it("по графика, без заетите, без миналото и без часа след по-малко от 30 мин", () => {
    const busy = [{ at: "2026-11-26T17:00:00Z", minutes: 60 }]; // 19:00–20:00 София
    const slots = freeSlots(teodor, busy, new Date("2026-11-26T06:00:00Z"), { days: 7 });
    expect(slots.slice(0, 4)).toEqual(["2026-11-26T18:00", "2026-11-26T20:00", "2026-11-27T10:00", "2026-11-27T11:00"]);
    expect(slots).toContain("2026-12-03T19:00");

    const late = freeSlots(teodor, [], new Date("2026-11-26T15:45:00Z"), { days: 0 });
    expect(late).toEqual(["2026-11-26T19:00", "2026-11-26T20:00"]);
  });

  it("без график → няма предложения; ограничението се спазва", () => {
    expect(freeSlots(null, [], new Date("2026-11-26T06:00:00Z"))).toEqual([]);
    expect(freeSlots(teodor, [], new Date("2026-11-26T06:00:00Z"), { limit: 2 })).toHaveLength(2);
  });
});

describe("графикът · надписите", () => {
  it("часовете се слепват", () => {
    expect(hoursLabel([17, 18, 19, 20])).toBe("17–21");
    expect(hoursLabel([12, 10, 11, 17, 18])).toBe("10–13 · 17–19");
    expect(hoursLabel([])).toBe("");
  });

  it("часът и отказът за сетъра", () => {
    expect(slotLabel("2026-11-26T18:00")).toBe("чт 26.11 18:00");
    const msg = grafikMessage("Теодор", "2026-11-26T08:00:00Z", ["2026-11-26T18:00", "2026-11-27T10:00"]);
    expect(msg).toContain("Теодор не е на линия в чт 26.11 10:00");
    expect(msg).toContain("чт 26.11 18:00 · пт 27.11 10:00");
    expect(grafikMessage("Теодор", "2026-11-26T08:00:00Z", [])).toContain("няма свободен час");
    expect(grafikMessageAll("2026-11-26T08:00:00Z", [{ name: "Теодор", slots: [] }, { name: "Джордж", slots: ["2026-11-26T12:00"] }])).toContain(
      "Джордж: чт 26.11 12:00"
    );
  });
});

describe("графикът · цъкането", () => {
  it("клетка от седмицата се включва и изключва; влаченето държи едно състояние", () => {
    const g = toggleWeekHour(teodor, "4", 17);
    expect(g.week["4"]).toEqual([17, 18, 19, 20]);
    expect(toggleWeekHour(g, "4", 17).week["4"]).toEqual([18, 19, 20]);
    expect(toggleWeekHour(g, "4", 17, true).week["4"]).toEqual([17, 18, 19, 20]);
  });

  it("цял ред: празен → навсякъде; пълен → маха се", () => {
    const g = toggleWeekRow({ week: {}, days: {} }, 10);
    expect(Object.keys(g.week)).toHaveLength(7);
    expect(Object.keys(toggleWeekRow(g, 10).week)).toHaveLength(0);
  });

  it("конкретен ден се откъсва от седмицата; върне ли се същият — правилото се маха", () => {
    const g = toggleDayHour(teodor, THU, 18);
    expect(g.days[THU]).toEqual([19, 20]);
    expect(g.week["4"]).toEqual([18, 19, 20]);
    const back = toggleDayHour(g, THU, 18);
    expect(isDayOverride(back, THU)).toBe(false);
  });

  it("готовите седмици пазят конкретните дни", () => {
    const g = applyPreset({ week: {}, days: { [THU]: [] } }, "vecher");
    expect(g.week["1"]).toEqual([17, 18, 19, 20]);
    expect(g.week["6"]).toBeUndefined();
    expect(g.days[THU]).toEqual([]);
  });

  it("следващите дни са поредни", () => {
    expect(nextDays(new Date("2026-11-26T06:00:00Z"), 3)).toEqual(["2026-11-26", "2026-11-27", "2026-11-28"]);
  });
});

describe("графикът · 🌙 късен час от сетъра (до 20:00)", () => {
  // Георги/Теодор: пон–пет 12–18 (последният час в графика е 17:00–18:00).
  const georgi: Grafik = { week: Object.fromEntries(["1", "2", "3", "4", "5"].map((d) => [d, [12, 13, 14, 15, 16, 17]])), days: {} };

  it("кой може: сетър, мениджър, собственик; клоузърът — не", () => {
    expect(canBookLate("setter")).toBe(true);
    expect(canBookLate("manager")).toBe(true);
    expect(canBookLate("owner")).toBe(true);
    expect(canBookLate("sales")).toBe(false);
    expect(canBookLate(null)).toBe(false);
  });

  it("делник след графика до 20:00 е късен час; 19:00–19:45 влиза, 19:30 и 20:00 — не", () => {
    expect(isLateSlot(georgi, "2026-11-26T16:00:00Z")).toBe(true); // чт 18:00
    expect(isLateSlot(georgi, "2026-11-26T17:00:00Z")).toBe(true); // чт 19:00
    expect(isLateSlot(georgi, "2026-11-26T15:30:00Z")).toBe(true); // чт 17:30 → до 18:15
    expect(isLateSlot(georgi, "2026-11-26T17:30:00Z")).toBe(false); // 19:30 → 20:15
    expect(isLateSlot(georgi, "2026-11-26T18:00:00Z")).toBe(false); // 20:00
    expect(isLateSlot(georgi, "2026-11-26T14:00:00Z")).toBe(false); // 16:00 е в графика
  });

  it("преди графика, събота и ден „не съм на линия“ — не", () => {
    expect(isLateSlot(georgi, "2026-11-26T09:00:00Z")).toBe(false); // 11:00
    expect(isLateSlot(georgi, "2026-11-28T16:00:00Z")).toBe(false); // сб 18:00
    expect(isLateSlot({ ...georgi, days: { [THU]: [] } }, "2026-11-26T16:00:00Z")).toBe(false);
    expect(isLateSlot(null, "2026-11-26T16:00:00Z")).toBe(false);
  });

  it("сетърът минава до 20:00, без право — само по графика", () => {
    expect(fitsGrafikOrLate(georgi, "2026-11-26T17:00:00Z", true)).toBe(true);
    expect(fitsGrafikOrLate(georgi, "2026-11-26T17:00:00Z", false)).toBe(false);
    expect(fitsGrafikOrLate(georgi, "2026-11-26T12:00:00Z", false)).toBe(true); // 14:00
  });

  it("късните свободни часове: само делник, без заетите", () => {
    const busy = [{ at: "2026-11-26T16:00:00Z", minutes: 45 }]; // чт 18:00 е заето
    const late = lateSlots(georgi, busy, new Date("2026-11-26T06:00:00Z"), { days: 2 });
    expect(late).toEqual(["2026-11-26T19:00", "2026-11-27T18:00", "2026-11-27T19:00"]);
  });
});

describe("графикът по дни за сетъра (15.12.2026, Рей)", () => {
  // вт 15.12.2026, 07:00 UTC = 09:00 София
  const now = new Date("2026-12-15T07:00:00Z");
  const g = { week: { "1": [12, 13, 14, 15, 16, 17], "2": [12, 13, 14, 15, 16, 17], "3": [12, 13, 14, 15, 16, 17], "4": [12, 13, 14, 15, 16, 17], "5": [12, 13, 14, 15, 16, 17] }, days: { "2026-12-16": [], "2026-12-17": [14, 15] } };
  it("всеки ден: кога е на линия; блокиран и сменен ден личат", () => {
    const dni = grafikPoDni(g, now, 4);
    expect(dni.map((d) => d.day)).toEqual(["2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18"]);
    expect(dni[0]).toMatchObject({ chasove: "12–18", smenen: false });
    expect(dni[1]).toMatchObject({ chasove: "", smenen: true });
    expect(dni[2]).toMatchObject({ chasove: "14–16", smenen: true });
    const red = grafikRed(dni);
    expect(red).toContain("15.12 12–18");
    expect(red).toContain("16.12 ⛔ блокиран");
    expect(red).toContain("17.12 14–16 (сменен)");
  });
  it("събота без график в седмицата → „не работи“; без график изобщо → нищо", () => {
    expect(grafikRed(grafikPoDni(g, new Date("2026-12-19T07:00:00Z"), 1))).toContain("не работи");
    expect(grafikPoDni(null, now)).toEqual([]);
  });
});

describe("графикът · официални празници (20.12.2026)", () => {
  const wd = ["1", "2", "3", "4", "5"];
  const g: Grafik = { week: Object.fromEntries(wd.map((d) => [d, [12, 13]])), days: {} };
  const now = new Date("2026-12-23T06:00:00Z"); // ср 08:00 София
  const days = (s: string[]) => new Set(s.map((x) => x.slice(0, 10)));

  it("24, 25, 26 и 28.12.2026 и 01.01.2027 са без часове, 29.12 и 31.12 имат", () => {
    const d = days(freeSlots(g, [], now, { days: 12, limit: 200 }));
    for (const h of ["2026-12-24", "2026-12-25", "2026-12-28", "2027-01-01"]) expect(d.has(h)).toBe(false);
    expect(d.has("2026-12-29")).toBe(true); // вторник
    expect(d.has("2026-12-31")).toBe(true); // работен ден
  });

  it("късните часове също не падат в празник", () => {
    const d = days(lateSlots({ week: { "4": [12], "5": [12], "1": [12] }, days: {} }, [], now, { days: 7, limit: 50 }));
    expect(d.has("2026-12-24")).toBe(false);
    expect(d.has("2026-12-25")).toBe(false);
    expect(d.has("2026-12-28")).toBe(false);
  });

  it("явно отворен ден в графика остава по-силен от празника", () => {
    const o: Grafik = { ...g, days: { "2026-12-25": [12] } };
    expect(days(freeSlots(o, [], now, { days: 3, limit: 50 })).has("2026-12-25")).toBe(true);
  });
});
