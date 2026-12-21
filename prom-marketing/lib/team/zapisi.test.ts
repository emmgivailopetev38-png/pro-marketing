import { describe, it, expect, beforeEach, vi } from "vitest";
import { createFakeSupabase, resetFakeIds, type FakeSupabase } from "@/lib/crm/fake-supabase";

const h = vi.hoisted(() => ({
  fake: null as unknown as FakeSupabase,
  setTaskStatus: vi.fn(async () => ({ error: null, task: null })),
  createTask: vi.fn(async () => ({ id: "t-new" })),
  handleNoShowBooking: vi.fn(async () => ({ ok: true })),
}));
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => h.fake }));
vi.mock("@/lib/team/tasks", () => ({ setTaskStatus: h.setTaskStatus, createTask: h.createTask }));
vi.mock("@/lib/team/noshow", () => ({ handleNoShowBooking: h.handleNoShowBooking }));

import { memberMeetings, remindRecordings, saveRecording, syncContactNotes, syncFromNotes } from "./zapisi";
import { needsRecording } from "./zapisi-rules";

const NOW = new Date("2026-12-15T13:00:00.000Z"); // 15:00 софийско
const G = { team: true, team_member_id: "g1", team_member_slug: "georgi" };
type Row = Record<string, unknown>;

function seed(acts: Row[], extraBookings: Row[] = []) {
  h.fake = createFakeSupabase({
    contacts: [{ id: "c1", owner_id: "g1", email: "ivan@firma.bg", phone: "0888123456" }],
    bookings: [
      { id: "b1", attendee_name: "Иван", attendee_email: "ivan@firma.bg", attendee_phone: "+359888123456", scheduled_at: "2026-12-14T10:00:00.000Z", status: "accepted", recording_url: null, raw_payload: { team_notes: [] } },
      ...extraBookings,
    ],
    contact_activities: acts,
    project_tasks: [{ id: "t1", description: "Добави линка [zapis:b1]", status: "todo" }],
  });
}
const b = (id: string) => h.fake.store.bookings.find((x) => x.id === id) as Row;
const FUTURE = { id: "b2", attendee_name: "Иван", attendee_email: "ivan@firma.bg", attendee_phone: "+359888123456", scheduled_at: "2026-12-17T11:00:00.000Z", status: "accepted", recording_url: null, raw_payload: {} };

beforeEach(() => {
  resetFakeIds();
  h.setTaskStatus.mockClear();
  h.createTask.mockClear();
  h.handleNoShowBooking.mockClear();
});

