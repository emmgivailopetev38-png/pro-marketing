"use client";

import { useState } from "react";
import type { DashDenRed, DashGrupirane } from "@/lib/team/dashboard-types";
import { EK_CARD } from "@/components/ekip/ui";
import { num } from "./format";
import { SecHead, Swatch } from "./Tip";

const H = 180; // височината на полето с колоните, px

const SERII = [
  { key: "liidoveB2b", label: "🏢 AI автоматизации", color: "var(--tb-s1)" },
  { key: "liidovePrograma", label: "🎓 Програма", color: "var(--tb-s2)" },
  { key: "liidoveDrugi", label: "Друго", color: "var(--tb-neutral)" },
] as const;

/** Кръгъл горен край на оста: 3 равни стъпки по 1 · 2 · 2,5 · 5 × 10ⁿ. */
function niceStep(max: number): number {
  const raw = Math.max(max, 1) / 3;
  const p = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 2, 2.5, 5, 10]) {
    const step = m * p;
    if (step >= raw && (step >= 1 || p < 1)) return step < 1 ? 1 : step;
  }
  return 10 * p;
}

/** „Нови лийдове по дни“ — колони на купчина, най-старото вляво. */
const PO: Record<DashGrupirane, string> = { den: "по дни", sedmica: "по седмици", mesec: "по месеци" };

export function LiidoveGrafika({ dni, grupirane = "den", obhvat }: { dni: DashDenRed[]; grupirane?: DashGrupirane; obhvat?: string }) {
  const zaglavie = `Нови лийдове ${PO[grupirane]}`;
  const [act, setAct] = useState<number | null>(null);
  const rows = [...dni].reverse();
  const n = rows.length;
  const tot = (r: DashDenRed) => r.liidoveB2b + r.liidovePrograma + r.liidoveDrugi;
  const max = rows.reduce((m, r) => Math.max(m, tot(r)), 0);
  const prazno = max === 0;

  const step = niceStep(max);
  const top = step * 3;
  const ticks = [step * 3, step * 2, step, 0];
  const k = Math.max(1, Math.ceil(n / 5));
  const showLabel = (i: number) => i === 0 || i === n - 1 || (i % k === 0 && n - 1 - i >= Math.ceil(k / 2));
  const showTotals = n <= 16;
  const vsichko = rows.reduce((a, r) => a + tot(r), 0);
  const summary = `${zaglavie}, общо ${num(vsichko)}: ${rows.map((r) => `${r.label} ${num(tot(r))}`).join(", ")}.`;
  const gapPx = n > 40 ? 1 : n > 20 ? 2 : n > 10 ? 4 : 8;

  return (
    <section className={EK_CARD}>
      <SecHead title={zaglavie} sub={`${obhvat ? `${obhvat} · ` : ""}Колко нови хора са влезли в CRM-а — по продукт.`}>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[var(--color-text-secondary)]" aria-label="Легенда">
          {SERII.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <Swatch color={s.color} />
              {s.label}
            </li>
          ))}
        </ul>
      </SecHead>

      {prazno ? (
        <p className="py-10 text-center text-sm text-[var(--color-text-secondary)]">Няма нови лийдове в този период.</p>
      ) : (
        <div role="group" aria-label={summary} className="flex gap-2">
          {/* оста Y */}
          <div aria-hidden className="relative w-8 shrink-0 text-right text-[11px] tabular-nums text-[var(--color-text-tertiary)]" style={{ height: H, marginTop: 18 }}>
            {ticks.map((t) => (
              <span key={t} className="absolute right-0 -translate-y-1/2 leading-none" style={{ top: H - (t / top) * H }}>
                {num(t)}
              </span>
            ))}
          </div>

          <div className="relative min-w-0 flex-1">
            {/* решетката */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0" style={{ top: 18, height: H }}>
              {ticks.map((t) => (
                <span key={t} className={`absolute inset-x-0 border-t ${t === 0 ? "border-white/15" : "border-dashed border-white/[0.07]"}`} style={{ top: H - (t / top) * H }} />
              ))}
            </div>

            {/* колоните */}
            <div className="relative flex items-end" style={{ height: H + 18, gap: gapPx }}>
              {rows.map((r, i) => {
                const t = tot(r);
                const barH = t > 0 ? Math.max(2, (t / top) * H) : 0;
                const segs = SERII.map((s) => ({ ...s, v: r[s.key] })).filter((s) => s.v > 0);
                const label = `${r.label}: общо ${num(t)} — 🏢 ${num(r.liidoveB2b)}, 🎓 ${num(r.liidovePrograma)}, друго ${num(r.liidoveDrugi)}`;
                const align = i < n / 4 ? "left-0" : i > (3 * n) / 4 ? "right-0" : "left-1/2 -translate-x-1/2";
                return (
                  <div
                    key={r.key}
                    tabIndex={0}
                    role="img"
                    aria-label={label}
                    title={label}
                    onMouseEnter={() => setAct(i)}
                    onMouseLeave={() => setAct((a) => (a === i ? null : a))}
                    onFocus={() => setAct(i)}
                    onBlur={() => setAct((a) => (a === i ? null : a))}
                    className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end rounded-[4px] outline-offset-2"
                  >
                    {showTotals && t > 0 && <span className="mb-1 text-[11px] leading-none tabular-nums text-[var(--color-text-secondary)]">{num(t)}</span>}
                    <div
                      className={`flex w-full max-w-10 flex-col-reverse overflow-hidden rounded-t-[4px] transition-opacity motion-reduce:transition-none ${act !== null && act !== i ? "opacity-60" : ""}`}
                      style={{ height: barH }}
                    >
                      {segs.map((s, j) => (
                        <span
                          key={s.key}
                          className="block w-full shrink-0"
                          style={{
                            height: `${(s.v / t) * 100}%`,
                            minHeight: 1,
                            background: s.color,
                            borderTop: j < segs.length - 1 ? "2px solid var(--tb-gap)" : undefined,
                          }}
                        />
                      ))}
                    </div>
                    {act === i && (
                      <div role="tooltip" className={`pointer-events-none absolute z-20 w-max rounded-lg border border-white/10 bg-[var(--tb-gap)] px-3 py-2 text-xs leading-5 text-[var(--color-text-primary)] shadow-lg ${align}`} style={{ bottom: Math.min(barH + 20, H - 40) }}>
                        <p className="font-semibold">{r.label}</p>
                        {SERII.map((s) => (
                          <p key={s.key} className="flex items-center gap-2">
                            <Swatch color={s.color} />
                            <span className="text-[var(--color-text-secondary)]">{s.label}</span>
                            <span className="ml-auto pl-3 font-semibold tabular-nums">{num(r[s.key])}</span>
                          </p>
                        ))}
                        <p className="mt-1 flex border-t border-white/10 pt-1">
                          <span className="text-[var(--color-text-secondary)]">Общо</span>
                          <span className="ml-auto pl-3 font-semibold tabular-nums">{num(t)}</span>
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* оста X */}
            <div aria-hidden className="mt-1.5 flex text-[11px] text-[var(--color-text-tertiary)]" style={{ gap: gapPx }}>
              {rows.map((r, i) => (
                <span
                  key={r.key}
                  className={`relative h-4 min-w-0 flex-1 ${i === 0 ? "text-left" : i === n - 1 ? "text-right" : "text-center"}`}
                >
                  {showLabel(i) && (
                    <span
                      className={`absolute top-0 whitespace-nowrap ${i === 0 ? "left-0" : i === n - 1 ? "right-0" : "left-1/2 -translate-x-1/2"}`}
                    >
                      {r.label}
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
