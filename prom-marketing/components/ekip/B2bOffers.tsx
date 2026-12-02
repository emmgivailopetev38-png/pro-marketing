import Link from "next/link";
import { EK_H2, ekBadge } from "@/components/ekip/ui";
import {
  B2B_DOPALNITELNI,
  B2B_OBUCHENIE,
  B2B_OBUCHENIE_HORA,
  B2B_PAKETI,
  B2B_PRAVILA_CENA,
  B2B_STATUS,
  chislo,
  downsellText,
  mesechnoText,
  sDds,
  type B2bPaket,
} from "@/lib/team/b2b-oferti";

const TH = "px-2 py-1.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-tertiary)]";
const TD = "px-2 py-1.5 align-top";

function Paket({ p }: { p: B2bPaket }) {
  return (
    <li
      className={`flex flex-col rounded-2xl border p-4 ${
        p.biggest ? "border-amber-400/50 bg-amber-400/[0.07] ring-1 ring-amber-400/30" : "border-white/10 bg-white/[0.03]"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10px] text-[var(--color-text-tertiary)]">{p.kod}</span>
        <span className={ekBadge(p.biggest ? "amber" : "sky")}>{p.biggest ? "⭐ най-голямата сделка" : p.count}</span>
      </div>
      <p className="mt-1 text-base font-bold leading-snug">
        {p.emoji} {p.title}
      </p>
      <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
        <b>Болка:</b> {p.pain}
      </p>
      <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-[var(--color-text-secondary)]">
        {p.what.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
      <div className="mt-auto pt-3">
        <p className="leading-none">
          <span className="text-3xl font-bold tabular-nums">{chislo(p.once)} €</span>
          <span className="ml-1 text-[11px] text-[var(--color-text-tertiary)]">без ДДС</span>
        </p>
        <p className="mt-1 text-[11px] text-[var(--color-text-tertiary)]">
          {chislo(sDds(p.once))} € с ДДС{p.onceNote ? ` · ${p.onceNote}` : ""}
        </p>
        <p className="mt-2 text-xs">
          <b>После:</b> {mesechnoText(p)}
        </p>
        <p className="mt-1 text-xs text-sky-200">💳 {p.pay}</p>
      </div>
      {p.downsells.length > 0 && (
        <div className="mt-3 rounded-xl border border-dashed border-rose-400/35 bg-rose-400/[0.04] p-2.5">
          <p className="text-[11px] font-semibold text-rose-200">↓ Даунсел — само след истинско „не“</p>
          <ul className="mt-1 space-y-1 text-xs text-[var(--color-text-secondary)]">
            {p.downsells.map((d) => (
              <li key={d.kod}>
                <b className="text-[var(--color-text-primary)]">{d.title}</b>
                <br />
                <span className="tabular-nums">{downsellText(d)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

/**
 * „🏢 Оферти за фирми (B2B)“ — версия 2 от 02.12.2026, предложение за
 * обсъждане. Данните са в lib/team/b2b-oferti.ts (едно място за цените).
 */
export function B2bOffers() {
  return (
    <section className="space-y-4 rounded-2xl border border-sky-400/25 bg-sky-400/[0.03] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className={`${EK_H2} text-sky-200`}>🏢 Оферти за фирми (B2B)</h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Водиш с основния пакет за болката на фирмата — един пакет, едно число. Малките са даунсел. Разговор 1 е безплатен.
          </p>
        </div>
        <Link
          href="/ekip/dok/b2b-proces"
          target="_blank"
          className="shrink-0 rounded-lg border border-violet-400/50 px-3 py-1.5 text-xs font-semibold text-violet-200 hover:border-violet-300"
        >
          📄 Процесът за фирми →
        </Link>
      </div>

      <p className="rounded-xl border border-amber-400/45 bg-amber-400/10 px-3 py-2 text-sm font-semibold text-amber-200">⚠️ {B2B_STATUS}</p>

      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {B2B_PAKETI.map((p) => (
          <Paket key={p.kod} p={p} />
        ))}
      </ul>

      <section className="rounded-2xl border border-amber-400/25 bg-amber-400/[0.05] p-4">
        <h3 className={EK_H2}>🧭 Правила за цената на разговор 2</h3>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-[var(--color-text-secondary)]">
          {B2B_PRAVILA_CENA.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ol>
      </section>

      <details className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
        <summary className="cursor-pointer text-sm font-semibold">➕ Допълнителни (само ако клиентът ги поиска)</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-white/10">
                <th className={TH}>Услуга</th>
                <th className={`${TH} text-right`}>Еднократно</th>
                <th className={`${TH} text-right`}>Месечно</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {B2B_DOPALNITELNI.map((d) => (
                <tr key={d.kod}>
                  <td className={TD}>
                    {d.title}
                    <span className="ml-1 font-mono text-[10px] text-[var(--color-text-tertiary)]">{d.kod}</span>
                  </td>
                  <td className={`${TD} text-right tabular-nums`}>
                    {d.once === null ? (
                      "—"
                    ) : (
                      <>
                        <b>
                          {d.onceFrom ? "от " : ""}
                          {chislo(d.once)} €
                        </b>
                        <br />
                        <span className="text-[11px] text-[var(--color-text-tertiary)]">{chislo(sDds(d.once))} с ДДС</span>
                      </>
                    )}
                  </td>
                  <td className={`${TD} text-right tabular-nums`}>
                    <b>{chislo(d.monthly)} €</b>
                    <br />
                    <span className="text-[11px] text-[var(--color-text-tertiary)]">
                      {chislo(sDds(d.monthly))} с ДДС{d.term ? ` · ${d.term}` : ""}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <details className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
        <summary className="cursor-pointer text-sm font-semibold">🎓 Фирмено AI обучение · 5 / 10 / 15 / 20 души</summary>
        <p className="mt-2 text-xs text-[var(--color-text-secondary)]">Включено удостоверение за AI грамотност (чл. 4 от AI Act). Цените са без ДДС, отдолу с ДДС.</p>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-white/10">
                <th className={TH}>Формат</th>
                {B2B_OBUCHENIE_HORA.map((h) => (
                  <th key={h} className={`${TH} text-right`}>
                    {h} души
                  </th>
                ))}
                <th className={`${TH} text-right`}>Над 20</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {B2B_OBUCHENIE.map((r) => (
                <tr key={r.format}>
                  <td className={`${TD} font-semibold`}>{r.format}</td>
                  {r.ceni.map((c, i) => (
                    <td key={B2B_OBUCHENIE_HORA[i]} className={`${TD} text-right tabular-nums`}>
                      <b>{chislo(c)} €</b>
                      <br />
                      <span className="text-[11px] text-[var(--color-text-tertiary)]">{chislo(sDds(c))}</span>
                    </td>
                  ))}
                  <td className={`${TD} text-right tabular-nums text-xs`}>+{r.naChovek} € на човек</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
