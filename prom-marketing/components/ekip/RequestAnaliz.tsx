"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { requestAnalizAction } from "@/app/ekip/razgovori/actions";
import type { EkipActionResult } from "@/lib/team/types";

function Btn() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="rounded-md border border-violet-400/50 px-2.5 py-1 text-xs font-semibold text-violet-200 disabled:opacity-50">
      {pending ? "Изпращам…" : "🧠 Поискай анализ"}
    </button>
  );
}

/** Бутонът под среща със запис и без разбор. */
export function RequestAnaliz({ bookingId }: { bookingId: string }) {
  const [state, action] = useActionState<EkipActionResult | null, FormData>(requestAnalizAction, null);
  if (state?.ok) {
    return <p className="rounded-md border border-violet-400/30 bg-violet-500/10 px-2.5 py-1 text-xs text-violet-200">🧠 {state.message}</p>;
  }
  return (
    <form action={action} className="inline-flex flex-wrap items-center gap-2">
      <input type="hidden" name="booking_id" value={bookingId} />
      <Btn />
      {state?.error && <span className="text-xs text-rose-300">{state.error}</span>}
    </form>
  );
}
