import { describe, expect, it } from "vitest";
import {
  cleanRecordingUrl,
  dueForReminder,
  meetingEnd,
  movedFromNote,
  needsRecording,
  noShowFromNote,
  openForNoteLink,
  planNoteSync,
  recordingLinksFrom,
  reminderText,
  taskMark,
} from "./zapisi-rules";

const NOW = new Date("2026-11-10T13:00:00Z"); // 15:00 софийско

describe("записите от срещите", () => {
  it("линкът: само http(s), режат се препинателните накрая", () => {
    expect(cleanRecordingUrl("https://fathom.video/share/abc123.")).toBe("https://fathom.video/share/abc123");
    expect(cleanRecordingUrl(" https://drive.google.com/file/d/xyz/view?usp=sharing ")).toBe("https://drive.google.com/file/d/xyz/view?usp=sharing");
    expect(cleanRecordingUrl("fathom.video/share/abc")).toBeNull();
    expect(cleanRecordingUrl("https://localhost/x")).toBeNull();
    expect(cleanRecordingUrl("не е линк")).toBeNull();
  });
  it("краят на срещата: 45 мин по подразбиране", () => {
    expect(meetingEnd({ scheduled_at: "2026-11-10T10:00:00Z" }).toISOString()).toBe("2026-11-10T10:45:00.000Z");
    expect(meetingEnd({ scheduled_at: "2026-11-10T10:00:00Z", duration_minutes: 30 }).toISOString()).toBe("2026-11-10T10:30:00.000Z");
  });
  it("кои срещи чакат запис", () => {
    const base = { id: "b1", scheduled_at: "2026-11-10T12:00:00Z", status: "accepted" };
    expect(needsRecording(base, NOW)).toBe(true); // свършила 12:45, +10 мин ≤ 13:00
    expect(needsRecording({ ...base, scheduled_at: "2026-11-10T12:10:00Z" }, NOW)).toBe(false); // свършва 12:55 → още не
    expect(needsRecording({ ...base, recording_url: "https://fathom.video/x" }, NOW)).toBe(false);
    expect(needsRecording({ ...base, status: "no_show" }, NOW)).toBe(false);
    expect(needsRecording({ ...base, status: "cancelled" }, NOW)).toBe(false);
    expect(needsRecording({ ...base, status: "completed" }, NOW)).toBe(true);
    expect(needsRecording({ ...base, scheduled_at: "2026-11-01T12:00:00Z" }, NOW)).toBe(false); // по-стара от 7 дни
  });
  it("напомнянето: веднага, после на 3 часа, само 9–21 ч.", () => {
    const b = { id: "b1", scheduled_at: "2026-11-10T11:00:00Z", status: "accepted" };
    expect(dueForReminder(b, NOW)).toBe(true);
    expect(dueForReminder({ ...b, recording_reminded_at: "2026-11-10T11:30:00Z" }, NOW)).toBe(false); // преди 1,5 ч
    expect(dueForReminder({ ...b, recording_reminded_at: "2026-11-10T09:59:00Z" }, NOW)).toBe(true); // преди 3 ч+
    expect(dueForReminder(b, new Date("2026-11-10T20:30:00Z"))).toBe(false); // 22:30 софийско
  });
  it("текстът и маркерът на задачата", () => {
    expect(taskMark("abc")).toBe("[zapis:abc]");
    const t = reminderText([{ name: "Даниел Вучев", when: "вт 10.11 14:00", reminders: 0 }], "https://promarketing.pw");
    expect(t).toContain("Даниел Вучев");
    expect(t).toContain("https://promarketing.pw/ekip/prodazhbi");
    expect(reminderText([], "x")).toBe("");
  });
});

