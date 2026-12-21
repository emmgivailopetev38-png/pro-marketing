/**
 * 📝 Бележки към срещата (07.12.2026, Сезер: „на графа Звънене, срещите — там,
 * където са всички срещи — да добавиш едно място, където да се оставят
 * бележки“).
 *
 * Бележките живеят в самата среща — `bookings.raw_payload.team_notes` — за да
 * важат и за срещи без картон в CRM-а и да ги вижда всеки, който гледа срещата:
 * сетърът в „💜 Срещите“, клоузърът в „📅 Календар“. Когато картонът се намери,
 * бележката остава и в историята му (активност `note` със същия час —
 * `occurred_at` = `at`, по него се намира при редакция и триене).
 *
 * ✏️ / 🗑 (07.12.2026, Сезер: „изплясках една на грешно място и не ми дава нито
 * да изтрия, нито да я редактирам“): бележката се редактира и трие от автора ѝ,
 * мениджъра и Ивайло. Ключът ѝ е `at` — часът, в който е написана.
 *
 * Чисти правила, без база — тестват се.
 */

export interface MeetingNote {
  /** кога е написана (ISO) — и ключът ѝ за редакция/триене */
  at: string;
  /** кой я е написал (името от екипа или „Ивайло“) */
  by: string;
  text: string;
  /** id на автора от екипа или „owner“ (от 07.12.2026 вечерта; по-старите — само по име) */
  by_id?: string | null;
  /** последна редакция */
  edited_at?: string | null;
  edited_by?: string | null;
}

/** Една бележка — до толкова знака (резюме от разговор с точка А / Б се събира). */
export const MEETING_NOTE_MAX = 4000;
/** Пазим последните толкова бележки на среща — стига за всеки разговор преди нея. */
export const MEETING_NOTES_KEEP = 50;

function asRecord(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
}

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);

/** Бележките на срещата от raw_payload, най-старата първа. Счупеното се прескача. */
export function readMeetingNotes(raw: unknown): MeetingNote[] {
  const list = asRecord(raw).team_notes;
  if (!Array.isArray(list)) return [];
  const out: MeetingNote[] = [];
  for (const n of list) {
    const r = asRecord(n);
    const text = typeof r.text === "string" ? r.text.trim() : "";
    const at = typeof r.at === "string" ? r.at : "";
    if (!text || !at || Number.isNaN(Date.parse(at))) continue;
    const note: MeetingNote = { at, by: str(r.by) ?? "екипът", text };
    if (str(r.by_id)) note.by_id = str(r.by_id);
    if (str(r.edited_at)) {
      note.edited_at = str(r.edited_at);
      note.edited_by = str(r.edited_by);
    }
    out.push(note);
  }
  return out.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

/** Изчиства текста от полето: без празни редове в края, до MEETING_NOTE_MAX знака. */
export function cleanMeetingNote(text: unknown): string {
  return String(text ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MEETING_NOTE_MAX)
    .trim();
}

/**
 * Новият raw_payload с добавената бележка. Всичко друго в raw_payload остава
 * непипнато (бележката от записването, пратените съобщения, поканите…).
 */
export function withMeetingNote(raw: unknown, note: MeetingNote): Record<string, unknown> {
  const base = asRecord(raw);
  const notes = [...readMeetingNotes(base), note].slice(-MEETING_NOTES_KEEP);
  return { ...base, team_notes: notes };
}

/** Кой гледа бележката — за бутоните ✏️ / 🗑. */
export type NoteViewer =
  | { kind: "owner" }
  | { kind: "member"; id: string; name: string; role: string };

/**
 * Може ли да я редактира/трие: Ивайло и мениджърът — всяка; останалите — своите.
 * Своя = същият id; бележките отпреди by_id — по името на автора.
 */
export function mozheDaPromeniBelezhka(note: Pick<MeetingNote, "by" | "by_id">, viewer: NoteViewer | null): boolean {
  if (!viewer) return false;
  if (viewer.kind === "owner") return true;
  if (viewer.role === "manager") return true;
  if (note.by_id) return note.by_id === viewer.id;
  return !!viewer.name.trim() && note.by.trim().toLowerCase() === viewer.name.trim().toLowerCase();
}

export type NoteChange =
  | { op: "edit"; at: string; text: string; by: string; now: string }
  | { op: "delete"; at: string };

/**
 * Прилага ✏️ / 🗑 върху raw_payload. null = бележката я няма (вече изтрита или
 * опресни страницата). `before` е бележката, каквато беше.
 */
export function changeMeetingNote(raw: unknown, ch: NoteChange): { raw: Record<string, unknown>; before: MeetingNote } | null {
  const base = asRecord(raw);
  const notes = readMeetingNotes(base);
  const i = notes.findIndex((n) => n.at === ch.at);
  if (i < 0) return null;
  const before = notes[i];
  const next =
    ch.op === "delete"
      ? notes.filter((_, j) => j !== i)
      : notes.map((n, j) => (j === i ? { ...n, text: ch.text, edited_at: ch.now, edited_by: ch.by } : n));
  return { raw: { ...base, team_notes: next }, before };
}
