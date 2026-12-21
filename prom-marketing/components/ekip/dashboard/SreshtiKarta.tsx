import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import type { DashSreshti } from "@/lib/team/dashboard-types";
import { EK_CARD } from "@/components/ekip/ui";
import { num, pct } from "./format";
import { SecHead, Swatch, Tip } from "./Tip";
import { ChisloLink } from "@/components/ekip/ChisloLink";
import type { SpisakMetrika } from "@/lib/team/spisak-metriki";
import { sl, type SpQ } from "./spisak-link";

function sreshtiDuma(n: number): string {
  return n === 1 ? "среща" : "срещи";
}

/** „Срещите в периода“ — show-up горе, една разделена лента и легенда с числата. */
export function SreshtiKarta({ s, bezIzhodHref, sq }: { s: DashSreshti; bezIzhodHref: string; sq?: SpQ }) {
  const segs = [
    { key: "provedeni", m: "provedeni" as SpisakMetrika, label: "Дошли", value: s.provedeni, color: "var(--tb-good)" },
    { key: "neDoshli", m: "nedoshli" as SpisakMetrika, label: "Не дошли", value: s.neDoshli, color: "var(--tb-crit)" },
    { key: "bezIzhod", m: "bezizhod" as SpisakMetrika, label: "Без отбелязан изход", value: s.bezIzhod, color: "var(--tb-warn)" },
    { key: "predstoyat", m: "predstoyat" as SpisakMetrika, label: "Предстоят", value: s.predstoyat, color: "var(--tb-neutral)" },
  ];
  const shown = segs.filter((x) => x.value > 0);
  const total = s.poGrafik;
  const sum = segs.reduce((a, x) => a + x.value, 0);
  const yasni = s.provedeni + s.neDoshli;
  const pp = s.showRate !== null && s.showRatePredi !== null ? Math.round(s.showRate - s.showRatePredi) : null;
  const summary = `${num(total)} срещи по график: ${segs.map((x) => `${x.label.toLowerCase()} ${num(x.value)}`).join(", ")}. Show-up ${pct(s.showRate)}.`;

  return (
    <section className={EK_CARD}>
      <SecHead title="Срещите в периода" sub="Срещите с час в периода, без отменените." />
      {total === 0 ? (
        <p className="py-6 text-center text-sm text-[var(--color-text-secondary)]">Няма срещи с час в този период.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="text-[30px] font-semibold leading-none tabular-nums text-[var(--color-text-primary)]">
              <ChisloLink href={sl(sq, "showup")} title="Show-up · дошли и не дошли">
                {pct(s.showRate)}
              </ChisloLink>
            </p>
            <p className="text-[13px] text-[var(--color-text-secondary)]">
              Show-up · {num(s.provedeni)} дошли от {num(yasni)} с ясен изход ·{" "}
              <ChisloLink href={sl(sq, "pografik")} title="Срещите по график" hint={false}>
                {num(total)} по график
              </ChisloLink>
            </p>
          </div>
          <p className="mt-1 text-[13px] text-[var(--color-text-tertiary)]">
            {pp === null
              ? "Няма с какво да се сравни."
              : pp === 0
                ? `Без промяна спрямо преди (${pct(s.showRatePredi)}).`
                : `${pp > 0 ? "+" : "−"}${Math.abs(pp)} п.п. спрямо преди (${pct(s.showRatePredi)}).`}
          </p>

          <div role="img" aria-label={summary} className="mt-4 flex h-3.5 w-full rounded-[4px] bg-[var(--tb-track)]">
            {shown.map((x, i) => (
              <span
                key={x.key}
                title={`${x.label}: ${num(x.value)}`}
                className="group relative block h-full"
                style={{
                  width: `${(x.value / Math.max(sum, 1)) * 100}%`,
                  minWidth: 2,
                  background: x.color,
                  borderLeft: i > 0 ? "2px solid var(--tb-gap)" : undefined,
                  borderTopLeftRadius: i === 0 ? 4 : 0,
                  borderBottomLeftRadius: i === 0 ? 4 : 0,
                  borderTopRightRadius: i === shown.length - 1 ? 4 : 0,
                  borderBottomRightRadius: i === shown.length - 1 ? 4 : 0,
                }}
              >
                <Tip align={i === 0 ? "left" : i === shown.length - 1 ? "right" : "center"}>
                  {x.label}: <span className="font-semibold tabular-nums">{num(x.value)}</span> от {num(total)}
                </Tip>
              </span>
            ))}
          </div>

          <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-1.5 text-[13px] sm:grid-cols-2">
            {segs.map((x) => (
              <li key={x.key} className="flex items-center gap-2">
                <Swatch color={x.color} />
                <span className="text-[var(--color-text-secondary)]">{x.label}</span>
                <span className="ml-auto font-semibold tabular-nums text-[var(--color-text-primary)]">
                  <ChisloLink href={sl(sq, x.m)} title={x.label} hint={false}>
                    {num(x.value)}
                  </ChisloLink>
                </span>
              </li>
            ))}
          </ul>
          <ul className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1.5 border-t border-white/5 pt-2 text-[13px] sm:grid-cols-2">
            <li className="flex items-center gap-2">
              <span aria-hidden className="inline-block size-2.5 shrink-0" />
              <span className="text-[var(--color-text-tertiary)]">Отменени (извън лентата)</span>
              <span className="ml-auto tabular-nums text-[var(--color-text-secondary)]">
                <ChisloLink href={sl(sq, "otmeneni")} title="Отменени" hint={false}>
                  {num(s.otmeneni)}
                </ChisloLink>
              </span>
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden className="inline-block size-2.5 shrink-0" />
              <span className="text-[var(--color-text-tertiary)]">Преместени (броят се с новия час)</span>
              <span className="ml-auto tabular-nums text-[var(--color-text-secondary)]">
                <ChisloLink href={sl(sq, "premesteni")} title="Преместени" hint={false}>
                  {num(s.premesteni)}
                </ChisloLink>
              </span>
            </li>
          </ul>

          {s.bezIzhod > 0 && (
            <Link href={bezIzhodHref} className="mt-4 flex w-full items-center gap-2 rounded-lg border border-amber-400/45 bg-amber-400/10 px-3 py-2 text-[13px] font-semibold text-amber-200 hover:bg-amber-400/15">
              <AlertTriangle aria-hidden className="size-4 shrink-0" />
              <span>
                {num(s.bezIzhod)} {sreshtiDuma(s.bezIzhod)} {s.bezIzhod === 1 ? "чака" : "чакат"} да отбележиш как {s.bezIzhod === 1 ? "е минала" : "са минали"}
              </span>
              <span aria-hidden className="ml-auto">
                →
              </span>
            </Link>
          )}
        </>
      )}
    </section>
  );
}
