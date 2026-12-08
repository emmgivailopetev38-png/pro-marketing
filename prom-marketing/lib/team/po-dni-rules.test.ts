import { describe, expect, it } from "vitest";
import type { NapredakActivity, PersonRef } from "./napredak-rules";
import { callsOfDay, dayLabel, daysOfMonth, monthLabel, monthWindow, parseDay, parseMonth, poDniRows, poDniTotal, shiftMonth } from "./po-dni-rules";

// Вторник 08.12.2026, 21:00 София (19:00 UTC).
const NOW = new Date("2026-12-08T19:00:00Z");
const SEZER: PersonRef = { key: "sezer", name: "Сезер Дурмуш", role: "setter", kind: "team", memberId: "m1" };
const TEAM = ["Сезер Дурмуш", "Теодор"];

const call = (at: string, outcome: string, contact = "c1"): NapredakActivity => ({
  contact_id: contact,
  activity_type: "call",
  occurred_at: at,
  created_at: at,
  created_by: "Сезер Дурмуш",
  metadata: { outcome },
});

describe("месецът", () => {
  it("чете ?m= и не пуска бъдеще или боклук", () => {
    expect(parseMonth("2026-11", NOW)).toBe("2026-11");
    expect(parseMonth("2027-01", NOW)).toBe("2026-12");
    expect(parseMonth("2020-01", NOW)).toBe("2026-12");
    expect(parseMonth("abc", NOW)).toBe("2026-12");
    expect(parseMonth(undefined, NOW)).toBe("2026-12");
  });

  it("мести месеца през годината", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(monthLabel("2026-12")).toBe("Декември 2026");
    expect(dayLabel("2026-12-08")).toBe("08.12 · вт");
  });

  it("текущият месец е до днес, старият — целият", () => {
    const dec = daysOfMonth("2026-12", NOW);
    expect(dec[0]).toBe("2026-12-08");
    expect(dec).toHaveLength(8);
    expect(daysOfMonth("2026-11", NOW)).toHaveLength(30);
  });

  it("границите са полунощ по София", () => {
    const w = monthWindow("2026-12");
    expect(w.from.toISOString()).toBe("2026-11-30T22:00:00.000Z");
    expect(w.to.toISOString()).toBe("2026-12-31T22:00:00.000Z");
  });

  it("денят трябва да е от месеца и да не е в бъдещето", () => {
    expect(parseDay("2026-12-08", "2026-12", NOW)).toBe("2026-12-08");
    expect(parseDay("2026-12-09", "2026-12", NOW)).toBeNull();
    expect(parseDay("2026-11-08", "2026-12", NOW)).toBeNull();
  });
});

describe("разговорите по дни", () => {
  const mine: NapredakActivity[] = [
    call("2026-12-08T09:00:00Z", "no_answer", "a"),
    call("2026-12-08T09:10:00Z", "talked", "b"),
    call("2026-12-08T22:30:00Z", "not_interested", "c"), // 00:30 на 9-и по София → извън „до днес“
    call("2026-12-07T10:00:00Z", "no_answer", "d"),
    // Среща, записана на 8-и за 10-и: работата е от 8-и.
    { contact_id: "e", activity_type: "meeting", occurred_at: "2026-12-10T08:00:00Z", created_at: "2026-12-08T12:00:00Z", created_by: "Сезер Дурмуш", metadata: { outcome: "meeting", team: true } },
    { contact_id: "f", activity_type: "note", occurred_at: "2026-12-08T12:00:00Z", created_at: "2026-12-08T12:00:00Z", created_by: "Сезер Дурмуш", metadata: {} },
  ];
  const bookings = [
    { created_at: "2026-12-08T12:00:00Z", notes: "нещо · Записа: Сезер Дурмуш", moved: false },
    { created_at: "2026-12-08T13:00:00Z", notes: "Записа: Теодор", moved: false },
  ];

  it("брои по ден и не смесва дните", () => {
    const rows = poDniRows({ mine, bookings, person: SEZER, teamNames: TEAM, month: "2026-12", now: NOW });
    const d8 = rows.find((r) => r.day === "2026-12-08")!;
    const d7 = rows.find((r) => r.day === "2026-12-07")!;
    expect(d8.calls).toBeGreaterThanOrEqual(2);
    expect(d8.noAnswer).toBe(1);
    expect(d8.booked).toBe(1);
    expect(d7.calls).toBe(1);
    const total = poDniTotal(rows);
    expect(total.calls).toBe(d8.calls + d7.calls);
    expect(total.workedDays).toBe(2);
  });

  it("списъкът за деня е само обажданията, по час", () => {
    const list = callsOfDay(mine, "2026-12-08");
    expect(list.map((c) => c.contact_id).slice(0, 2)).toEqual(["a", "b"]);
    expect(list.some((c) => c.contact_id === "f")).toBe(false);
    expect(list[0].outcome).toBe("no_answer");
  });
});
