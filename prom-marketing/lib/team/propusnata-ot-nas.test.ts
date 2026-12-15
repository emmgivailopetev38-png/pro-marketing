import { describe, expect, it } from "vitest";
import { isMeetingOutcome, outcomePlan } from "./izhodi-rules";
import { callStats, closerStats, type NapredakActivity, type NapredakBooking, type PersonRef, type Window } from "./napredak-rules";
import { izhodNaSreshta } from "./sreshti-filtar-rules";
import { nextInviteStep } from "./closer-calendar-rules";
import { bookingState, talkSignals } from "@/lib/email/razgovor-rules";
import { klasa } from "./dashboard-rules";

/**
 * „🙋 Пропусната от нас“ (15.12.2026): Петър Петров (чт 10.12, 10:00) и Ivan Kolev (пт 11.12, 19:00)
 * чакаха, никой от нас не влезе. Изходът трябва: да махне срещата от „без изход“, да не е неявяване
 * на човека, да не разваля процента на клоузъра, да не праща нищо на човека, картонът да е за обаждане.
 */
describe("🙋 пропусната от нас", () => {
  const NOW = new Date("2026-12-15T10:00:00Z");
  const W: Window = { from: new Date("2026-12-08T00:00:00Z"), to: NOW };
  const TEO: PersonRef = { key: "teo", name: "Теодор", role: "sales", kind: "team", memberId: "m-teo" };
  const bk = (id: string, status: string, outcome: NapredakBooking["outcome"] = null): NapredakBooking => ({
    id,
    status,
    scheduled_at: "2026-12-10T08:00:00Z",
    created_at: "2026-12-05T09:25:00Z",
    notes: "Записа се сам от /razgovor · води Теодор",
    closer: "Теодор",
    outcome,
  });

  it("е изход; статус „cancelled“ (не no_show), без Ели, картонът за обаждане сега", () => {
    expect(isMeetingOutcome("missed_by_us")).toBe(true);
    expect(outcomePlan("missed_by_us", true)).toEqual({ bookingStatus: "cancelled", salesKind: null, closeAsDq: false, callAgain: false, callUsNow: true });
  });

  it("излиза от „без изход“ и не е неявяване: изходът е „отменена“", () => {
    expect(izhodNaSreshta({ status: "cancelled", rawOutcome: "missed_by_us" })).toBe("otmenena");
    expect(izhodNaSreshta({ status: "cancelled", aktIzhod: "missed_by_us" })).toBe("otmenena");
    const s = { izhod: "otmenena" as const, scheduledAt: "2026-12-10T08:00:00Z" };
    expect(klasa(s as Parameters<typeof klasa>[0], NOW.getTime())).toBe("otmeneni");
  });

  it("не разваля процента на клоузъра и не е „отменена от мен“", () => {
    const base = [bk("1", "completed", "offered"), bk("2", "no_show", "no_show")];
    const a = closerStats(base, TEO, W, NOW);
    const b = closerStats([...base, bk("3", "cancelled", "missed_by_us")], TEO, W, NOW);
    expect(b.showRate).toBe(a.showRate);
    expect(b.noShow).toBe(a.noShow);
    expect(b.pastUnmarked).toBe(0);
    expect(b.cancelledByCloser).toBe(0);
  });

  it("активността не е проведена среща", () => {
    const act: NapredakActivity = { contact_id: "c", activity_type: "meeting_outcome", occurred_at: "2026-12-15T09:00:00Z", created_by: "Теодор", metadata: { outcome: "missed_by_us" } };
    expect(callStats([act]).meetingsHeld).toBe(0);
  });

  it("имейлите: не е „говорили сме“ → няма „Радвам се, че се чухме“", () => {
    const now = NOW.getTime();
    expect(bookingState({ status: "accepted", outcome: "missed_by_us", scheduled_at: "2026-12-10T08:00:00Z" }, now)).toBe("cancelled");
    const s = talkSignals({
      activities: [{ activity_type: "meeting_outcome", occurred_at: "2026-12-15T09:00:00Z", metadata: { outcome: "missed_by_us", booking_id: "b1" } }],
      bookings: [{ id: "b1", status: "cancelled", outcome: "missed_by_us", scheduled_at: "2026-12-10T08:00:00Z" }],
      now,
    });
    expect(s.heldMeeting).toBe(false);
    expect(s.talked).toBe(false);
  });

  it("имейлите: студената и топлата чакат обаждането — флагът стои, докато няма разговор или нова среща след нея", () => {
    const now = NOW.getTime();
    const missed = { id: "b1", status: "cancelled", outcome: "missed_by_us", scheduled_at: "2026-12-10T08:00:00Z" };
    const out = { activity_type: "meeting_outcome", occurred_at: "2026-12-15T09:00:00Z", metadata: { outcome: "missed_by_us", booking_id: "b1" } };
    // Записал се сам: преди срещата нищо не сме говорили → без флага щеше да е „не е говорил, няма среща“.
    const s = talkSignals({ activities: [out], bookings: [missed], now });
    expect(s.anyMeeting).toBe(false);
    expect(s.missedByUsOpen).toBe(true);
    // Само активността (без ред в bookings) — пак.
    expect(talkSignals({ activities: [{ ...out, metadata: { outcome: "missed_by_us" } }], now }).missedByUsOpen).toBe(true);
    // Обикновено отменена — не.
    expect(talkSignals({ activities: [], bookings: [{ ...missed, outcome: "cancelled" }], now }).missedByUsOpen).toBe(false);
    // Екипът му звънна и говори → писмата пак могат.
    const call = { activity_type: "call", occurred_at: "2026-12-15T09:30:00Z", metadata: { outcome: "talked" } };
    expect(talkSignals({ activities: [out, call], bookings: [missed], now }).missedByUsOpen).toBe(false);
    // Нов час напред → водят напомнянията.
    const nov = { id: "b2", status: "accepted", scheduled_at: "2026-12-17T08:00:00Z" };
    expect(talkSignals({ activities: [out], bookings: [missed, nov], now }).missedByUsOpen).toBe(false);
  });

  it("минала среща без изход: още е „проведена“ (броенето не се мени), но флагът „без изход“ стои до отбелязването", () => {
    const now = NOW.getTime();
    const b = { id: "b1", status: "accepted", scheduled_at: "2026-12-10T08:00:00Z" };
    const s = talkSignals({ activities: [], bookings: [b], now });
    expect(s.heldMeeting).toBe(true);
    expect(s.talked).toBe(true);
    expect(s.meetingUnmarkedOpen).toBe(true);
    // Сетърът е говорил с него при записа (преди срещата) — пак чакаме изхода.
    const zapis = { activity_type: "call", occurred_at: "2026-12-05T09:00:00Z", metadata: { outcome: "talked" } };
    expect(talkSignals({ activities: [zapis], bookings: [b], now }).meetingUnmarkedOpen).toBe(true);
    // Отбелязана (completed или изход „оферта“) → затворено.
    expect(talkSignals({ activities: [], bookings: [{ ...b, status: "completed" }], now }).meetingUnmarkedOpen).toBe(false);
    expect(talkSignals({ activities: [], bookings: [{ ...b, outcome: "offered" }], now }).meetingUnmarkedOpen).toBe(false);
    // Говорили сме след нея (обаждане) → затворено.
    const sled = { activity_type: "call", occurred_at: "2026-12-11T09:00:00Z", metadata: { outcome: "talked" } };
    expect(talkSignals({ activities: [sled], bookings: [b], now }).meetingUnmarkedOpen).toBe(false);
  });

  it("минала среща → поканата на човека НЕ се отменя с писмо (нищо не тръгва към него)", () => {
    const state = { uid: "klient-b1@promarketing.pw", seq: 0, to: "lead@example.com", start: "2026-12-10T08:00:00.000Z", sent_at: "2026-12-05T09:25:00Z", cancelled_at: null, why: null };
    expect(nextInviteStep({ state, status: "cancelled", scheduledIso: "2026-12-10T08:00:00Z", now: NOW })).toEqual({ kind: "none" });
  });
});