describe("линкът от бележката (recordingLinksFrom)", () => {
  it("вади записите, не стаите и сайтовете", () => {
    expect(recordingLinksFrom("https://meet.google.com/vis-xgdj-bku")).toEqual([]);
    expect(recordingLinksFrom("Линк: https://meet.google.com/vis-xgdj-bku Има желание и парите… https://fathom.video/share/abc")).toEqual([
      "https://fathom.video/share/abc",
    ]);
    expect(recordingLinksFrom("запис: https://fathom.video/share/Ab_12-x. Говорихме")).toEqual(["https://fathom.video/share/Ab_12-x"]);
    expect(recordingLinksFrom("(https://fathom.video/calls/123456)")).toEqual(["https://fathom.video/calls/123456"]);
    expect(recordingLinksFrom("fathom.video/share/bez-https")).toEqual(["https://fathom.video/share/bez-https"]);
  });
  it("приема услугите за записи", () => {
    for (const u of [
      "https://drive.google.com/file/d/xyz/view?usp=sharing",
      "https://drive.google.com/drive/folders/abc",
      "https://www.loom.com/share/abc",
      "https://tldv.io/app/meetings/1",
      "https://app.fireflies.ai/view/x",
      "https://us02web.zoom.us/rec/share/abc",
      "https://app.read.ai/analytics/meetings/1",
      "https://otter.ai/u/abc",
    ]) {
      expect(recordingLinksFrom(`виж ${u}`), u).toHaveLength(1);
    }
  });
  it("не приема стая, документ, YouTube, нашия сайт, Cal.com, мрежи и сайтове на клиенти", () => {
    for (const u of [
      "https://meet.google.com/abc-defg-hij",
      "https://docs.google.com/document/d/1/edit",
      "https://youtu.be/dQw4w9WgXcQ",
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://promarketing.pw/oferta/ivan",
      "https://cal.com/ivailo/45min",
      "https://www.linkedin.com/in/ivan",
      "https://www.facebook.com/ivan",
      "https://www.firma-na-klienta.bg",
      "https://fathom.video/",
      "https://drive.google.com/",
      "https://zoom.us/j/123",
    ]) {
      expect(recordingLinksFrom(u), u).toEqual([]);
    }
  });
});

describe("„не се яви“ и „отложихме“ от бележката (примерите от проверката)", () => {
  const TRUE_NOSHOW = [
    "не се яви и не вдига",
    "не се яви и не вдига телефона",
    "Линк: https://meet.google.com/vis-xgdj-bku Не се яви, каза, че ще отложим, разбрахме се за вторник от 10 сутринта",
  ];
  const TRUE_MOVED = ["Линк: https://meet.google.com/vis-xgdj-bku не беше сега удобно, пренасочихме към сряда в 13 1аса"];
  const NOT = [
    "жена му не се яви, но говорихме с него",
    "каза, че преди не дойде защото беше болен",
    "не влезе в детайли",
    "още не е дошъл преводът",
    "Не се явиха проблеми",
    "отложихме решението за петък",
    "ще преместим офертата",
    "не беше удобно да плати сега",
    "пренасочих го към сайта",
  ];
  it("истинските хващат", () => {
    for (const t of TRUE_NOSHOW) expect(noShowFromNote(t), t).toBe(true);
    for (const t of TRUE_MOVED) {
      expect(noShowFromNote(t), t).toBe(false);
      expect(movedFromNote(t), t).toBe(true);
    }
  });
  it("9-те, които НЕ трябва да хващат — нито едното, нито другото", () => {
    for (const t of NOT) {
      expect(noShowFromNote(t), t).toBe(false);
      expect(movedFromNote(t), t).toBe(false);
    }
  });
  it("още: „но се чухме“ отменя; обикновен текст не е нищо", () => {
    expect(noShowFromNote("не се яви навреме, но се чухме по телефона")).toBe(false);
    expect(noShowFromNote("no show")).toBe(true);
    expect(movedFromNote("преместихме срещата за петък")).toBe(true);
    expect(movedFromNote("срещата я отложихме")).toBe(true);
    for (const t of ["проведе се, дадох оферта", "", null]) {
      expect(noShowFromNote(t), String(t)).toBe(false);
      expect(movedFromNote(t), String(t)).toBe(false);
    }
  });
});

