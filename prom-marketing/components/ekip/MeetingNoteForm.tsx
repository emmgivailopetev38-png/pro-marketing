"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { meetingNoteAction } from "@/app/ekip/sreshti-actions";
import type { EkipActionResult } from "@/lib/team/types";
import { MEETING_NOTE_MAX } from "@/lib/team/sreshta-belezhki";

const FIELD =
  "w-full min-h-11 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm leading-snug text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-tertiary)] focus:border-amber-300/60";

/**
 * Полето „📝 Бележка за срещата“ — затворено по подразбиране, за да не пълни
 * екрана на телефон. След запис полето се изчиства, а бележката излиза отгоре
 * (страницата се опреснява от сървъра).
 */
export function MeetingNoteForm({ bookingId, hasNotes }: { bookingId: string; hasNotes: boolean }) {
  const [state, action] = useActionState<EkipActionResult | null, FormData>(meetingNoteAction, null);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (state?.ok && ref.current) ref.current.value = "";
  }, [state]);

  if (!open) {
    return (
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-lg border border-amber-300/40 px-2.5 py-1 text-xs font-semibold text-amber-200 hover:border-amber-300/70"
        >
          📝 {hasNotes ? "Добави бележка" : "Бележка за срещата"}
        </button>
        {state?.ok && <span className="text-[11px] text-emerald-300">✅ {state.message}</span>}
      </div>
    );
  }

  return (
    <form action={action} className="mt-2 space-y-2">
      <input type="hidden" name="booking_id" value={bookingId} />
      <textarea
        ref={ref}
        name="note"
        rows={3}
        required
        maxLength={MEETING_NOTE_MAX}
        autoFocus
        placeholder="Какво е важно за срещата: бизнесът, болката, какво иска да види, кой ще е на срещата…"
        aria-label="Бележка за срещата"
        className={FIELD}
      />
      <div className="flex flex-wrap items-center gap-2">
        <SaveBtn />
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg border border-white/15 px-2.5 py-1 text-xs text-[var(--color-text-secondary)]"
        >
          Затвори
        </button>
        {state?.ok && <span className="text-[11px] text-emerald-300">✅ {state.message}</span>}
        {state?.error && (
          <span className="rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] text-red-300">{state.error}</span>
        )}
      </div>
    </form>
  );
}

function SaveBtn() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-9 rounded-lg border border-emerald-400/50 px-3 py-1 text-xs font-semibold text-emerald-300 disabled:opacity-50"
    >
      {pending ? "…" : "💾 Запиши бележката"}
    </button>
  );
}
