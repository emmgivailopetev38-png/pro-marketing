"use client";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { meetingOutcomeAction } from "@/app/ekip/sreshti-actions";
import { SERVICE_TYPES, SERVICE_TYPE_LABEL } from "@/lib/team/service-types";
import { CANCEL_REASONS, type MeetingOutcomeKey } from "@/lib/team/izhodi-rules";
import type { EkipActionResult } from "@/lib/team/types";

/**
 * Изходът от минала среща — петте изхода на клоузърите (Тео, 02.12.2026): 💰 затворена ·
 * 📄 оферта · 🚫 без оферта (DQ) · 🙈 не се яви · ❌ отменена от мен. Всеки бутон отваря
 * кратко поле и се потвърждава с един бутон. „Не се яви“ НЕ пуска звънене само по себе си —
 * само с отметката „да го потърси екипът/Ели пак“ (по подразбиране изключена).
 */

const FIELD =
  "w-full min-h-11 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-tertiary)]";
const BTN = "inline-flex min-h-11 items-center rounded-xl border px-3 py-2 text-xs font-semibold";

const BUTTONS: Array<{ key: MeetingOutcomeKey; label: string; cls: string }> = [
  { key: "closed", label: "💰 Затворена · сделка", cls: "border-emerald-400/60 text-emerald-200" },
  { key: "offered", label: "📄 Проведена · оферта дадена", cls: "border-amber-400/50 text-amber-200" },
  { key: "dq", label: "🚫 Проведена · без оферта (DQ)", cls: "border-white/20 text-[var(--color-text-secondary)]" },
  { key: "no_show", label: "🙈 Не се яви", cls: "border-rose-400/40 text-rose-200" },
  { key: "cancelled", label: "❌ Отменена от мен", cls: "border-orange-400/40 text-orange-200" },
];

export function MeetingOutcome({ bookingId, name, when, eli = true }: { bookingId: string; name: string; when: string; /** звъни ли Ели сама на неявилите се */ eli?: boolean }) {
  const [state, action] = useActionState<EkipActionResult | null, FormData>(meetingOutcomeAction, null);
  const [open, setOpen] = useState<MeetingOutcomeKey | null>(null);
  const [chip, setChip] = useState("");
  if (state?.ok) {
    return <p className="mt-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">✅ {state.message}</p>;
  }
  const who = name || "човека";
  return (
    <div className="mt-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {BUTTONS.map((b) => (
          <button
            key={b.key}
            type="button"
            aria-pressed={open === b.key}
            onClick={() => setOpen(open === b.key ? null : b.key)}
            className={`${BTN} ${b.cls} ${open === b.key ? "bg-white/10" : ""}`}
          >
            {b.label}
          </button>
        ))}
      </div>

      {open && (
        <form action={action} className="mt-2 space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
          <input type="hidden" name="booking_id" value={bookingId} />
          <input type="hidden" name="outcome" value={open} />

          {open === "closed" && (
            <>
              <p className="text-[var(--color-text-secondary)]">Има сделка с {who} и парите са преведени. Записва се като „🏆 Спечелен“ в картона — с комисионната.</p>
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
              <input name="deal_value" inputMode="decimal" placeholder="сума на сделката в € (с ДДС)" className={FIELD} />
              <input name="note" placeholder="какво точно купи, кога стартира" className={FIELD} />
              <Submit cls="border-emerald-400/60 bg-emerald-500/15 text-emerald-100">💰 Запиши сделката</Submit>
            </>
          )}

          {open === "offered" && (
            <>
              <p className="text-[var(--color-text-secondary)]">Срещата се проведе и {who} получи оферта, но още не е затворил. Картонът отива в етап „Оферта“ с чуване след 3 дни.</p>
              <input name="deal_value" inputMode="decimal" placeholder="сума на офертата в € (по желание)" className={FIELD} />
              <input name="note" placeholder="какво съдържа офертата, с една дума (по желание)" className={FIELD} />
              <Submit cls="border-amber-400/60 bg-amber-500/15 text-amber-100">📄 Запиши: оферта дадена</Submit>
            </>
          )}

          {open === "dq" && (
            <>
              <p className="text-[var(--color-text-secondary)]">Срещата се проведе, но {who} не е за програмата — оферта не си дал. Картонът се затваря и влиза в DQ процента.</p>
              <Submit cls="border-white/30 bg-white/10">🚫 Запиши: без оферта (DQ)</Submit>
            </>
          )}

          {open === "no_show" && (
            <>
              <p className="text-[var(--color-text-secondary)]">
                {name || "Човекът"} не се появи ({when}). Срещата се брои „не се яви“ в числата. Никой не му звъни, освен ако не отметнеш долу.
              </p>
              <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-white/10 px-3 py-2">
                <input type="checkbox" name="call_again" value="1" className="h-5 w-5" />
                <span>{eli ? "Да го потърси Ели пак — звъни му за нов час (до 4 опита за 7 дни)" : "Да го потърси екипът пак — излиза в опашката „🙈 Не се яви“ за нов час"}</span>
              </label>
              <Submit cls="border-rose-400/50 bg-rose-500/15 text-rose-100">🙈 Запиши: не се яви</Submit>
            </>
          )}

          {open === "cancelled" && (
            <>
              <p className="text-[var(--color-text-secondary)]">Ти отмени или прекрати разговора. Никой не звъни и нищо не се праща на {who} — остава само причината в картона.</p>
              <div className="flex flex-wrap gap-1.5">
                {CANCEL_REASONS.map((r) => (
                  <label key={r} className={`${BTN} cursor-pointer ${chip === r ? "border-orange-300 bg-orange-500/15 text-orange-100" : "border-white/15 text-[var(--color-text-secondary)]"}`}>
                    <input type="radio" name="reason_chip" value={r} checked={chip === r} onChange={() => setChip(r)} className="sr-only" />
                    {r}
                  </label>
                ))}
              </div>
              <input
                name="reason"
                required={chip === "" || chip === "друго"}
                maxLength={300}
                placeholder={chip === "друго" || chip === "" ? "причина — един ред (задължително)" : "още нещо (по желание)"}
                className={FIELD}
              />
              <Submit cls="border-orange-400/50 bg-orange-500/15 text-orange-100">❌ Запиши: отменена от мен</Submit>
            </>
          )}

          {state?.error && <p className="rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] text-red-300">{state.error}</p>}
        </form>
      )}
    </div>
  );
}

function Submit({ cls, children }: { cls: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${BTN} w-full justify-center disabled:opacity-50 sm:w-auto ${cls}`}>
      {pending ? "…" : children}
    </button>
  );
}
