"use client";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { meetingOutcomeAction } from "@/app/ekip/sreshti-actions";
import { SERVICE_TYPES, SERVICE_TYPE_LABEL } from "@/lib/team/service-types";
import { CANCEL_REASONS, type MeetingOutcomeKey } from "@/lib/team/izhodi-rules";
import type { EkipActionResult } from "@/lib/team/types";
import { ZatopliBtn } from "./Zatoplyane";
import { PlashtaneFields } from "./PlashtaneFields";

/**
 * Изходът от минала среща — петте изхода на клоузърите (Тео, 02.12.2026): 💰 затворена ·
 * 📄 оферта · 🚫 без оферта (DQ) · 🙈 не се яви · ❌ отменена от мен. Всеки бутон отваря
 * кратко поле и се потвърждава с един бутон. „Не се яви“ НЕ пуска звънене само по себе си —
 * само с отметката „да го потърси екипът/Ели пак“ (по подразбиране изключена).
 * 04.12.2026 (Тео: „като цъкна на DQ не мога да пиша описание какво се е случило“) — под
 * всеки изход стои „📝 Какво се случи на срещата“ (без ограничение на знаците, при DQ задължително);
 * текстът отива в историята на картона и се пази при смяна на бутона.
 * 07.12.2026 (оперативката): „🔥 Затопли“ — в „🙈 Не се яви“ и след записан „не се яви“ / „оферта“
 * излизат затоплящите материали (видео, отзив, PDF) с готово съобщение с името на човека.
 * 16.12.2026 (оперативката с Рей): „🤝 Проведена · в преговори“ — първият разговор мина, човекът е за
 * нас, оферта още няма, предстои втори разговор (задължителен ден и час). Не влиза в DQ.
 * 15.12.2026 (Теодор, Сезер): „🙋 Пропусната от нас“ — никой от нас не влезе. Не е неявяване на
 * човека, не разваля процента, нищо не му се праща; картонът е за обаждане сега.
 */

const FIELD =
  "w-full min-h-11 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-tertiary)]";
const BTN = "inline-flex min-h-11 items-center rounded-xl border px-3 py-2 text-xs font-semibold";

const BUTTONS: Array<{ key: MeetingOutcomeKey; label: string; cls: string }> = [
  { key: "closed", label: "💰 Затворена · сделка", cls: "border-emerald-400/60 text-emerald-200" },
  { key: "offered", label: "📄 Проведена · оферта дадена", cls: "border-amber-400/50 text-amber-200" },
  { key: "negotiating", label: "🤝 Проведена · в преговори", cls: "border-orange-300/50 text-orange-100" },
  { key: "dq", label: "🚫 Проведена · без оферта (DQ)", cls: "border-white/20 text-[var(--color-text-secondary)]" },
  { key: "no_show", label: "🙈 Не се яви", cls: "border-rose-400/40 text-rose-200" },
  { key: "cancelled", label: "❌ Отменена от мен", cls: "border-orange-400/40 text-orange-200" },
  { key: "missed_by_us", label: "🙋 Пропусната от нас", cls: "border-sky-400/40 text-sky-200" },
];

export function MeetingOutcome({ bookingId, name, when, eli = true }: { bookingId: string; name: string; when: string; /** звъни ли Ели сама на неявилите се */ eli?: boolean }) {
  const [state, action] = useActionState<EkipActionResult | null, FormData>(meetingOutcomeAction, null);
  const [open, setOpen] = useState<MeetingOutcomeKey | null>(null);
  const [chip, setChip] = useState("");
  const [note, setNote] = useState("");
  if (state?.ok) {
    return (
      <div className="mt-1 space-y-2">
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">✅ {state.message}</p>
        {(open === "no_show" || open === "offered") && <ZatopliBtn ime={name} />}
      </div>
    );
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
              <PlashtaneFields />
              <Story value={note} onChange={setNote} placeholder="Какво точно купи, кога стартира, какво се разбрахте…" />
              <Submit cls="border-emerald-400/60 bg-emerald-500/15 text-emerald-100">💰 Запиши сделката</Submit>
            </>
          )}

          {open === "offered" && (
            <>
              <p className="text-[var(--color-text-secondary)]">Срещата се проведе и {who} получи оферта, но още не е затворил. Картонът отива в етап „Оферта“ с чуване след 3 дни.</p>
              <input name="deal_value" inputMode="decimal" placeholder="сума на офертата в € (по желание)" className={FIELD} />
              <Story value={note} onChange={setNote} placeholder="Какво съдържа офертата, възражения, кога се чувате…" />
              <Submit cls="border-amber-400/60 bg-amber-500/15 text-amber-100">📄 Запиши: оферта дадена</Submit>
            </>
          )}

          {open === "negotiating" && (
            <>
              <p className="text-[var(--color-text-secondary)]">
                Първият разговор мина, {who} е за нас, оферта още няма. Предстои втори разговор. Не влиза в DQ.
              </p>
              <label className="block space-y-1">
                <span className="block font-semibold text-orange-100">📅 Втори разговор (задължително)</span>
                <input type="datetime-local" name="second_call_at" required className={FIELD} />
              </label>
              <Story value={note} onChange={setNote} placeholder="Какво търси, какво ще му покажеш на демото, за какво се разбрахте… (по желание)" />
              <Submit cls="border-orange-300/60 bg-orange-500/15 text-orange-100">🤝 Запиши: в преговори</Submit>
            </>
          )}

          {open === "dq" && (
            <>
              <p className="text-[var(--color-text-secondary)]">Срещата се проведе, но {who} не е за програмата — оферта не си дал. Картонът се затваря и влиза в DQ процента.</p>
              <Story value={note} onChange={setNote} required placeholder="Защо не е за програмата: какво търси, какво каза, какво му препоръча…" />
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
              <Story value={note} onChange={setNote} placeholder="Звъня ли му, писа ли, каза ли нещо… (по желание)" />
              <ZatopliBtn ime={name} />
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
              <Story value={note} onChange={setNote} placeholder="Как мина, какво се разбрахте… (по желание)" />
              <Submit cls="border-orange-400/50 bg-orange-500/15 text-orange-100">❌ Запиши: отменена от мен</Submit>
            </>
          )}

          {open === "missed_by_us" && (
            <>
              <p className="text-[var(--color-text-secondary)]">
                Срещата ({when}) не се проведе по наша вина: никой от нас не влезе. Не се брои като неявяване на {who} и не разваля процента ти. Нищо не се праща на човека. Картонът излиза за обаждане сега: звънни, извини се и запиши нов час.
              </p>
              <Story value={note} onChange={setNote} placeholder="Какво стана: не видях срещата, нямаше покана, бях на друга среща… (по желание)" />
              <Submit cls="border-sky-400/50 bg-sky-500/15 text-sky-100">🙋 Запиши: пропусната от нас</Submit>
            </>
          )}

          {state?.error && <p className="rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] text-red-300">{state.error}</p>}
        </form>
      )}
    </div>
  );
}

/** 📝 Какво се случи на срещата — разказът на водещия; стои в историята на картона, чете се цял. */
function Story({ value, onChange, placeholder, required = false }: { value: string; onChange: (v: string) => void; placeholder: string; required?: boolean }) {
  return (
    <label className="block space-y-1">
      <span className="block font-semibold text-sky-100">
        📝 Какво се случи на срещата{required ? " (задължително)" : ""}
      </span>
      <textarea
        name="note"
        rows={4}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${FIELD} leading-snug`}
      />
    </label>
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