describe("синхронът от бележките", () => {
  it("линк в бележката на изхода „Говорихме“ → записът влиза като от бутона", async () => {
    seed([{ id: "a1", contact_id: "c1", activity_type: "call", title: "Говорихме · пак на …", body: "Говорихме. Запис: https://fathom.video/share/abc.", created_at: "2026-12-14T11:00:00.000Z", occurred_at: "2026-12-14T11:00:00.000Z", created_by: "Джордж Мандаджиев", metadata: G }]);
    const r = await syncFromNotes("g1", NOW);
    expect(r.changes).toBe(1);
    expect(b("b1").recording_url).toBe("https://fathom.video/share/abc");
    expect(b("b1").recording_added_by).toBe("Джордж Мандаджиев · от бележката");
    expect(h.fake.store.contact_activities.filter((a) => a.activity_type === "meeting_recording")).toHaveLength(1);
    expect(h.setTaskStatus).toHaveBeenCalledWith(expect.objectContaining({ id: "t1", status: "done" }));
  });

  it("линк в бележката на СЛЕДВАЩАТА среща (бъдещ occurred_at, booking_id на новата) → записът е на СТАРАТА", async () => {
    seed(
      [
        {
          id: "a1",
          contact_id: "c1",
          activity_type: "meeting",
          title: "Среща · чт 17.12, 13:00 · записа Джордж Мандаджиев",
          body: "Линк: https://meet.google.com/vis-xgdj-bku Има желание и парите… https://fathom.video/share/xyz",
          created_at: "2026-12-14T12:00:00.000Z",
          occurred_at: "2026-12-17T11:00:00.000Z",
          created_by: "Джордж Мандаджиев",
          metadata: { ...G, booking_id: "b2" },
        },
      ],
      [FUTURE]
    );
    await syncFromNotes("g1", NOW);
    expect(b("b1").recording_url).toBe("https://fathom.video/share/xyz");
    expect(b("b2").recording_url).toBeNull();
  });

  it("„не се яви и не вдига“ → САМО recording_skip; статус, изход и картон непипнати", async () => {
    seed([{ id: "a1", contact_id: "c1", activity_type: "note", title: "Бележка", body: "не се яви и не вдига", created_at: "2026-12-14T11:30:00.000Z", occurred_at: "2026-12-14T11:30:00.000Z", created_by: "Джордж Мандаджиев", metadata: G }]);
    const before = h.fake.store.contact_activities.length;
    const r = await syncContactNotes("c1", NOW);
    expect(r.changes).toBe(1);
    expect(b("b1").status).toBe("accepted");
    const raw = b("b1").raw_payload as Row;
    expect(raw.outcome).toBeUndefined();
    expect(raw.moved_to).toBeUndefined();
    expect(raw.team_notes).toEqual([]); // старото в raw_payload остава
    expect(raw.recording_skip).toMatchObject({ reason: "no_show", note: "не се яви и не вдига", by: "Джордж Мандаджиев · от бележката", source: "belezhka", activity_id: "a1" });
    expect(h.fake.store.contact_activities.length).toBe(before);
    expect(h.fake.store.contact_activities.some((a) => a.activity_type === "meeting_outcome")).toBe(false);
    expect(h.handleNoShowBooking).not.toHaveBeenCalled();
    expect(h.setTaskStatus).toHaveBeenCalledWith(expect.objectContaining({ id: "t1", status: "done" }));
    expect(String(h.fake.store.project_tasks[0].description)).toContain("Не се е явил");
    expect((await memberMeetings("g1", NOW)).filter((m) => needsRecording(m, NOW))).toEqual([]);
  });

  it("„пренасочихме към сряда“ → излиза от списъка без moved_to и без смяна на статуса", async () => {
    seed([{ id: "a1", contact_id: "c1", activity_type: "note", title: "Бележка", body: "Линк: https://meet.google.com/vis-xgdj-bku не беше сега удобно, пренасочихме към сряда в 13 1аса", created_at: "2026-12-14T11:00:00.000Z", occurred_at: "2026-12-14T11:00:00.000Z", created_by: "Джордж Мандаджиев", metadata: G }]);
    await syncFromNotes("g1", NOW);
    expect(b("b1").status).toBe("accepted");
    expect((b("b1").raw_payload as Row).moved_to).toBeUndefined();
    expect((b("b1").raw_payload as Row).recording_skip).toMatchObject({ reason: "moved" });
    expect((await memberMeetings("g1", NOW)).filter((m) => needsRecording(m, NOW))).toEqual([]);
  });

  it("после дошъл линк от бутона се записва нормално въпреки recording_skip", async () => {
    seed([{ id: "a1", contact_id: "c1", activity_type: "note", title: "Бележка", body: "не се яви и не вдига", created_at: "2026-12-14T11:30:00.000Z", occurred_at: "2026-12-14T11:30:00.000Z", created_by: "Джордж Мандаджиев", metadata: G }]);
    await syncContactNotes("c1", NOW);
    const r = await saveRecording({ bookingId: "b1", url: "https://fathom.video/share/kasno", by: "Джордж" });
    expect(r.ok).toBe(true);
    expect(b("b1").recording_url).toBe("https://fathom.video/share/kasno");
  });

  it("бутонът пак сменя вече записан линк", async () => {
    seed([]);
    expect((await saveRecording({ bookingId: "b1", url: "https://fathom.video/share/a", by: "Джордж" })).ok).toBe(true);
    expect((await saveRecording({ bookingId: "b1", url: "https://fathom.video/share/b", by: "Джордж" })).ok).toBe(true);
    expect(b("b1").recording_url).toBe("https://fathom.video/share/b");
  });

  it("две едновременни извиквания → един ред meeting_recording", async () => {
    seed([{ id: "a1", contact_id: "c1", activity_type: "call", title: "Говорихме", body: "https://fathom.video/share/abc", created_at: "2026-12-14T11:00:00.000Z", occurred_at: "2026-12-14T11:00:00.000Z", created_by: "Джордж Мандаджиев", metadata: G }]);
    await Promise.all([
      syncContactNotes("c1", NOW),
      saveRecording({ bookingId: "b1", url: "https://fathom.video/share/abc", by: "x", onlyIfEmpty: true }),
      saveRecording({ bookingId: "b1", url: "https://fathom.video/share/abc", by: "y", onlyIfEmpty: true }),
    ]);
    expect(h.fake.store.contact_activities.filter((a) => a.activity_type === "meeting_recording")).toHaveLength(1);
  });

  it("бележка на claude с линк → не се брои", async () => {
    seed([{ id: "a1", contact_id: "c1", activity_type: "note", title: "Бележка", body: "https://fathom.video/share/abc", created_at: "2026-12-14T11:00:00.000Z", occurred_at: "2026-12-14T11:00:00.000Z", created_by: "claude", metadata: G }]);
    expect((await syncFromNotes("g1", NOW)).changes).toBe(0);
    expect(b("b1").recording_url).toBeNull();
  });

  it("второ пускане → 0 промени (и за линк, и за „не се яви“)", async () => {
    seed([{ id: "a1", contact_id: "c1", activity_type: "call", title: "Говорихме", body: "https://fathom.video/share/abc", created_at: "2026-12-14T11:00:00.000Z", occurred_at: "2026-12-14T11:00:00.000Z", created_by: "Джордж Мандаджиев", metadata: G }]);
    expect((await syncFromNotes("g1", NOW)).changes).toBe(1);
    const acts = h.fake.store.contact_activities.length;
    expect((await syncFromNotes("g1", NOW)).changes).toBe(0);
    expect(h.fake.store.contact_activities.length).toBe(acts);

    seed([{ id: "a1", contact_id: "c1", activity_type: "note", title: "Бележка", body: "не се яви и не вдига", created_at: "2026-12-14T11:30:00.000Z", occurred_at: "2026-12-14T11:30:00.000Z", created_by: "Джордж Мандаджиев", metadata: G }]);
    expect((await syncFromNotes("g1", NOW)).changes).toBe(1);
    const skip = JSON.stringify((b("b1").raw_payload as Row).recording_skip);
    expect((await syncFromNotes("g1", NOW)).changes).toBe(0);
    expect(JSON.stringify((b("b1").raw_payload as Row).recording_skip)).toBe(skip);
  });

  it("имейл с _ не хваща чужд картон (ilike без маски)", async () => {
    seed([], [{ ...FUTURE, id: "bx", attendee_email: "ivanXfirma.bg", attendee_phone: null, scheduled_at: "2026-12-14T09:00:00.000Z" }]);
    h.fake.store.contacts[0].email = "ivan_firma.bg";
    h.fake.store.contacts[0].phone = null;
    h.fake.store.bookings[0].attendee_email = "ivan_firma.bg";
    h.fake.store.contact_activities.push({ id: "a1", contact_id: "c1", activity_type: "note", body: "https://fathom.video/share/q", created_at: "2026-12-14T11:00:00.000Z", created_by: "Джордж", metadata: G });
    await syncContactNotes("c1", NOW);
    expect(b("b1").recording_url).toBe("https://fathom.video/share/q");
    expect(b("bx").recording_url).toBeNull();
  });

  it("напомнянето вече не пита за срещата с линк в бележката", async () => {
    seed([{ id: "a1", contact_id: "c1", activity_type: "call", title: "Говорихме", body: "запис https://fathom.video/share/abc", created_at: "2026-12-14T11:00:00.000Z", occurred_at: "2026-12-14T11:00:00.000Z", created_by: "Джордж Мандаджиев", metadata: G }]);
    const r = await remindRecordings("g1", NOW);
    expect(r.missing).toEqual([]);
    expect(r.text).toBe("");
    expect(h.createTask).not.toHaveBeenCalled();
  });

  it("без бележка напомнянето си пита както преди", async () => {
    seed([]);
    const r = await remindRecordings("g1", NOW);
    expect(r.missing.map((m) => m.id)).toEqual(["b1"]);
    expect(r.text).toContain("Иван");
  });
});

describe("линк след „не се яви“ от бележка", () => {
  it("по-късно дошъл Fathom линк в бележка се записва; второ пускане — нищо", async () => {
    seed([{ id: "a1", contact_id: "c1", activity_type: "note", title: "Бележка", body: "не се яви и не вдига", created_at: "2026-12-14T11:30:00.000Z", occurred_at: "2026-12-14T11:30:00.000Z", created_by: "Джордж Мандаджиев", metadata: G }]);
    expect((await syncFromNotes("g1", NOW)).changes).toBe(1);
    expect((await syncFromNotes("g1", NOW)).changes).toBe(0);
    h.fake.store.contact_activities.push({ id: "a2", contact_id: "c1", activity_type: "note", title: "Бележка", body: "все пак влезе късно https://fathom.video/share/kasen", created_at: "2026-12-15T09:00:00.000Z", occurred_at: "2026-12-15T09:00:00.000Z", created_by: "Джордж Мандаджиев", metadata: G });
    expect((await syncFromNotes("g1", NOW)).changes).toBe(1);
    expect(b("b1").recording_url).toBe("https://fathom.video/share/kasen");
    expect((await syncFromNotes("g1", NOW)).changes).toBe(0);
  });
});
