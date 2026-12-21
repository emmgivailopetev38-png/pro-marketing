"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { vrastniAction } from "@/app/ekip/izcherpani/actions";
import type { EkipActionResult } from "@/lib/team/types";

/** „↩ Върни в опашката“ за изчерпан картон (7 опита без отговор). */
export function VarniVOpashkata({ contactId }: { contactId: string }) {
  const [state, action] = useActionState<EkipActionResult | null, FormData>(vrastniAction, null);
  if (state?.ok) return <p className="text-xs font-semibold text-emerald-300">✓ {state.message}</p>;
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="contact_id" value={contactId} />
      <Btn />
      {state?.error && <span className="text-xs text-red-300">{state.error}</span>}
    </form>
  );
}

function Btn() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex min-h-11 items-center rounded-xl border border-emerald-400/60 bg-emerald-500/15 px-4 py-2 text-sm font-semibold text-emerald-200 disabled:opacity-60"
    >
      {pending ? "⏳ Връща…" : "↩ Върни в опашката"}
    </button>
  );
}
