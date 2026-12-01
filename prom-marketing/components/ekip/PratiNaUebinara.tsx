"use client";
import { useActionState, useState } from "react";
import { kopirai } from "./CopyPhone";
import { useFormStatus } from "react-dom";
import { pratiNaUebinaraAction } from "@/app/ekip/actions";
import type { EkipActionResult } from "@/lib/team/types";
import { etiketIzdanie, mozheDaSePrati, viberChatLink, viberSaobshtenie } from "@/lib/team/prati-na-uebinara-rules";

/**
 * „🎓 Прати на уебинара“ (01.12.2026, Сезер): едно натискане отбелязва, че сетърът го
 * е пратил, и го записва за текущото издание (писмата идват сами). SMS НЕ тръгва
 * (Ивайло, ~17:00): линка за канала сетърът го праща лично във Viber — картата дава
 * готовото съобщение. Блокът е в картата на лийда и в „🔁 Изпуснаха миналия“.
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
            Няма имейл: пиши го в полето при срещата долу, за да получи и писмата.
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
        Отбелязва, че си го пратил на уебинара ({etiketIzdanie()}). SMS не тръгва: линка за канала му пращаш лично във Viber. Писмата за обучението идват сами.
      </p>
    </div>
  );
}

/** Готовото съобщение за Viber: „📋 Копирай съобщението“ + „Отвори Viber“ към чата с човека. */
export function ViberSaobshtenie({ tekst, link }: { tekst?: string; link?: string | null }) {
  const [done, setDone] = useState(false);
  if (!tekst) return null;
  return (
    <div className="mt-2 rounded-lg border border-violet-400/30 bg-black/20 p-3 text-sm text-[var(--color-text-primary)]">
      <p className="text-xs font-semibold text-violet-200">💬 Съобщение за Viber (пращаш го ти)</p>
      <p className="mt-1 whitespace-pre-line break-words">{tekst}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={async () => {
            await kopirai(tekst);
            setDone(true);
            setTimeout(() => setDone(false), 1500);
          }}
          className="inline-flex min-h-11 items-center rounded-lg border border-violet-400/60 bg-violet-500/15 px-3 py-2 text-sm font-semibold text-violet-100"
        >
          {done ? "✓ Копирано" : "📋 Копирай съобщението"}
        </button>
        {link && (
          <a href={link} className="inline-flex min-h-11 items-center rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-[var(--color-text-secondary)]">
            Отвори Viber
          </a>
        )}
      </div>
    </div>
  );
}

/** Вече пратен (след презареждане): малък ред, който отваря съобщението за копиране. */
export function VechePraten({ ime, phone }: { ime: string; phone: string | null | undefined }) {
  return (
    <details className="rounded-xl border border-cyan-400/30 bg-cyan-500/[0.05] px-3 py-2 text-xs text-cyan-100">
      <summary className="cursor-pointer font-semibold">✓ Вече е пратен на уебинара · 📋 Съобщение за Viber</summary>
      <ViberSaobshtenie tekst={viberSaobshtenie(ime)} link={viberChatLink(phone)} />
    </details>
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
        <ViberSaobshtenie tekst={state.viberTekst} link={state.viberLink} />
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
