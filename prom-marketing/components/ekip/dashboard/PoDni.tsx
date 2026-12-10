import Link from "next/link";
import type { DashDenRed, DashGrupirane } from "@/lib/team/dashboard-types";
import { EK_CARD, EK_EMPTY } from "@/components/ekip/ui";
import { TB, dashHref, num } from "./format";
import { SecHead } from "./Tip";
import type { DashParams } from "./PeriodBar";

const GR: { key: DashGrupirane; label: string }[] = [
  { key: "den", label: "Ден" },
  { key: "sedmica", label: "Седмица" },
  { key: "mesec", label: "Месец" },
];

/** Нулата е бледа, за да изпъкват редовете с работа. */
function N({ v }: { v: number }) {
  return v === 0 ? <span className="text-[var(--color-text-tertiary)]">0</span> : <>{num(v)}</>;
}

type Sbor = Omit<DashDenRed, "key" | "label">;

const COLS: { key: keyof Sbor; label: string }[] = [
  { key: "nabirania", label: "Набирания" },
  { key: "vdignali", label: "Вдигнали" },
  { key: "razgovori", label: "Разговори" },
  { key: "zapisani", label: "Записани" },
  { key: "poGrafik", label: "Срещи" },
  { key: "provedeni", label: "Дошли" },
  { key: "neDoshli", label: "Не дошли" },
  { key: "sdelki", label: "Сделки" },
];

function Liidove({ r }: { r: Sbor }) {
  const parts = [r.liidoveB2b > 0 ? `🏢 ${num(r.liidoveB2b)}` : null, r.liidovePrograma > 0 ? `🎓 ${num(r.liidovePrograma)}` : null].filter(Boolean);
  return (
    <>
      <N v={r.liidove} />
      {parts.length > 0 && <span className="block text-[11px] font-normal text-[var(--color-text-tertiary)]">{parts.join(" · ")}</span>}
    </>
  );
}

/** „По дни“ — превключвател ден/седмица/месец и таблица, най-новото горе, „Общо“ най-отгоре. */
export function PoDni({ dni, obshto, grupirane, basePath, params, obhvat }: { dni: DashDenRed[]; obshto: Sbor; grupirane: DashGrupirane; basePath: string; params: DashParams; obhvat?: string }) {
  const PO: Record<DashGrupirane, string> = { den: "По дни", sedmica: "По седмици", mesec: "По месеци" };
  return (
    <section className={EK_CARD}>
      <SecHead title={PO[grupirane]} sub={`${obhvat ? `${obhvat} · ` : ""}Срещите са по часа им, всичко друго — по деня, в който е станало. Най-новото е най-горе.`}>
        <nav aria-label="Групиране" className="flex rounded-full border border-white/10 p-0.5">
          {GR.map((g) => {
            const on = g.key === grupirane;
            return (
              <Link
                key={g.key}
                href={dashHref(basePath, { p: params.p, ot: params.ot, do: params.do, kto: params.kto, gr: g.key })}
                aria-current={on ? "page" : undefined}
                className={`rounded-full px-3 py-1 text-[13px] font-medium ${on ? "bg-[var(--color-accent-cyan)] text-[var(--color-bg-void)]" : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"}`}
              >
                {g.label}
              </Link>
            );
          })}
        </nav>
      </SecHead>
      {dni.length === 0 ? (
        <div className={EK_EMPTY}>Няма данни за този период.</div>
      ) : (
        <div className={`${TB.wrap} -mx-4 px-4`}>
          <table className={`${TB.table} min-w-[46rem]`}>
            <thead>
              <tr className="border-b border-white/10">
                <th scope="col" className={TB.thFirst}>
                  Период
                </th>
                <th scope="col" className={TB.th}>
                  Нови лийдове
                </th>
                {COLS.map((c) => (
                  <th key={c.key} scope="col" className={TB.th}>
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              <tr className="border-b border-white/10 font-semibold">
                <th scope="row" className={TB.tdFirst}>
                  Общо
                </th>
                <td className={`${TB.td} align-top`}>
                  <Liidove r={obshto} />
                </td>
                {COLS.map((c) => (
                  <td key={c.key} className={`${TB.td} align-top`}>
                    <N v={obshto[c.key]} />
                  </td>
                ))}
              </tr>
              {dni.map((r) => (
                <tr key={r.key} className="hover:bg-white/[0.04]">
                  <th scope="row" className={`${TB.tdFirst} align-top font-normal text-[var(--color-text-primary)]`}>
                    {r.label}
                  </th>
                  <td className={`${TB.td} align-top`}>
                    <Liidove r={r} />
                  </td>
                  {COLS.map((c) => (
                    <td key={c.key} className={`${TB.td} align-top`}>
                      <N v={r[c.key]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
