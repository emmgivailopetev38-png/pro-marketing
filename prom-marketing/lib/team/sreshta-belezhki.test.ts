import { describe, expect, it } from "vitest";
import { MEETING_NOTE_MAX, MEETING_NOTES_KEEP, cleanMeetingNote, readMeetingNotes, withMeetingNote } from "./sreshta-belezhki";

describe("readMeetingNotes", () => {
  it("празно или счупено → няма бележки", () => {
    expect(readMeetingNotes(null)).toEqual([]);
    expect(readMeetingNotes({})).toEqual([]);
    expect(readMeetingNotes({ team_notes: "x" })).toEqual([]);
    expect(readMeetingNotes([])).toEqual([]);
  });

  it("прескача бележки без текст или без валиден час, подрежда най-старата първа", () => {
    const raw = {
      team_notes: [
        { at: "2026-12-07T15:00:00Z", by: "Сезер", text: "втора" },
        { at: "2026-12-07T14:00:00Z", by: "Тео", text: "първа" },
        { at: "не е дата", by: "Х", text: "счупена" },
        { at: "2026-12-07T16:00:00Z", by: "Х", text: "   " },
        { at: "2026-12-07T17:00:00Z", text: "без автор" },
      ],
    };
    expect(readMeetingNotes(raw)).toEqual([
      { at: "2026-12-07T14:00:00Z", by: "Тео", text: "първа" },
      { at: "2026-12-07T15:00:00Z", by: "Сезер", text: "втора" },
      { at: "2026-12-07T17:00:00Z", by: "екипът", text: "без автор" },
    ]);
  });
});

describe("cleanMeetingNote", () => {
  it("маха празното отстрани и излишните празни редове", () => {
    expect(cleanMeetingNote("  \r\nИска оферта\r\n\r\n\r\n\r\nза 3 магазина  \n")).toBe("Иска оферта\n\nза 3 магазина");
    expect(cleanMeetingNote(null)).toBe("");
  });

  it("реже до MEETING_NOTE_MAX знака", () => {
    expect(cleanMeetingNote("а".repeat(MEETING_NOTE_MAX + 50))).toHaveLength(MEETING_NOTE_MAX);
  });
});

describe("withMeetingNote", () => {
  const note = { at: "2026-12-07T15:11:00Z", by: "Сезер", text: "Говорихме за CRM — има 2 магазина" };

  it("добавя бележката и не пипа нищо друго в raw_payload", () => {
    const raw = { notes: "Записа: Сезер", msgs: { confirm: { at: "x" } }, source: "ekip" };
    const out = withMeetingNote(raw, note);
    expect(out.notes).toBe("Записа: Сезер");
    expect(out.msgs).toEqual({ confirm: { at: "x" } });
    expect(out.source).toBe("ekip");
    expect(readMeetingNotes(out)).toEqual([note]);
  });

  it("пази предишните и добавя новата накрая", () => {
    const first = { at: "2026-12-06T10:00:00Z", by: "Тео", text: "първа" };
    const out = withMeetingNote({ team_notes: [first] }, note);
    expect(readMeetingNotes(out)).toEqual([first, note]);
  });

  it("работи и без raw_payload", () => {
    expect(readMeetingNotes(withMeetingNote(null, note))).toEqual([note]);
  });

  it("пази само последните MEETING_NOTES_KEEP", () => {
    const many = Array.from({ length: MEETING_NOTES_KEEP }, (_, i) => ({
      at: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString(),
      by: "Х",
      text: `№${i}`,
    }));
    const out = readMeetingNotes(withMeetingNote({ team_notes: many }, note));
    expect(out).toHaveLength(MEETING_NOTES_KEEP);
    expect(out[0].text).toBe("№1");
    expect(out.at(-1)).toEqual(note);
  });
});
