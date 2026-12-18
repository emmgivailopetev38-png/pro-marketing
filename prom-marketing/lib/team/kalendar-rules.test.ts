import { describe, expect, it } from "vitest";
import { busyByCloser, defaultScope, svobodniChasove, feedToken, groupByDay, readFeedToken, uchebniRazgovori, visibleMeetings, zaEkipa, type CalMeeting, type CalViewer } from "./kalendar-rules";
import { busyFor, findOverlap, type BusyMeeting } from "./sreshti-zastapvane";
import { buildFeedIcs, buildInviteIcs } from "@/lib/cal/ics";

const SECRET = "x".repeat(40);
const m = (id: string, at: string, closerId: string | null, bookedBy: string | null = null, status = "accepted"): CalMeeting => ({
  id,
  at,
  minutes: 60,
  name: `Човек ${id}`,
  phone: null,
  email: null,
  business: null,
  status,
  closerId,
  closer: closerId === "g" ? "Георги" : closerId === "t" ? "Теодор" : null,
  bookedBy,
  meetUrl: null,
  recording: null,
});
const closers = new Set(["g", "t"]);
const all = [m("1", "2026-11-25T10:00:00Z", "g", "Сезер Дурмуш"), m("2", "2026-11-25T10:00:00Z", "t", "Сезер Дурмуш"), m("3", "2026-11-26T12:00:00Z", null), m("4", "2026-11-26T13:00:00Z", "t", "Теодор")];

describe("календарът: кой какво вижда", () => {
  const owner: CalViewer = { kind: "owner", id: null, name: "Ивайло", role: "owner" };
  const teo: CalViewer = { kind: "member", id: "t", name: "Теодор", role: "sales" };
  const sezer: CalViewer = { kind: "member", id: "s", name: "Сезер Дурмуш", role: "setter" };
  const rey: CalViewer = { kind: "member", id: "r", name: "Ресан Хамид", role: "manager" };

  it("собственикът вижда всичко; екипът не вижда срещите на Ивайло", () => {
    expect(visibleMeetings(all, owner, "all", closers).map((x) => x.id)).toEqual(["1", "2", "3", "4"]);
    expect(visibleMeetings(all, rey, "all", closers).map((x) => x.id)).toEqual(["1", "2", "4"]);
  });

  it("„Моите“: клоузърът — които води; сетърът — които е записал", () => {
    expect(defaultScope(teo)).toBe("mine");
    expect(defaultScope(sezer)).toBe("all");
    expect(visibleMeetings(all, teo, "mine", closers).map((x) => x.id)).toEqual(["2", "4"]);
    expect(visibleMeetings(all, sezer, "mine", closers).map((x) => x.id)).toEqual(["1", "2"]);
  });

  it("групиране по дни и заети часове по клоузър", () => {
    expect(groupByDay(all).map((d) => [d.day, d.meetings.length])).toEqual([
      ["2026-11-25", 2],
      ["2026-11-26", 2],
    ]);
    const busy = busyByCloser(all, [{ id: "g", name: "Георги" }, { id: "t", name: "Теодор" }], new Date("2026-11-25T06:00:00Z"), 2);
    expect(busy[0].slots.map((s) => s.times.length)).toEqual([1, 1]);
    expect(busy[1].slots.map((s) => s.times.length)).toEqual([0, 1]);
  });
});

describe("линкът за абонамент", () => {
  it("подписан е и не се подправя", () => {
    const t = feedToken("abc-123", SECRET);
    expect(readFeedToken(t, SECRET)).toBe("abc-123");
    expect(readFeedToken(`${t}.ics`, SECRET)).toBe("abc-123");
    expect(readFeedToken(t.replace("abc-123", "abc-124"), SECRET)).toBeNull();
    expect(readFeedToken("owner.deadbeef", SECRET)).toBeNull();
    expect(readFeedToken(t, "y".repeat(40))).toBeNull();
  });
});

describe("застъпването е по водещ", () => {
  const busy: BusyMeeting[] = [
    { name: "А", startIso: "2026-11-25T10:00:00Z", minutes: 45, leaderId: "g" },
    { name: "Б", startIso: "2026-11-25T12:00:00Z", minutes: 45, leaderId: null },
  ];
  it("срещата на Георги не пречи на Теодор; срещата на Ивайло пречи само на Ивайло", () => {
    expect(findOverlap("2026-11-25T10:15:00Z", busyFor(busy, "g", closers))?.name).toBe("А");
    expect(findOverlap("2026-11-25T10:15:00Z", busyFor(busy, "t", closers))).toBeNull();
    expect(findOverlap("2026-11-25T12:00:00Z", busyFor(busy, "t", closers))).toBeNull();
    expect(findOverlap("2026-11-25T12:00:00Z", busyFor(busy, null, closers))?.name).toBe("Б");
  });
});

