import Link from "next/link";
import { fmtSofia } from "@/lib/team/time";
import type { NapomnyaniyaTablo } from "@/lib/team/napomnyaniya-rules";

/**
 * „🔔 Напомняния за уебинара · <издание>“ (01.12.2026, Ивайло: „в дашборда да
 * гледаме колко е прозвъняла реално“). В /ekip/tablo и /ekip/ekipat — ролята
 * „napomnyane“ не ги вижда. Числата са от същите обаждания като нейния екран.
 */
export function NapomnyaniyaTabloBlok({ t, etiket }: { t: NapomnyaniyaTablo | null; etiket: string }) {
  if (!t) return null;
  const kutii: Array<[string, number, string]> = [
    ["записани", t.zapisani, ""],
    ["звъннати", t.zvanni, "text-cyan-300"],
    ["✅ ще дойдат", t.shteDoydat, "text-emerald-300"],
    ["📵 не вдигнаха", t.neVdignaha, ""],
    ["❌ няма да дойдат", t.nyamaDaDoydat, "text-rose-300"],
    ["🔔 остават", t.ostavat, "text-amber-300"],
  ];
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">🔔 Напомняния за уебинара · {etiket}</h2>
        <Link href="/ekip/napomnyaniya" className="text-xs text-[var(--color-accent-cyan)] underline-offset-2 hover:underline">
          списъкът →
        </Link>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {kutii.map(([label, n, cls]) => (
          <div key={label} className="rounded-xl border border-white/10 bg-black/20 px-2 py-2 text-center">
            <p className={`text-2xl font-bold tabular-nums ${cls}`}>{n}</p>
            <p className="text-[11px] text-[var(--color-text-tertiary)]">{label}</p>
          </div>
        ))}
      </div>
      {t.hora.length === 0 ? (
        <p className="mt-3 text-xs text-[var(--color-text-tertiary)]">Още никой не е звънял за това издание.</p>
      ) : (
        <ul className="mt-3 divide-y divide-white/5 text-sm">
          {t.hora.map((h) => (
            <li key={h.ime} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2">
              <span className="font-semibold">{h.ime}</span>
              <span className="text-[var(--color-text-secondary)]">
                днес: звъннати <b>{h.zvanniDnes}</b> · потвърдили <b className="text-emerald-300">{h.potvardiliDnes}</b>
                <span className="text-[var(--color-text-tertiary)]"> · общо {h.zvanniObshto} / {h.potvardiliObshto}</span>
              </span>
              <span className="w-full text-[11px] text-[var(--color-text-tertiary)]">последно обаждане: {fmtSofia(h.posledno)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