describe("planNoteSync (кое от бележките влиза в коя среща)", () => {
  const now = new Date("2026-12-15T13:00:00.000Z");
  const team = { team: true, team_member_id: "g1" };
  const b1 = { id: "b1", scheduled_at: "2026-12-14T10:00:00.000Z", status: "accepted" };
  const b0 = { id: "b0", scheduled_at: "2026-12-11T10:00:00.000Z", status: "accepted" };
  const note = (id: string, body: string, at: string, extra: Record<string, unknown> = {}, by = "Джордж") => ({
    id,
    activity_type: "note",
    body,
    created_at: at,
    created_by: by,
    metadata: { ...team, ...extra },
  });
  it("линкът отива на последната среща, започнала преди бележката", () => {
    const s = planNoteSync({ bookings: [b0, b1], acts: [note("a", "https://fathom.video/share/x", "2026-12-14T11:00:00.000Z")], now });
    expect(s).toEqual([{ kind: "recording", bookingId: "b1", url: "https://fathom.video/share/x", by: "Джордж", actId: "a" }]);
  });
  it("бележка с booking_id на започнала среща важи само за нея; не е кандидат → пропуска се", () => {
    const late = note("a", "https://fathom.video/share/x", "2026-12-14T11:00:00.000Z", { booking_id: "b0" });
    expect(planNoteSync({ bookings: [b0, b1], acts: [late], now }).map((x) => x.bookingId)).toEqual(["b0"]);
    const recorded = { ...b0, recording_url: "https://fathom.video/share/old" };
    expect(planNoteSync({ bookings: [recorded, b1], acts: [late], now })).toEqual([]);
    const foreign = note("c", "https://fathom.video/share/y", "2026-12-14T11:00:00.000Z", { booking_id: "chuzhda" });
    expect(planNoteSync({ bookings: [b1], acts: [foreign], now })).toEqual([]);
  });
  it("линк в коя да е бележка за срещата печели пред „не се яви“", () => {
    const acts = [note("a", "не се яви и не вдига", "2026-12-14T11:00:00.000Z"), note("c", "ето го https://fathom.video/share/z", "2026-12-14T12:00:00.000Z")];
    expect(planNoteSync({ bookings: [b1], acts, now })).toEqual([{ kind: "recording", bookingId: "b1", url: "https://fathom.video/share/z", by: "Джордж", actId: "c" }]);
  });
  it("„не се яви“ / „отложихме“ → само skip; не иска по-нова среща", () => {
    expect(planNoteSync({ bookings: [b1], acts: [note("a", "не се яви и не вдига", "2026-12-14T11:00:00.000Z")], now })).toEqual([
      { kind: "skip", bookingId: "b1", reason: "no_show", note: "не се яви и не вдига", by: "Джордж", actId: "a" },
    ]);
    expect(planNoteSync({ bookings: [b1], acts: [note("a", "пренасочихме за сряда", "2026-12-14T11:00:00.000Z")], now })[0]).toMatchObject({ kind: "skip", reason: "moved" });
  });
  it("срещата с recording_skip вече не се иска", () => {
    expect(needsRecording({ ...b1, raw_payload: { recording_skip: { reason: "no_show" } } }, now)).toBe(false);
    expect(needsRecording({ ...b1, recording_skip: { reason: "moved" } }, now)).toBe(false);
  });
  it("бележка преди срещата, на бот или без човек от екипа — не се брои", () => {
    const acts = [
      note("1", "https://fathom.video/share/a", "2026-12-14T09:00:00.000Z"),
      note("2", "https://fathom.video/share/b", "2026-12-14T11:00:00.000Z", {}, "claude"),
      note("3", "не се яви", "2026-12-14T11:00:00.000Z", {}, "hermes"),
      note("4", "не се яви", "2026-12-14T11:00:00.000Z", {}, "проверката на срещите"),
      note("5", "не се яви", "2026-12-14T11:00:00.000Z", {}, "система · записи"),
      { id: "6", activity_type: "note", body: "https://fathom.video/share/c", created_at: "2026-12-14T11:00:00.000Z", created_by: "Някой", metadata: {} },
      { ...note("7", "https://fathom.video/share/d", "2026-12-14T11:00:00.000Z"), activity_type: "meeting_recording" },
    ];
    expect(planNoteSync({ bookings: [b1], acts, now })).toEqual([]);
  });
});

