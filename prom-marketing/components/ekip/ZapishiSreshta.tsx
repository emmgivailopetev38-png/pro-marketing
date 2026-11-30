"use client";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { ekipAction } from "@/app/ekip/actions";
import { MEETING_MINUTES } from "@/lib/cal/types";
import type { EkipActionResult } from "@/lib/team/types";
import type { CloserOption } from "./ClosersContext";
import { FreeSlots } from "./FreeSlots";
import { VisyashtiSreshti } from "./VisyashtiSreshti";

function tomorrowAt(hour: number): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(hour)}:00`;
}

function Btn() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name="action"
      value="meeting"
      disabled={pending}
      className="mt-2 w-full rounded-lg border border-emerald-400/60 bg-emerald-500/15 px-3 py-2 text-sm font-semibold text-emerald-200 disabled:opacity-50"
    >
      {pending ? "Записвам…" : "✅ Записах среща"}
    </button>
  );
}

/**
 * „📅 Запиши среща“ направо от реда в /ekip/liidove (30.11.2026, Сезер: от списъка на
 * уебинара не се виждаше откъде да запише час). Същото „Записах среща“ като в картата
 * на опашката: същият ekipAction (action=meeting), същите свободни часове на клоузърите
 * (FreeSlots), същият избор „кой води“, графикът, поканата .ics/Cal.com и CAPI.
 */
export function ZapishiSreshta({
  contactId,
  hasEmail,
  closers,
  onSaved,
}: {
  contactId: string;
  hasEmail: boolean;
  closers: CloserOption[];
  /** след успешен запис — картата на опашката се затваря като при долния бутон (без втори запис) */
  onSaved?: (r: EkipActionResult) => void;
}) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState<EkipActionResult | null, FormData>(async (prev, fd) => {
    const r = await ekipAction(prev, fd);
    if (r?.ok) onSaved?.(r);
    return r;
  }, null);

  if (state?.ok) {
    return (
      <>
        <p className="mt-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">✅ {state.message}</p>
        <VisyashtiSreshti items={state.hanging} name="" />
      </>
    );
  }
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-md border border-emerald-400/50 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:border-emerald-300"
      >
        📅 Запиши среща
      </button>
    );
  }
  return (
    <form action={action} className="mt-2 w-full rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-2 sm:max-w-md">
      <input type="hidden" name="contact_id" value={contactId} />
      <label className="block text-[11px] text-emerald-200/80">
        📅 Среща ({MEETING_MINUTES} мин) на
        <input
          type="datetime-local"
          name="meeting_at"
          defaultValue={tomorrowAt(11)}
          className="mt-1 w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-sm text-[var(--color-text-primary)]"
        />
      </label>
      {closers.length > 1 && (
        <label className="mt-1.5 block text-[11px] text-emerald-200/80">
          👤 Кой води срещата
          <select name="closer_id" defaultValue="" className="mt-1 w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-sm text-[var(--color-text-primary)]">
            <option value="">По ред, честно между клоузърите</option>
            {closers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <FreeSlots />
      {!hasEmail && (
        <input
          type="email"
          name="email"
          placeholder="имейл за поканата с Meet линк"
          className="mt-1 w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-xs text-[var(--color-text-primary)]"
        />
      )}
      <label className="mt-1.5 flex items-start gap-2 text-[11px] leading-snug text-emerald-200/80">
        <input type="checkbox" name="invite" value="1" defaultChecked className="mt-0.5 accent-emerald-400" />
        <span>📨 Покана с Meet линк по имейл за човека</span>
      </label>
      <label htmlFor={`note-${contactId}`} className="mt-1.5 block text-[11px] font-semibold text-sky-200">
        📝 История на разговора
      </label>
      <textarea
        id={`note-${contactId}`}
        name="note"
        rows={3}
        placeholder="Какво каза човекът, възражения, какво се разбрахте… Клоузърът ще го прочете преди срещата."
        className="mt-1.5 w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-xs text-[var(--color-text-primary)]"
      />
      {state?.error && <p className="mt-1.5 whitespace-pre-line text-xs text-rose-300">{state.error}</p>}
      <div className="flex gap-2">
        <Btn />
        <button type="button" onClick={() => setOpen(false)} className="mt-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-[var(--color-text-secondary)]">
          Затвори
        </button>
      </div>
    </form>
  );
}
