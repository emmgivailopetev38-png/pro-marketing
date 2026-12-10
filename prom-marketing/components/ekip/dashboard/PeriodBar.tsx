import Link from "next/link";
import { DASH_PERIODI, DASH_PERIOD_LABEL, type Dashboard } from "@/lib/team/dashboard-types";
import { dashHref } from "./format";
import { KtoSelect } from "./KtoSelect";

export interface DashParams {
  p?: string;
  ot?: string;
  do?: string;
  kto?: string;
  gr?: string;
}

const PILL = "inline-flex h-8 items-center rounded-full px-3 text-[13px] font-medium whitespace-nowrap";
const PILL_ON = `${PILL} bg-[var(--color-accent-cyan)] text-[var(--color-bg-void)]`;
const PILL_OFF = `${PILL} border border-white/10 text-[var(--color-text-secondary)] hover:bg-white/[0.04] hover:text-[var(--color-text-primary)]`;

/** Периодът (готовите бутони + свой период) и изборът на човек. */
export function PeriodBar({ data, basePath, params }: { data: Dashboard; basePath: string; params: DashParams }) {
  const kto = data.kto?.key ?? params.kto;
  const izbor = data.period.key === "izbor";
  return (
    <div className="flex flex-col gap-3">
      <nav aria-label="Период" className="-mx-4 overflow-x-auto px-4">
        <ul className="flex w-max gap-2">
          {DASH_PERIODI.map((key) => {
            const on = data.period.key === key;
            return (
              <li key={key}>
                <Link href={dashHref(basePath, { p: key, kto })} aria-current={on ? "page" : undefined} className={on ? PILL_ON : PILL_OFF}>
                  {DASH_PERIOD_LABEL[key]}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <form method="get" action={basePath} className="flex flex-wrap items-center gap-2" aria-label="Свой период">
          <input type="hidden" name="p" value="izbor" />
          {kto && <input type="hidden" name="kto" value={kto} />}
          {params.gr && <input type="hidden" name="gr" value={params.gr} />}
          <span className={`text-[13px] ${izbor ? "font-medium text-[var(--color-accent-cyan)]" : "text-[var(--color-text-secondary)]"}`}>Свой период</span>
          <label className="sr-only" htmlFor="tablo-ot">
            От
          </label>
          <input
            id="tablo-ot"
            type="date"
            name="ot"
            required
            defaultValue={data.period.sega.otDen}
            className="h-9 rounded-lg border border-white/10 bg-black/30 px-2 text-sm tabular-nums text-[var(--color-text-primary)]"
          />
          <span aria-hidden className="text-[var(--color-text-tertiary)]">
            –
          </span>
          <label className="sr-only" htmlFor="tablo-do">
            До
          </label>
          <input
            id="tablo-do"
            type="date"
            name="do"
            required
            defaultValue={data.period.sega.doDen}
            className="h-9 rounded-lg border border-white/10 bg-black/30 px-2 text-sm tabular-nums text-[var(--color-text-primary)]"
          />
          <button type="submit" className="h-9 rounded-lg border border-white/10 px-3 text-sm font-medium text-[var(--color-text-primary)] hover:bg-white/[0.04]">
            Покажи
          </button>
        </form>
        <KtoSelect
          basePath={basePath}
          hora={data.hora}
          kto={data.kto?.key ?? null}
          keep={izbor ? { p: "izbor", ot: data.period.sega.otDen, do: data.period.sega.doDen, gr: params.gr } : { p: params.p ?? data.period.key, gr: params.gr }}
        />
      </div>
    </div>
  );
}
