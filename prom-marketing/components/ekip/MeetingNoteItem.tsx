"use client";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { meetingNoteChangeAction } from "@/app/ekip/sreshti-actions";
import type { EkipActionResult } from "@/lib/team/types";
import { MEETING_NOTE_MAX } from "@/lib/team/sreshta-belezhki";

const FIELD =
  "w-full min-h-11 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm leading-snug text-[var(--color-text-primary)] outline-none focus:border-amber-300/60";

/**
 * Една бележка към срещата + ✏️ / 🗑 (07.12.2026, Сезер: „изплясках една на
 * грешно място и не ми дава нито да изтрия, нито да я редактирам“). Бутоните
 * излизат само на автора, мениджъра и Ивайло — сървърът проверява пак.
 */
export function MeetingNoteItem({
  bookingId,
  at,
  text,
  meta,
  canChange,
}: {
  bookingId: string;
  at: string;
  text: string;
  /** „Сезер Дурмуш · пн 07.12, 17:44 · ✏️ редактирана“ */
  meta: string;
  canChange: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [state, action] = useActionState<EkipActionResult | null, FormData>(async (prev, fd) => {
    const r = await meetingNoteChangeAction(prev, fd);
    if (r.ok) setEditing(false);
    return r;
  }, null);

  if (editing) {
    return (
      <li className="text-sm leading-snug">
        <form action={action} className="space-y-2">
          <input type="hidden" name="booking_id" value={bookingId} />
          <input type="hidden" name="at" value={at} />
          <input type="hidden" name="op" value="edit" />
          <textarea name="note" rows={8} required maxLength={MEETING_NOTE_MAX} defaultValue={text} autoFocus aria-label="Редакция на бележката" className={FIELD} />
          <div className="flex flex-wrap items-center gap-2">
            <SubmitBtn label="💾 Запази" cls="border-emerald-400/50 text-emerald-300" />
            <button type="button" onClick={() => setEditing(false)} className="rounded-lg border border-white/15 px-2.5 py-1 text-xs text-[var(--color-text-secondary)]">
              Откажи
            </button>
            {state?.error && <Err text={state.error} />}
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="text-sm leading-snug">
      <p className="whitespace-pre-wrap text-[var(--color-text-primary)]">📝 {text}</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-[11px] text-[var(--color-text-tertiary)]">{meta}</span>
        {canChange && (
          <>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="rounded-md border border-white/15 px-2 py-0.5 text-[11px] text-[var(--color-text-secondary)] hover:border-white/30"
            >
              ✏️ Редактирай
            </button>
            <form action={action} className="inline">
              <input type="hidden" name="booking_id" value={bookingId} />
              <input type="hidden" name="at" value={at} />
              <input type="hidden" name="op" value="delete" />
              <SubmitBtn label="🗑 Изтрий" cls="border-rose-400/40 text-rose-200" confirmText="Да изтрия ли тази бележка? Маха се и от картона на човека." small />
            </form>
          </>
        )}
        {state?.ok && <span className="text-[11px] text-emerald-300">✅ {state.message}</span>}
        {state?.error && <Err text={state.error} />}
      </div>
    </li>
  );
}

function SubmitBtn({ label, cls, confirmText, small = false }: { label: string; cls: string; confirmText?: string; small?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={confirmText ? (e) => (window.confirm(confirmText) ? undefined : e.preventDefault()) : undefined}
      className={`${small ? "rounded-md px-2 py-0.5 text-[11px]" : "min-h-9 rounded-lg px-3 py-1 text-xs font-semibold"} border disabled:opacity-50 ${cls}`}
    >
      {pending ? "…" : label}
    </button>
  );
}

function Err({ text }: { text: string }) {
  return <span className="rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] text-red-300">{text}</span>;
}