describe("ICS", () => {
  it("копието на собственика е „свободно“ време", () => {
    const base = { uid: "u", sequence: 0, method: "REQUEST" as const, startISO: "2026-11-25T10:00:00Z", minutes: 60, summary: "С", organizer: { name: "PM", email: "a@b.bg" }, attendee: { name: "И", email: "c@d.bg" } };
    expect(buildInviteIcs({ ...base, transparent: true })).toContain("TRANSP:TRANSPARENT");
    expect(buildInviteIcs(base)).toContain("TRANSP:OPAQUE");
  });
  it("абонаментният календар носи име и събитията", () => {
    const ics = buildFeedIcs("ProMarketing · срещи", [{ uid: "k-1", startISO: "2026-11-25T10:00:00Z", minutes: 60, summary: "👤 Иван" }]);
    expect(ics).toContain("METHOD:PUBLISH");
    expect(ics).toContain("X-WR-CALNAME:ProMarketing · срещи");
    expect(ics).toContain("UID:k-1");
    expect(ics).toContain("DTSTART:20261125T100000Z");
  });
});

import { partnerSeesThread } from "./messages-rules";
describe("съобщенията на партньора", () => {
  it("вижда общата, личните си и нишките по свои картони — не проектите и чуждите картони", () => {
    const own = new Set(["c1"]);
    expect(partnerSeesThread("general", "me", own)).toBe(true);
    expect(partnerSeesThread("direct:me|owner", "me", own)).toBe(true);
    expect(partnerSeesThread("direct:a|b", "me", own)).toBe(false);
    expect(partnerSeesThread("contact:c1", "me", own)).toBe(true);
    expect(partnerSeesThread("contact:c2", "me", own)).toBe(false);
    expect(partnerSeesThread("project:p1", "me", own)).toBe(false);
    expect(partnerSeesThread("task:t1", "me", own)).toBe(false);
  });
});

describe("Кой кога е на линия (графикът)", () => {
  it("с график — часовете за деня; без график — null; почивен ден — празно", () => {
    const grafik = { week: { "4": [18, 19, 20] }, days: { "2026-11-27": [] } };
    const rows = busyByCloser([], [{ id: "t", name: "Теодор", grafik }, { id: "g", name: "Георги" }], new Date("2026-11-26T06:00:00Z"), 2);
    expect(rows[0].slots[0].hours).toBe("18–21");
    expect(rows[0].slots[1].hours).toBeNull();
    expect(rows[1].slots[0].hours).toBe("");
  });
});

describe("📚 Учебните разговори на Ивайло (споделени с екипа)", () => {
  it("za_ekipa се чете само като истинско true", () => {
    expect(zaEkipa({ za_ekipa: true })).toBe(true);
    expect(zaEkipa({ za_ekipa: "true" })).toBe(false);
    expect(zaEkipa({ za_ekipa: false })).toBe(false);
    expect(zaEkipa(null)).toBe(false);
    expect(zaEkipa([true])).toBe(false);
  });
  it("излизат само срещите на Ивайло, които е споделил", () => {
    const rows = [
      { ...m("a", "2026-12-07T11:00:00Z", null), spodelen: true },
      { ...m("b", "2026-12-07T12:00:00Z", null), spodelen: false },
      { ...m("c", "2026-12-07T13:00:00Z", "g"), spodelen: true },
      m("d", "2026-12-07T14:00:00Z", null),
    ];
    expect(uchebniRazgovori(rows).map((r) => r.id)).toEqual(["a"]);
  });
});

describe("🟢 свободни часове — мрежата за сетъра", () => {
  // сряда 09.12.2026, 09:00 София (07:00Z)
  const now = new Date("2026-12-09T07:00:00Z");
  const week = { "1": [12, 13, 14], "2": [12, 13, 14], "3": [12, 13, 14], "4": [12, 13, 14], "5": [12, 13, 14] };
  const cl = [
    { id: "g", name: "Георги Мандаджиев", grafik: { week, days: {} } },
    { id: "t", name: "Теодор", grafik: null },
  ];
  const ms = [
    { ...m("1", "2026-12-09T11:00:00Z", "g"), name: "Иван Колев", produkt: "programa" as const }, // 13:00 София
    { ...m("2", "2026-12-09T10:00:00Z", "g", null, "cancelled"), name: "Отменен" }, // 12:00, не се брои
  ];
  const grid = svobodniChasove(ms, cl, now, 2);
  const day = grid.days[0];
  const g = day.rows.find((r) => r.id === "g")!;
  const at = (h: number) => g.cells.find((k) => k.hour === h)!;

  it("свободно по графика, заето с името и продукта, късен час след графика", () => {
    expect(grid.days.map((d) => d.day)).toEqual(["2026-12-09", "2026-12-10"]);
    expect(at(12).st).toBe("free");
    expect(at(13)).toMatchObject({ st: "busy", name: "Иван Колев", produkt: "programa" });
    expect(at(14).st).toBe("free");
    expect(at(15).st).toBe("late");
    expect(at(19).st).toBe("late");
    expect(at(10).st).toBe("off");
    expect(g.free).toBe(2);
    expect(at(12).local).toBe("2026-12-09T12:00");
  });

  it("без график — нищо свободно; колоните покриват поне 10–19", () => {
    const t = day.rows.find((r) => r.id === "t")!;
    expect(t.scheduled).toBe(false);
    expect(t.free).toBe(0);
    expect(grid.hours[0]).toBe(10);
    expect(grid.hours.at(-1)).toBe(19);
  });

  it("минал час и час под 30 минути напред не са свободни", () => {
    const later = svobodniChasove(ms, cl, new Date("2026-12-09T10:45:00Z"), 1); // 12:45 София
    const r = later.days[0].rows[0];
    expect(r.cells.find((k) => k.hour === 12)!.st).toBe("past");
    expect(r.cells.find((k) => k.hour === 13)!.st).toBe("busy");
    expect(r.cells.find((k) => k.hour === 14)!.st).toBe("free");
  });
});

