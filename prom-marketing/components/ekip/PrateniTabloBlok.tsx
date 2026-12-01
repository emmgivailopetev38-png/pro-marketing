import type { PrateniTablo } from "@/lib/team/prati-na-uebinara-rules";

/**
 * „🎓 Пратени на уебинара · <издание>“ (01.12.2026, Сезер: „да си има отделна графа и
 * статистика за тях“). В /ekip/tablo и /ekip/ekipat. Само каквото системата наистина
 * знае: записани от екипа, приети в Notifier (оттам тръгват SMS-ите), писмо №1 тръгнало;
 * дошлите — след уебинара по присъствието от Notifier (дотогава „—“).
 * Кой е влязъл във Viber канала не се знае, затова го няма.
 */
export function PrateniTabloBlok({ t, etiket }: { t: PrateniTablo | null; etiket: string }) {
  if (!t) return null;
  const kutii: Array<[string, string, string]> = [
    ["🎓 пратени", String(t.prateni), "text-cyan-300"],
    ["📲 SMS-ите тръгнаха", String(t.vNotifier), ""],
    ["✉️ писмото тръгна", String(t.pismo), ""],
    ["✅ дошли", t.doshli === null ? "—" : String(t.doshli), "text-emerald-300"],
  ];
  return (
    <section className="rounded-2xl border border-cyan-400/25 bg-gradient-to-r from-emerald-500/[0.04] to-cyan-500/[0.04] p-4">
      <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">🎓 Пратени на уебинара · {etiket}</h2>
      <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">
        Записани от екипа с бутона „🎓 Прати на уебинара“. „SMS-ите тръгнаха“ = SMS системата прие човека. Дошлите излизат след уебинара.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {kutii.map(([label, n, cls]) => (
          <div key={label} className="rounded-xl border border-white/10 bg-black/20 px-2 py-2 text-center">
            <p className={`text-2xl font-bold tabular-nums ${cls}`}>{n}</p>
            <p className="text-[11px] text-[var(--color-text-tertiary)]">{label}</p>
          </div>
        ))}
      </div>
      {t.hora.length === 0 ? (
        <p className="mt-3 text-xs text-[var(--color-text-tertiary)]">Още никой не е пратен за това издание.</p>
      ) : (
        <ul className="mt-3 divide-y divide-white/5 text-sm">
          {t.hora.map((h) => (
            <li key={h.ime} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2">
              <span className="font-semibold">{h.ime}</span>
              <span className="text-[var(--color-text-secondary)]">
                днес <b className="text-cyan-300">{h.dnes}</b> · общо <b>{h.obshto}</b>
                <span className="text-[var(--color-text-tertiary)]"> · дошли {h.doshli === null ? "—" : h.doshli}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
