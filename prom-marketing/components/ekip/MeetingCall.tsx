"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { meetingCallAction } from "@/app/ekip/sreshti-actions";
import type { EkipActionResult } from "@/lib/team/types";

/**
 * „📵 Не вдигна“ / „✅ Вдигна“ — обаждането за потвърждение преди срещата (09.12.2026,
 * Сезер). Записва обикновено обаждане в картона; срещата стои в „📵 Не вдигна“, докато
 * последното обаждане е без отговор. Щом вече не е вдигнал, „✅ Вдигна“ излиза първо.
 */
export function MeetingCall({ bookingId, neVdigna }: { bookingId: string; neVdigna: boolean }) {
  const [state, action] = useActionState<EkipActionResult | null, FormData>(meetingCallAction, null);
  if (state?.ok) {
    return <p className="mt-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">✅ {state.message}</p>;
  }
  const ne = <Btn key="ne" value="no_answer" label={neVdigna ? "📵 Пак не вдигна" : "📵 Не вдигна"} cls="border-amber-400/45 text-amber-200" />;
  const da = <Btn key="da" value="talked" label="✅ Вдигна, потвърди" cls="border-emerald-400/45 text-emerald-200" />;
  return (
    <form action={action} className="mt-2 flex flex-wrap items-center gap-1.5">
      <input type="hidden" name="booking_id" value={bookingId} />
      {neVdigna ? [da, ne] : [ne, da]}
      {state?.error && <span className="rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] text-red-300">{state.error}</span>}
    </form>
  );
}

function Btn({ value, label, cls }: { value: "no_answer" | "talked"; label: string; cls: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name="izhod"
      value={value}
      disabled={pending}
      className={`inline-flex min-h-11 items-center rounded-xl border bg-white/[0.02] px-3 py-2 text-xs font-semibold disabled:opacity-50 ${cls}`}
    >
      {label}
    </button>
  );
}
