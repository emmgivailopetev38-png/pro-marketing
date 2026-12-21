import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { OtchetMesec, OtchetSedmica } from "@/lib/team/otchet-rules";
import { ekBadge } from "@/components/ekip/ui";
import { num } from "@/components/ekip/dashboard/format";
import { lnk, chip, type OtchetNav } from "./nav";
import { ChisloLink } from "@/components/ekip/ChisloLink";

/** Едно число „От CRM-а“: голямо число и името му отдолу. С `href` числото води към редовете зад него. */
export function Plochka({ label, value, sub, href }: { label: string; value: string; sub?: React.ReactNode; href?: string | null }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
      <p className="text-2xl font-bold tabular-nums leading-tight text-[var(--color-text-primary)]">
        <ChisloLink href={href} title={label}>
          {value}
        </ChisloLink>
      </p>
      <p className="mt-0.5 text-[13px] text-[var(--color-text-secondary)]">{label}</p>
      {sub && <p className="mt-0.5 text-xs text-[var(--color-text-tertiary)]">{sub}</p>}
    </div>
  );
}

/** „⚠️ N без изход“ — срещите с минал час, на които никой не е отбелязал как са минали (те свалят show-up-а). */
export function BezIzhod({ n, href }: { n: number; href: string }) {
  if (n <= 0) return null;
  return (
    <Link href={href} className={`${ekBadge("amber")} min-h-8 hover:underline`} title="Часът е минал, а никой не е отбелязал как е минала срещата. Отбележи я в календара.">
      ⚠️ {num(n)} без изход
    </Link>
  );
}

const STRELKA = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-white/10 text-[var(--color-text-secondary)] hover:bg-white/[0.04] lg:min-h-9 lg:min-w-9";
const STRELKA_OFF = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-white/5 text-[var(--color-text-tertiary)] opacity-40 lg:min-h-9 lg:min-w-9";

/** ◀ седмица ▶ · „Тази седмица“. */
export function SedmicaBar({ s, nav, vid }: { s: OtchetSedmica; nav: OtchetNav; vid: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link href={lnk(nav, { vid, s: s.predishna })} className={STRELKA} aria-label="Предишната седмица">
        <ChevronLeft className="h-4 w-4" aria-hidden />
      </Link>
      <span className="min-w-[8.5rem] text-center text-sm font-semibold tabular-nums text-[var(--color-text-primary)]">{s.label}</span>
      {s.sledvashta ? (
        <Link href={lnk(nav, { vid, s: s.sledvashta })} className={STRELKA} aria-label="Следващата седмица">
          <ChevronRight className="h-4 w-4" aria-hidden />
        </Link>
      ) : (
        <span className={STRELKA_OFF} aria-hidden>
          <ChevronRight className="h-4 w-4" />
        </span>
      )}
      {!s.tazi && (
        <Link href={lnk(nav, { vid })} className={chip(false)}>
          Тази седмица
        </Link>
      )}
    </div>
  );
}

/** ◀ месец ▶ · „Този месец“. */
export function MesecBar({ m, nav }: { m: OtchetMesec; nav: OtchetNav }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link href={lnk(nav, { vid: "mesec", m: m.predishen })} className={STRELKA} aria-label="Предишният месец">
        <ChevronLeft className="h-4 w-4" aria-hidden />
      </Link>
      <span className="min-w-[8.5rem] text-center text-sm font-semibold capitalize text-[var(--color-text-primary)]">{m.label}</span>
      {m.sledvasht ? (
        <Link href={lnk(nav, { vid: "mesec", m: m.sledvasht })} className={STRELKA} aria-label="Следващият месец">
          <ChevronRight className="h-4 w-4" aria-hidden />
        </Link>
      ) : (
        <span className={STRELKA_OFF} aria-hidden>
          <ChevronRight className="h-4 w-4" />
        </span>
      )}
      {!m.tozi && (
        <Link href={lnk(nav, { vid: "mesec" })} className={chip(false)}>
          Този месец
        </Link>
      )}
    </div>
  );
}
