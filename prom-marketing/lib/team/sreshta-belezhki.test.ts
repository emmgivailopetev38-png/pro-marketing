import { describe, expect, it } from "vitest";
import {
  MEETING_NOTE_MAX,
  MEETING_NOTES_KEEP,
  changeMeetingNote,
  cleanMeetingNote,
  mozheDaPromeniBelezhka,
  readMeetingNotes,
  withMeetingNote,
} from "./sreshta-belezhki";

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

describe("mozheDaPromeniBelezhka — кой вижда ✏️ / 🗑", () => {
  const sezer = { kind: "member", id: "m-sezer", name: "Сезер Дурмуш", role: "setter" } as const;
  const teo = { kind: "member", id: "m-teo", name: "Теодор", role: "sales" } as const;
  const rey = { kind: "member", id: "m-rey", name: "Рей", role: "manager" } as const;

  it("Ивайло и мениджърът — всяка бележка", () => {
    expect(mozheDaPromeniBelezhka({ by: "Сезер Дурмуш", by_id: "m-sezer" }, { kind: "owner" })).toBe(true);
    expect(mozheDaPromeniBelezhka({ by: "Сезер Дурмуш", by_id: "m-sezer" }, rey)).toBe(true);
  });

  it("авторът — своята (по id), другият — не", () => {
    expect(mozheDaPromeniBelezhka({ by: "Сезер Дурмуш", by_id: "m-sezer" }, sezer)).toBe(true);
    expect(mozheDaPromeniBelezhka({ by: "Сезер Дурмуш", by_id: "m-sezer" }, teo)).toBe(false);
  });

  it("старите бележки без by_id — по името", () => {
    expect(mozheDaPromeniBelezhka({ by: "Сезер Дурмуш" }, sezer)).toBe(true);
    expect(mozheDaPromeniBelezhka({ by: "Сезер Дурмуш" }, teo)).toBe(false);
  });

  it("без зрител — нищо", () => {
    expect(mozheDaPromeniBelezhka({ by: "Сезер Дурмуш" }, null)).toBe(false);
  });
});

describe("changeMeetingNote — ✏️ / 🗑", () => {
  const a = { at: "2026-12-07T15:44:25.758Z", by: "Сезер Дурмуш", text: "на грешно място" };
  const b = { at: "2026-12-07T15:47:53.865Z", by: "Сезер Дурмуш", text: "правилната" };
  const raw = { notes: "Записа: Сезер", team_notes: [a, b] };

  it("триене — маха само нея, другото в raw_payload остава", () => {
    const r = changeMeetingNote(raw, { op: "delete", at: a.at })!;
    expect(r.before).toEqual(a);
    expect(readMeetingNotes(r.raw)).toEqual([b]);
    expect(r.raw.notes).toBe("Записа: Сезер");
  });

  it("редакция — новият текст + кой и кога", () => {
    const r = changeMeetingNote(raw, { op: "edit", at: a.at, text: "поправено", by: "Сезер Дурмуш", now: "2026-12-07T16:00:00.000Z" })!;
    expect(r.before.text).toBe("на грешно място");
    expect(readMeetingNotes(r.raw)).toEqual([
      { ...a, text: "поправено", edited_at: "2026-12-07T16:00:00.000Z", edited_by: "Сезер Дурмуш" },
      b,
    ]);
  });

  it("няма такава бележка → null", () => {
    expect(changeMeetingNote(raw, { op: "delete", at: "2026-01-01T00:00:00.000Z" })).toBeNull();
    expect(changeMeetingNote(null, { op: "delete", at: a.at })).toBeNull();
  });
});