describe("текстът на напомнянето", () => {
  it("казва истината за бележката, без дълги тирета", () => {
    const t = reminderText([{ name: "Иван", when: "пн 14.12 12:00", reminders: 0 }, { name: "Мария", when: "пн 14.12 13:00", reminders: 2 }], "https://promarketing.pw");
    expect(t).toContain("в бележката към срещата");
    expect(t).toContain("спирам да питам за записа");
    expect(t).toContain("„🙈 Не се яви“");
    expect(t).not.toContain("—");
  });
});

describe("довършванията след проверката", () => {
  const now = new Date("2026-12-15T13:00:00.000Z");
  const team = { team: true, team_member_id: "g1" };
  const note = (id: string, body: string, at: string) => ({ id, activity_type: "note", body, created_at: at, created_by: "Джордж", metadata: team });
  const skip = { reason: "no_show", source: "belezhka" };
  const b1 = { id: "b1", scheduled_at: "2026-12-14T10:00:00.000Z", status: "accepted" };

  it("„говорихме / проведохме / мина добре / чухме се“ гаси и двете; петте примера не хващат", () => {
    for (const t of [
      "отложи старта за януари, втора среща в петък",
      "отложим с 2 седмици плащането",
      "Проведохме срещата, отложихме за петък да реши",
      "Мина добре, и не се яви никакъв проблем",
      "иска оферта за друг ден",
      "не се яви навреме, но чухме се по телефона",
      "говорихме, отложихме за вторник следващата стъпка",
    ]) {
      expect(noShowFromNote(t), t).toBe(false);
      expect(movedFromNote(t), t).toBe(false);
    }
  });
  it("четирите истински пак хващат", () => {
    expect(noShowFromNote("не се яви и не вдига")).toBe(true);
    expect(noShowFromNote("не се яви и не вдига телефона")).toBe(true);
    expect(noShowFromNote("Линк: https://meet.google.com/vis-xgdj-bku Не се яви, каза, че ще отложим, разбрахме се за вторник от 10 сутринта")).toBe(true);
    expect(movedFromNote("Линк: https://meet.google.com/vis-xgdj-bku не беше сега удобно, пренасочихме към сряда в 13 1аса")).toBe(true);
    expect(noShowFromNote("срещата не се проведе")).toBe(true);
  });
  it("спряното от бележка не е лепкаво за линка, но не се спира втори път", () => {
    const skipped = { ...b1, raw_payload: { recording_skip: skip } };
    expect(needsRecording(skipped, now)).toBe(false);
    expect(openForNoteLink(skipped, now)).toBe(true);
    expect(openForNoteLink({ ...b1, recording_skip: { reason: "no_show", source: "drugo" } }, now)).toBe(false);
    const late = note("c", "ето записа https://fathom.video/share/kasen", "2026-12-15T09:00:00.000Z");
    expect(planNoteSync({ bookings: [skipped], acts: [note("a", "не се яви и не вдига", "2026-12-14T11:00:00.000Z"), late], now })).toEqual([
      { kind: "recording", bookingId: "b1", url: "https://fathom.video/share/kasen", by: "Джордж", actId: "c" },
    ]);
    expect(planNoteSync({ bookings: [skipped], acts: [note("a", "не се яви и не вдига", "2026-12-14T11:00:00.000Z")], now })).toEqual([]);
  });
  it("спиране само за живи срещи (completed — не)", () => {
    const acts = [note("a", "не се яви и не вдига", "2026-12-14T11:00:00.000Z")];
    expect(planNoteSync({ bookings: [{ ...b1, status: "completed" }], acts, now })).toEqual([]);
    expect(planNoteSync({ bookings: [{ ...b1, status: "completed" }], acts: [note("c", "https://fathom.video/share/x", "2026-12-14T11:00:00.000Z")], now })).toHaveLength(1);
  });
});
