"use client";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { salesAction } from "@/app/ekip/prodazhbi/actions";
import { SERVICE_TYPES, SERVICE_TYPE_LABEL } from "@/lib/team/service-types";
import type { EkipActionResult } from "@/lib/team/types";
import { PlashtaneFields } from "./PlashtaneFields";

/**
 * „✅ Затворен“ на картона на лийда (18.12.2026, Сезер: „бутон, който да се цъкне и да покаже,
 * че лийдът е затворен“). Същото действие като „🏆 Спечелен“ в 💼 Продажби (salesAction „won“ —
 * етапът и комисионната се смятат само там), с начина на плащане.
 */

const FIELD =
  "w-full min-h-11 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-tertiary)]";

export function ZatvoriKarton({ contactId, dealValue }: { contactId: string; dealValue: number | null }) {
  const [state, action] = useActionState<EkipActionResult | null, FormData>(salesAction, null);
  const [open, setOpen] = useState(false);
  if (state?.ok) return <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">✅ {state.message}</p>;
  return (
    <div className="w-full">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="inline-flex min-h-10 items-center rounded-xl border border-emerald-400/60 bg-emerald-500/10 px-3.5 py-2 text-sm font-semibold text-emerald-100"
      >
        ✅ Затворен
      </button>
      {open && (
        <form action={action} className="mt-2 space-y-2 rounded-xl border border-emerald-400/20 bg-white/[0.03] p-3 text-xs">
          <input type="hidden" name="contact_id" value={contactId} />
          <input type="hidden" name="action" value="won" />
          <p className="text-[var(--color-text-secondary)]">Сделката е сключена. Записва се като „🏆 Спечелен“ в картона — с комисионната.</p>
          <select name="service_type" required defaultValue="" className={FIELD}>
            <option value="" disabled>
              вид услуга — по нея е комисионната
            </option>
            {SERVICE_TYPES.map((t) => (
              <option key={t} value={t}>
                {SERVICE_TYPE_LABEL[t]}
              </option>
            ))}
          </select>
          <input name="deal_value" inputMode="decimal" placeholder="сума на сделката в € (с ДДС)" defaultValue={dealValue ?? ""} className={FIELD} />
          <PlashtaneFields />
          <input name="note" placeholder="какво точно купи, кога стартира (по желание)" className={FIELD} />
          <Submit />
          {state?.error && <p className="rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] text-red-300">{state.error}</p>}
        </form>
      )}
    </div>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-emerald-400/60 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-100 disabled:opacity-50 sm:w-auto"
    >
      {pending ? "…" : "✅ Запиши: затворен"}
    </button>
  );
}
