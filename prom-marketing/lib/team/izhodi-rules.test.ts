import { describe, expect, it } from "vitest";
import { bookingOutcome, CANCEL_REASONS, isMeetingOutcome, MEETING_OUTCOMES, outcomePlan, outcomesByBooking, pregovoriTitle, PROVEDENA_IZHODI, readMeetingOutcome } from "./izhodi-rules";
import { callStats, closerStats, type NapredakActivity, type NapredakBooking, type PersonRef, type Window } from "./napredak-rules";

describe("петте изхода на среща → статус, етап, звънене", () => {
  it("ключовете + „пропусната от нас“ (15.12.2026) + „в преговори“ (16.12.2026)", () => {
    expect([...MEETING_OUTCOMES]).toEqual(["closed", "offered", "negotiating", "dq", "no_show", "cancelled", "missed_by_us"]);
    expect(isMeetingOutcome("negotiating")).toBe(true);
    expect(isMeetingOutcome("completed")).toBe(false);
    expect(CANCEL_REASONS).toContain("пренасочен към уебинара");
  });
  it("💰 затворена → completed + пътят „Спечелен“, без звънене", () => {
    expect(outcomePlan("closed")).toEqual({ bookingStatus: "completed", salesKind: "won", closeAsDq: false, callAgain: false });
  });
  it("📄 оферта → completed + пътят „Пратих оферта“", () => {
    expect(outcomePlan("offered")).toEqual({ bookingStatus: "completed", salesKind: "offer", closeAsDq: false, callAgain: false });
  });
  it("🤝 в преговори → completed, без продажба, без DQ, без звънене; с втори разговор", () => {
    expect(outcomePlan("negotiating", true)).toEqual({ bookingStatus: "completed", salesKind: null, closeAsDq: false, callAgain: false, secondCall: true });
  });
  it("🤝 в преговори е проведена (дошъл), но не е DQ и не е оферта", () => {
    expect(PROVEDENA_IZHODI.has("negotiating")).toBe(true);
    expect(PROVEDENA_IZHODI.has("no_show")).toBe(false);
    expect(readMeetingOutcome("negotiating")).toBe("negotiating");
  });
  it("заглавието в историята: „🤝 В преговори · втори разговор дд.мм ЧЧ:ММ“ по София", () => {
    // 18.12 14:30 София (зима, +2) = 12:30 UTC
    expect(pregovoriTitle("2026-12-18T12:30:00Z")).toBe("🤝 В преговори · втори разговор 18.12 14:30");
  });
  it("🚫 DQ → completed + картонът се затваря", () => {
    expect(outcomePlan("dq")).toEqual({ bookingStatus: "completed", salesKind: null, closeAsDq: true, callAgain: false });
  });
  it("🙈 не се яви → no_show; звъни се само с отметката", () => {
    expect(outcomePlan("no_show")).toMatchObject({ bookingStatus: "no_show", callAgain: false });
    expect(outcomePlan("no_show", true)).toMatchObject({ bookingStatus: "no_show", callAgain: true });
  });
  it("❌ отменена от мен → cancelled, никога звънене", () => {
    expect(outcomePlan("cancelled", true)).toEqual({ bookingStatus: "cancelled", salesKind: null, closeAsDq: false, callAgain: false });
  });
});

describe("четенето на изхода — и на старите записи", () => {
  it("старото „completed“ = проведена без разбивка", () => {
    expect(readMeetingOutcome("completed")).toBe("held");
    expect(readMeetingOutcome("dq")).toBe("dq");
    expect(readMeetingOutcome("nonsense")).toBeNull();
  });
  it("последната активност печели; изходът в срещата е пред активността", () => {
    const m = outcomesByBooking([
      { activity_type: "meeting_outcome", occurred_at: "2026-12-01T10:00:00Z", metadata: { booking_id: "b1", outcome: "completed" } },
      { activity_type: "meeting_outcome", occurred_at: "2026-12-02T10:00:00Z", metadata: { booking_id: "b1", outcome: "offered" } },
      { activity_type: "note", occurred_at: "2026-12-02T11:00:00Z", metadata: { booking_id: "b1", outcome: "dq" } },
    ]);
    expect(m.get("b1")).toBe("offered");
    expect(bookingOutcome("closed", m.get("b1"))).toBe("closed");
    expect(bookingOutcome(undefined, m.get("b1"))).toBe("offered");
    expect(bookingOutcome(undefined, undefined)).toBeNull();
  });
});

describe("числата на клоузъра по изход", () => {
  const NOW = new Date("2026-12-02T16:00:00Z");
  const W: Window = { from: new Date("2026-11-25T00:00:00Z"), to: NOW };
  const TEO: PersonRef = { key: "teo", name: "Теодор", role: "sales", kind: "team", memberId: "m-teo" };
  const bk = (id: string, status: string, outcome: NapredakBooking["outcome"] = null): NapredakBooking => ({
    id,
    status,
    scheduled_at: "2026-12-01T10:00:00Z",
    created_at: "2026-11-28T10:00:00Z",
    notes: null,
    closer: "Теодор",
    outcome,
  });
  const rows = [
    bk("1", "completed", "closed"),
    bk("2", "completed", "offered"),
    bk("3", "completed", "offered"),
    bk("4", "completed", "dq"),
    bk("5", "completed", "held"),
    bk("6", "no_show", "no_show"),
    bk("7", "cancelled", "cancelled"),
    bk("8", "cancelled", null),
    bk("9", "completed", "negotiating"),
  ];
  it("проведени = затворени + оферта + DQ (+ старите); отменените от клоузъра не са неявяване", () => {
    const s = closerStats(rows, TEO, W, NOW);
    expect(s).toMatchObject({ held: 6, closed: 1, offered: 2, negotiating: 1, dq: 1, heldOther: 1, noShow: 1, cancelled: 2, cancelledByCloser: 1 });
    // явяване = 6 / (6 + 1); двете отменени не влизат
    expect(s.showRate).toBe(86);
  });
  it("„отменена от мен“ не сваля явяването", () => {
    const a = closerStats([bk("1", "completed", "offered"), bk("2", "no_show")], TEO, W, NOW).showRate;
    const b = closerStats([bk("1", "completed", "offered"), bk("2", "no_show"), bk("3", "cancelled", "cancelled")], TEO, W, NOW).showRate;
    expect(b).toBe(a);
  });
  it("активността meeting_outcome: затворена и оферта са проведени, отменена и неявил се — не", () => {
    const act = (outcome: string): NapredakActivity => ({ contact_id: "c", activity_type: "meeting_outcome", occurred_at: "2026-12-01T11:00:00Z", created_by: "Теодор", metadata: { outcome } });
    const s = callStats(["closed", "offered", "dq", "completed", "no_show", "cancelled"].map(act));
    expect(s.meetingsHeld).toBe(4);
    expect(s.meetingDq).toBe(1);
  });
  it("🤝 в преговори: проведена (meetingsHeld расте), DQ не расте", () => {
    const act = (outcome: string): NapredakActivity => ({ contact_id: "c", activity_type: "meeting_outcome", occurred_at: "2026-12-01T11:00:00Z", created_by: "Теодор", metadata: { outcome } });
    const s = callStats(["negotiating", "dq"].map(act));
    expect(s.meetingsHeld).toBe(2);
    expect(s.meetingDq).toBe(1);
  });
});
