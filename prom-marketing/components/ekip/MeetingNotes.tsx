import { mozheDaPromeniBelezhka, type MeetingNote, type NoteViewer } from "@/lib/team/sreshta-belezhki";
import { fmtSofia } from "@/lib/team/time";
import { MeetingNoteForm } from "./MeetingNoteForm";
import { MeetingNoteItem } from "./MeetingNoteItem";

/**
 * 📝 Бележките към срещата (07.12.2026, Сезер) — каквото екипът е написал за
 * човека преди срещата, най-старото първо, и полето за нова бележка. Същото
 * излиза в „💜 Срещите“ (Звънене) и в „📅 Календар“ при клоузъра.
 * ✏️ / 🗑 — на автора, мениджъра и Ивайло (`viewer`).
 * `canWrite=false` — само за четене (профил за преглед).
 */
export function MeetingNotes({
  bookingId,
  notes,
  viewer,
  canWrite = true,
}: {
  bookingId: string;
  notes: MeetingNote[];
  viewer: NoteViewer | null;
  canWrite?: boolean;
}) {
  if (!canWrite && notes.length === 0) return null;
  return (
    <div className="mt-2">
      {notes.length > 0 && (
        <ul className="space-y-2 rounded-xl border border-amber-300/20 bg-amber-300/[0.04] p-2.5" aria-label="Бележки за срещата">
          {notes.map((n) => (
            <MeetingNoteItem
              key={n.at}
              bookingId={bookingId}
              at={n.at}
              text={n.text}
              meta={[n.by, fmtSofia(n.at), n.edited_at ? `✏️ редактирана ${fmtSofia(n.edited_at)}` : null].filter(Boolean).join(" · ")}
              canChange={canWrite && mozheDaPromeniBelezhka(n, viewer)}
            />
          ))}
        </ul>
      )}
      {canWrite && <MeetingNoteForm bookingId={bookingId} hasNotes={notes.length > 0} />}
    </div>
  );
}
