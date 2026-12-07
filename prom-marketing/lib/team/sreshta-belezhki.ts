/**
 * 📝 Бележки към срещата (07.12.2026, Сезер: „на графа Звънене, срещите — там,
 * където са всички срещи — да добавиш едно място, където да се оставят
 * бележки“).
 *
 * Бележките живеят в самата среща — `bookings.raw_payload.team_notes` — за да
 * важат и за срещи без картон в CRM-а и да ги вижда всеки, който гледа срещата:
 * сетърът в „💜 Срещите“, клоузърът в „📅 Календар“. Когато картонът се намери,
 * бележката остава и в историята му (активност `note`).
 *
 * Чисти правила, без база — тестват се.
 */

export interface MeetingNote {
  /** кога е написана (ISO) */
  at: string;
  /** кой я е написал (името от екипа или „Ивайло“) */
  by: string;
  text: string;
}

/** Една бележка — до толкова знака (колкото поле в картона). */
export const MEETING_NOTE_MAX = 2000;
/** Пазим последните толкова бележки на среща — стига за всеки разговор преди нея. */
export const MEETING_NOTES_KEEP = 50;

function asRecord(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
}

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
    out.push({ at, by: typeof r.by === "string" && r.by.trim() ? r.by.trim() : "екипът", text });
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
