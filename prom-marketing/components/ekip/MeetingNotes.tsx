import type { MeetingNote } from "@/lib/team/sreshta-belezhki";
import { fmtSofia } from "@/lib/team/time";
import { MeetingNoteForm } from "./MeetingNoteForm";

/**
 * 📝 Бележките към срещата (07.12.2026, Сезер) — каквото екипът е написал за
 * човека преди срещата, най-старото първо, и полето за нова бележка. Същото
 * излиза в „💜 Срещите“ (Звънене) и в „📅 Календар“ при клоузъра.
 * `canWrite=false` — само за четене (профил за преглед).
 */
export function MeetingNotes({ bookingId, notes, canWrite = true }: { bookingId: string; notes: MeetingNote[]; canWrite?: boolean }) {
  if (!canWrite && notes.length === 0) return null;
  return (
    <div className="mt-2">
      {notes.length > 0 && (
        <ul className="space-y-1.5 rounded-xl border border-amber-300/20 bg-amber-300/[0.04] p-2.5" aria-label="Бележки за срещата">
          {notes.map((n, i) => (
            <li key={`${n.at}-${i}`} className="text-sm leading-snug">
              <p className="whitespace-pre-wrap text-[var(--color-text-primary)]">📝 {n.text}</p>
              <p className="mt-0.5 text-[11px] text-[var(--color-text-tertiary)]">
                {n.by} · {fmtSofia(n.at)}
              </p>
            </li>
          ))}
        </ul>
      )}
      {canWrite && <MeetingNoteForm bookingId={bookingId} hasNotes={notes.length > 0} />}
    </div>
  );
}
