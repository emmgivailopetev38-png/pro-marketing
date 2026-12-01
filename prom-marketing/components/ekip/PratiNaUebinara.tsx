"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { pratiNaUebinaraAction } from "@/app/ekip/actions";
import type { EkipActionResult } from "@/lib/team/types";
import { etiketIzdanie, mozheDaSePrati } from "@/lib/team/prati-na-uebinara-rules";

/**
 * „🎓 Прати на уебинара“ (01.12.2026, Сезер): едно натискане записва човека за
 * текущото издание и пуска SMS-а с Viber линка и писмата. Блокът е в картата на
 * лийда (вътре в нейната форма) и в „🔁 Изпуснаха миналия“ (своя форма).
 */
export function PratiNaUebinaraBlok({
  imaImeil,
  bezPole = false,
  children,
}: {
  imaImeil: boolean;
  /** имейлът се пише в друго поле „email“ на същата форма (срещата) */
  bezPole?: boolean;
  children: React.ReactNode;
}) {
  if (!mozheDaSePrati(new Date())) return null;
  return (
    <div className="rounded-xl border border-cyan-400/40 bg-gradient-to-r from-emerald-500/[0.07] to-cyan-500/[0.07] p-2">
      {children}
      {!imaImeil &&
        (bezPole ? (
          <p className="mt-1.5 text-[11px] leading-snug text-cyan-100/70">
            Няма имейл: пиши го в полето при срещата горе, за да получи и писмата. Без имейл е записан само за SMS.
          </p>
        ) : (
          <input
            type="email"
            name="email"
            placeholder="Имейл (за писмата), ако ти го каже"
            className="mt-1.5 min-h-11 w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-sm text-[var(--color-text-primary)]"
          />
        ))}
      <p className="mt-1 text-[10px] leading-snug text-cyan-100/50">
        Записва го за обучението {etiketIzdanie()} и веднага тръгват SMS-ът с линка за Viber канала и писмата.
      </p>
    </div>
  );
}

/** Какво да каже сетърът веднага след натискането. */
export function PratenoSay({ say }: { say?: string }) {
  if (!say) return null;
  return (
    <p className="mt-2 rounded-lg border border-cyan-400/30 bg-black/20 px-3 py-2 text-sm text-cyan-50">
      <b>Кажи му: </b>
      {say}
    </p>
  );
}

function Btn() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-cyan-300/70 bg-gradient-to-r from-emerald-500/25 to-cyan-500/25 px-3 py-2 text-sm font-semibold text-cyan-50 disabled:opacity-50"
    >
      {pending ? "…" : `🎓 Прати на уебинара (${etiketIzdanie()})`}
    </button>
  );
}

/** „🔁 Изпуснаха миналия“ в /ekip/napomnyaniya — своя форма и свой отговор. */
export function PratiNaUebinaraForma({ contactId, imaImeil }: { contactId: string; imaImeil: boolean }) {
  const [state, action] = useActionState<EkipActionResult | null, FormData>(pratiNaUebinaraAction, null);
  if (state?.ok) {
    return (
      <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
        {state.message}
        <PratenoSay say={state.say} />
      </div>
    );
  }
  return (
    <form action={action} className="mt-3">
      <input type="hidden" name="contact_id" value={contactId} />
      <PratiNaUebinaraBlok imaImeil={imaImeil}>
        <Btn />
      </PratiNaUebinaraBlok>
      {state?.error && <p className="mt-1.5 text-xs text-rose-300">{state.error}</p>}
    </form>
  );
}
