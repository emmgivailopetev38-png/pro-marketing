"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { moveMeetingAction, moveSlotsAction } from "@/app/ekip/kalendar/actions";
import { slotLabel } from "@/lib/team/grafik-rules";
import type { MoveSlots } from "@/lib/team/premesti";

/**
 * „🕐 Премести“ на предстояща среща (30.11.2026, Теодор): избор на нов час от свободните
 * часове на водещия клоузър (или друг час на ръка) → „Запази новия час“. Същата среща
 * получава новия час, а поканите при човека, клоузъра и Ивайло се обновяват сами.
 */
export function MeetingMove({ bookingId, past = false }: { bookingId: string; past?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [info, setInfo] = useState<MoveSlots | null>(null);
  const [chosen, setChosen] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [loading, startLoad] = useTransition();
  const [saving, startSave] = useTransition();

  function openPanel() {
    setOpen(true);
    setError(null);
    startLoad(async () => {
      const r = await moveSlotsAction(bookingId);
      setInfo(r);
      if (!r.ok) setError(r.error ?? "Часовете не се заредиха.");
    });
  }

  function save() {
    if (!chosen) {
      setError("Избери новия час.");
      return;
    }
    setError(null);
    startSave(async () => {
      const r = await moveMeetingAction(bookingId, chosen);
      if (r.ok) {
        setDone(r.message ?? "Срещата е преместена.");
        router.refresh();
      } else setError(r.error ?? "Не се премести.");
    });
  }

  if (done) {
    return <p className="mt-2 w-full rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">✅ {done}</p>;
  }
  if (!open) {
    const btn = (
      <button type="button" onClick={openPanel} className="rounded-md border border-sky-400/50 px-2.5 py-1 text-xs font-semibold text-sky-200 hover:border-sky-300">
        🕐 Премести
      </button>
    );
    if (!past) return btn;
    return (
      <span className="inline-flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[var(--color-text-tertiary)]">Не се ли състоя? Премести я за нов час:</span>
        {btn}
      </span>
    );
  }
  const slots = info?.slots ?? [];
  const late = info?.late ?? [];
  return (
    <div className="mt-2 w-full rounded-xl border border-sky-400/30 bg-sky-500/[0.06] p-3 text-xs sm:max-w-lg">
      <p className="font-semibold text-sky-100">🕐 Нов час за срещата{info?.name ? ` с ${info.name}` : ""}</p>
      {loading && <p className="mt-1.5 text-[var(--color-text-tertiary)]">Зареждам свободните часове…</p>}
      {info?.ok && (
        <>
          <p className="mt-1 text-[11px] text-[var(--color-text-tertiary)]">
            {info.closer ? `Свободните часове на ${info.closer} по графика му.` : "Свободен час от 10:00 нататък."} Цъкни един — или избери друг час по-долу.
          </p>
          {info.scheduled && slots.length === 0 && <p className="mt-1.5 text-amber-200">Няма свободен час по графика тази седмица — избери час на ръка.</p>}
          {slots.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {slots.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setChosen(s)}
                  className={`rounded-md border px-1.5 py-0.5 tabular-nums ${chosen === s ? "border-sky-300 bg-sky-400/25 text-sky-50" : "border-sky-400/40 text-sky-100"}`}
                >
                  {slotLabel(s)}
                </button>
              ))}
            </div>
          )}
          {late.length > 0 && (
            <div className="mt-2">
              <p className="text-[11px] text-indigo-200/80">🌙 Късни часове (до 20:00, след графика)</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {late.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setChosen(s)}
                    className={`rounded-md border px-1.5 py-0.5 tabular-nums ${chosen === s ? "border-indigo-300 bg-indigo-400/25 text-indigo-50" : "border-indigo-400/40 text-indigo-100"}`}
                  >
                    {slotLabel(s)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <label className="mt-2 block text-[11px] text-sky-100/80">
            или друг ден и час
            <input
              type="datetime-local"
              value={chosen}
              onChange={(e) => setChosen(e.target.value)}
              className="mt-1 w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-sm text-[var(--color-text-primary)]"
            />
          </label>
        </>
      )}
      {error && <p className="mt-1.5 whitespace-pre-line text-rose-300">{error}</p>}
      <div className="mt-2 flex gap-2">
        {info?.ok && (
          <button
            type="button"
            onClick={save}
            disabled={saving || !chosen}
            className="rounded-lg border border-sky-400/60 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-100 disabled:opacity-50"
          >
            {saving ? "Местя…" : chosen ? `Запази новия час · ${slotLabel(chosen)}` : "Запази новия час"}
          </button>
        )}
        <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[var(--color-text-secondary)]">
          Затвори
        </button>
      </div>
    </div>
  );
}