describe("buknatiOtMen — „👤 Букнати от мен“ (15.12.2026)", () => {
  it("оставя само срещите, записани от гледащия; без белег не влиза", async () => {
    const { buknatiOtMen } = await import("./kalendar-rules");
    const rows = [
      { id: "1", bukerParam: "sezer" },
      { id: "2", bukerParam: "rei" },
      { id: "3", bukerParam: null },
      { id: "4" },
      { id: "5", bukerParam: "sezer" },
    ];
    expect(buknatiOtMen(rows, "sezer").map((r) => r.id)).toEqual(["1", "5"]);
    expect(buknatiOtMen(rows, "ivailo")).toEqual([]);
  });
});

describe("🗓 назад — какво се е случило в мрежите (18.12.2026)", () => {
  // петък 18.12.2026, 15:00 София (13:00Z)
  const now = new Date("2026-12-18T13:00:00Z");
  const cl = [{ id: "g", name: "Георги", grafik: { week: { "1": [12, 13, 14] }, days: {} } }];
  const ms = [
    { ...m("a", "2026-12-14T10:00:00Z", "g", null, "completed"), name: "Иван" }, // пон 12:00
    { ...m("b", "2026-12-14T11:00:00Z", "g", null, "no_show"), name: "Мария" }, // пон 13:00
    { ...m("c", "2026-12-14T12:00:00Z", "g", null, "cancelled"), name: "Отменен" }, // пон 14:00
    { ...m("d", "2026-12-14T12:00:00Z", "g", null, "completed"), name: "Петър" }, // пон 14:00 — на мястото на отменения
    { ...m("e", "2026-12-15T16:00:00Z", "g", null, "accepted"), name: "Висящ" }, // вт 18:00 — без изход
    { ...m("f", "2026-12-18T14:00:00Z", "g", null, "accepted"), name: "Сега" }, // пт 16:00 — предстои
  ];
  const dni = ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"];

  it("минала среща стои в часа си с изхода; отменената отстъпва на проведената", async () => {
    const grid = svobodniChasove(ms, cl, now, dni);
    expect(grid.days.map((d) => d.day)).toEqual(dni);
    const pon = grid.days[0].rows[0];
    const at = (h: number) => pon.cells.find((k) => k.hour === h)!;
    expect(at(12)).toMatchObject({ st: "minala", ishod: "doshal", name: "Иван", id: "a" });
    expect(at(13)).toMatchObject({ st: "minala", ishod: "nedoshal" });
    expect(at(14)).toMatchObject({ st: "minala", ishod: "doshal", name: "Петър" });
    expect(grid.days[0].minali).toEqual({ doshal: 2, nedoshal: 1, otmenena: 1, bez: 0 });
    const vt = grid.days[1].rows[0].cells.find((k) => k.hour === 18)!;
    expect(vt).toMatchObject({ st: "minala", ishod: "bez" });
    const pt = grid.days[4].rows[0].cells.find((k) => k.hour === 16)!;
    expect(pt).toMatchObject({ st: "busy", id: "f" });
    expect(grid.days[0].rows[0].free).toBe(0);
  });

  it("„Кой кога е зает“ — минал ден с изходите, без графика", () => {
    const rows = busyByCloser(ms, [{ id: "g", name: "Георги" }], now, dni);
    expect(rows[0].minal).toBe(true);
    expect(rows[0].slots[0].times).toEqual(["12:00 ✅", "13:00 🙈", "14:00 ❌", "14:00 ✅"]);
    expect(rows[4].minal).toBe(false);
    expect(rows[4].slots[0].times).toEqual(["16:00"]);
  });
});
