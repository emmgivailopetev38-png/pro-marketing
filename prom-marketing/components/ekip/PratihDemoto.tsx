"use client";
import { useActionState, useState } from "react";
import { pratihDemotoAction, type PratihDemotoStanje } from "@/app/ekip/liid/[id]/actions";
import { DEMO_KANALI, DEMO_KANAL_LABEL } from "@/lib/demo/demo-status-rules";

const NACHALO: PratihDemotoStanje = { status: "nachalo" };

/** „📤 Пратих демото“ — канал + кратка бележка; записва се в картона с линка (15.12.2026). */
export function PratihDemoto({ contactId, path }: { contactId: string; path: string }) {
  const [open, setOpen] = useState(false);
  const [state, run, pending] = useActionState(pratihDemotoAction, NACHALO);

  if (state.status === "ok") return <span className="text-xs font-semibold text-emerald-300">✅ Записано в картона</span>;
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-9 items-center rounded-lg border border-[var(--color-accent-cyan)]/50 px-3 py-1.5 text-xs font-semibold text-[var(--color-accent-cyan)]"
      >
        📤 Пратих демото
      </button>
    );
  }
  return (
    <form action={run} className="mt-2 flex flex-wrap items-center gap-2 text-xs">
      <input type="hidden" name="contact_id" value={contactId} />
      <input type="hidden" name="path" value={path} />
      <label className="sr-only" htmlFor={`kanal-${path}`}>
        По кой канал
      </label>
      <select id={`kanal-${path}`} name="kanal" defaultValue="viber" className="min-h-9 rounded-lg border border-white/15 bg-black/20 px-2 py-1.5">
        {DEMO_KANALI.map((k) => (
          <option key={k} value={k}>
            {DEMO_KANAL_LABEL[k]}
          </option>
        ))}
      </select>
      <input
        name="belezhka"
        maxLength={500}
        placeholder="бележка (по желание)"
        className="min-h-9 min-w-[160px] flex-1 rounded-lg border border-white/15 bg-black/20 px-2 py-1.5"
      />
      <button
        disabled={pending}
        className="min-h-9 rounded-lg border border-emerald-400/60 bg-emerald-500/15 px-3 py-1.5 font-semibold text-emerald-100 disabled:opacity-50"
      >
        {pending ? "Записвам…" : "Запиши"}
      </button>
      <button type="button" onClick={() => setOpen(false)} className="min-h-9 px-2 text-[var(--color-text-tertiary)] underline">
        откажи
      </button>
      {state.status === "greshka" && <span className="w-full text-rose-300">{state.greshka}</span>}
    </form>
  );
}
