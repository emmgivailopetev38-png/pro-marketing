import Link from "next/link";
import type { Progres, SegmentKey } from "@/lib/uebinar/prisastvie-rules";

/**
 * „📞 Звънене след уебинара · <издание>“ (04.12.2026, Ивайло: „сетърът да вижда новия
 * уебинар отделно — останали до края, останали за прозвъняване“). В /ekip/tablo и
 * /ekip/ekipat на мястото на „🔔 Напомняния“, когато избраното издание е минало.
 * Числата са същите като таблицата „Група / Хора / Набрани…“ в /ekip/uebinar
 * (zarediFuniyata → grupi) — без нови заявки. Остават = хора − набрани.
 */
const REDOVE: Array<[SegmentKey, string]> = [
  ["zapisal", "✅ записаха час сами"],
  ["oferta", "🔥 стояха до офертата без час"],
  ["rano", "🚪 излязоха преди офертата"],
  ["ne_doshal", "📵 не дойдоха"],
];

export function ZvaneneSledUebinaraBlok({ label, grupi }: { label: string; grupi: Record<SegmentKey, Progres> | null }) {
  if (!grupi) return null;
  const th = "py-1 pr-3";
  return (
    <section className="rounded-2xl border border-rose-400/25 bg-gradient-to-r from-rose-500/[0.05] to-amber-500/[0.04] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">📞 Звънене след уебинара · {label}</h2>
        <Link href={`/ekip?vid=uebinar&u=${encodeURIComponent(label)}`} className="text-xs text-[var(--color-accent-cyan)] underline-offset-2 hover:underline">
          опашките →
        </Link>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-[10px] uppercase tracking-wider text-[var(--color-text-tertiary)]">
            <tr>
              <th className={th}>Група</th>
              <th className={th}>Хора</th>
              <th className={th}>Набрани</th>
              <th className={th}>Вдигнали</th>
              <th className={th}>Записали час</th>
              <th className="py-1">Остават</th>
            </tr>
          </thead>
          <tbody>
            {REDOVE.map(([k, ime]) => {
              const p = grupi[k];
              // „Записаха час сами“ не се звънят тук — потвърждават се от „💜 Срещите“.
              const bezZvanene = k === "zapisal";
              return (
                <tr key={k} className="border-t border-white/10">
                  <td className="py-1.5 pr-3">{ime}</td>
                  <td className="py-1.5 pr-3 tabular-nums">{p.obshto}</td>
                  <td className="py-1.5 pr-3 tabular-nums">{bezZvanene ? "—" : p.obadeni}</td>
                  <td className="py-1.5 pr-3 tabular-nums">{bezZvanene ? "—" : p.vdignali}</td>
                  <td className="py-1.5 pr-3 tabular-nums">{p.zapisali}</td>
                  <td className="py-1.5 font-bold tabular-nums text-amber-300">{bezZvanene ? "—" : Math.max(0, p.obshto - p.obadeni)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
