"use client";
import { useActionState, useState } from "react";
import type { EkipActionResult } from "@/lib/team/types";
import type { EodVid, EodZapis } from "@/lib/team/otchet-rules";
import { BTN_GLAVEN, POLE } from "./nav";

export type OtchetAction = (prev: EkipActionResult | null, fd: FormData) => Promise<EkipActionResult>;

/** Сумата за полето: „1200.5“ → „1200,5“; null → „“. */
function zaPole(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "";
  return String(n).replace(".", ",");
}

const OCENKA_TEKST: Record<number, string> = { 1: "много тежък ден", 4: "слабо", 6: "нормално", 8: "добър ден", 10: "страхотен ден" };

/**
 * Каквото CRM-ът не може да знае: оценката на деня (десет големи бутона), съобщенията (сетър),
 * cash и revenue (с предложението от CRM-а), възраженията и трудностите. Един бутон „Запиши“;
 * след запис остава на екрана и може да се поправя.
 */
export function EodForma({
  action,
  chovekKey,
  vid,
  den,
  zapis,
  predlozhenie,
  pokaziPari,
  zabrana,
  bazaVklyuchena,
}: {
  action: OtchetAction;
  chovekKey: string;
  vid: EodVid;
  den: string;
  zapis: EodZapis | null;
  predlozhenie: { cash: number | null; revenue: number | null; otkade: string | null };
  pokaziPari: boolean;
  zabrana: string | null;
  bazaVklyuchena: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const [ocenka, setOcenka] = useState<number | null>(zapis?.rating ?? null);
  const zaklyuchena = !!zabrana || !bazaVklyuchena;
  const cash = zapis ? zapis.cash : predlozhenie.cash;
  const revenue = zapis ? zapis.revenue : predlozhenie.revenue;
  const otCrm = !zapis && (predlozhenie.cash !== null || predlozhenie.revenue !== null);
  const imaZapis = !!zapis || !!state?.ok;

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="kto" value={chovekKey} />
      <input type="hidden" name="tip" value={vid} />
      <input type="hidden" name="den" value={den} />
      <input type="hidden" name="rating" value={ocenka ?? ""} />

      <fieldset disabled={zaklyuchena} className="space-y-5 disabled:opacity-70">
        <div>
          <legend className="text-sm font-semibold text-[var(--color-text-primary)]">Как мина денят?</legend>
          <p className="mt-0.5 text-xs text-[var(--color-text-tertiary)]">1 е много тежко, 10 е страхотно. Натисни пак, за да махнеш.</p>
          <div role="radiogroup" aria-label="Оценка на деня от 1 до 10" className="mt-2 grid grid-cols-5 gap-2 sm:grid-cols-10">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
              const on = ocenka === n;
              return (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setOcenka(on ? null : n)}
                  className={`min-h-12 rounded-xl border text-lg font-bold tabular-nums transition-colors ${
                    on
                      ? "border-[var(--color-accent-cyan)] bg-[var(--color-accent-cyan)] text-[var(--color-bg-void)]"
                      : "border-white/10 text-[var(--color-text-primary)] hover:border-[var(--color-accent-cyan)]/60"
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 min-h-5 text-xs text-[var(--color-text-secondary)]" aria-live="polite">
            {ocenka ? `Оценка ${ocenka}${OCENKA_TEKST[ocenka] ? ` · ${OCENKA_TEKST[ocenka]}` : ""}` : "Още няма оценка."}
          </p>
        </div>

        {(vid === "setter" || pokaziPari) && (
          <div className="grid gap-4 sm:grid-cols-3">
            {vid === "setter" && (
              <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-[var(--color-text-primary)]">Пратени съобщения</span>
                <input name="messages" inputMode="numeric" pattern="[0-9 ]*" autoComplete="off" defaultValue={zapis?.messagesSent ?? ""} placeholder="напр. 25" className={POLE} />
              </label>
            )}
            {pokaziPari && (
              <>
                <label className="block space-y-1.5">
                  <span className="text-sm font-semibold text-[var(--color-text-primary)]">Cash · събрано</span>
                  <span className="relative block">
                    <input name="cash" inputMode="decimal" autoComplete="off" defaultValue={zaPole(cash)} placeholder="0" className={`${POLE} pr-8`} />
                    <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-[var(--color-text-tertiary)]">
                      €
                    </span>
                  </span>
                </label>
                <label className="block space-y-1.5">
                  <span className="text-sm font-semibold text-[var(--color-text-primary)]">Revenue · договорено</span>
                  <span className="relative block">
                    <input name="revenue" inputMode="decimal" autoComplete="off" defaultValue={zaPole(revenue)} placeholder="0" className={`${POLE} pr-8`} />
                    <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-[var(--color-text-tertiary)]">
                      €
                    </span>
                  </span>
                </label>
              </>
            )}
          </div>
        )}
        {pokaziPari && otCrm && predlozhenie.otkade && <p className="-mt-2 text-xs text-[var(--color-text-tertiary)]">{predlozhenie.otkade}</p>}

        <label className="block space-y-1.5">
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">{vid === "setter" ? "Какво спираше записването?" : "Какво спираше затварянето?"}</span>
          <textarea
            name="objections"
            rows={3}
            defaultValue={zapis?.objections ?? ""}
            placeholder={vid === "setter" ? "напр. „нямам време сега“, „пишете ми във Viber“, „кой сте вие?“" : "напр. „нямам пари“, „ще помисля“, „трябва да питам съпругата“"}
            className={`${POLE} resize-y`}
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">Трудно ли ти беше нещо? Трябва ли ти помощ?</span>
          <textarea
            name="struggles"
            rows={3}
            defaultValue={zapis?.struggles ?? ""}
            placeholder="напр. „свърши ми списъкът“, „не отговарят след срещата“, „CRM-ът не зареждаше“"
            className={`${POLE} resize-y`}
          />
        </label>
      </fieldset>

      {zabrana ? (
        <p className="rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-sm text-amber-200">{zabrana}</p>
      ) : !bazaVklyuchena ? (
        <p className="rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-sm text-amber-200">
          Отчетът още не е включен в базата. Числата горе са верни; записът ще тръгне, щом Ивайло го включи.
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className={`${BTN_GLAVEN} w-full sm:w-auto sm:min-w-[12rem]`}>
            {pending ? "Записвам…" : imaZapis ? "Запиши поправката" : "Запиши отчета"}
          </button>
          <p role="status" aria-live="polite" className={`text-sm font-semibold ${state?.ok ? "text-emerald-300" : "text-rose-300"}`}>
            {state ? (state.ok ? state.message : state.error) : zapis ? "✅ Записано. Можеш да поправяш." : ""}
          </p>
        </div>
      )}
    </form>
  );
}
