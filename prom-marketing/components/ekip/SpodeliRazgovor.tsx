"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { spodeliRazgovorAction } from "@/app/ekip/razgovori/actions";
import type { EkipActionResult } from "@/lib/team/types";

function Btn({ on }: { on: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`rounded-md border px-2.5 py-1 text-xs font-semibold disabled:opacity-50 ${on ? "border-amber-400/50 text-amber-200" : "border-white/20 text-[var(--color-text-secondary)]"}`}
    >
      {pending ? "Записвам…" : on ? "📚 Покажи на екипа" : "🙈 Скрий от екипа"}
    </button>
  );
}

/** Само за Ивайло: споделя своя разговор със запис с целия екип като пример (или го скрива). */
export function SpodeliRazgovor({ bookingId, shared }: { bookingId: string; shared: boolean }) {
  const [state, action] = useActionState<EkipActionResult | null, FormData>(spodeliRazgovorAction, null);
  if (state?.ok) return <span className="text-xs text-amber-200">{state.message}</span>;
  return (
    <form action={action} className="inline-flex flex-wrap items-center gap-2">
      <input type="hidden" name="booking_id" value={bookingId} />
      <input type="hidden" name="on" value={shared ? "0" : "1"} />
      <Btn on={!shared} />
      {state?.error && <span className="text-xs text-rose-300">{state.error}</span>}
    </form>
  );
}
