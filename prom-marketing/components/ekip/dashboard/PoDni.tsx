import Link from "next/link";
import type { DashDenRed, DashGrupirane, DashPeriod } from "@/lib/team/dashboard-types";
import { ChisloLink } from "@/components/ekip/ChisloLink";
import { dniNaReda, pokritieNaDni, type SpisakFiltri, type SpisakMetrika } from "@/lib/team/spisak-metriki";
import { sl, type SpQ } from "./spisak-link";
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
function N({ v, href, title }: { v: number; href?: string | null; title?: string }) {
  if (v === 0) return <span className="text-[var(--color-text-tertiary)]">0</span>;
  return (
    <ChisloLink href={href} title={title} hint={false}>
      {num(v)}
    </ChisloLink>
  );
}

/** Линкът зад клетка: редът става „Свой период“ ?ot=&do= със същия човек. */
type Lnk = (m: SpisakMetrika, extra?: Partial<SpisakFiltri>) => string | null;

type Sbor = Omit<DashDenRed, "key" | "label">;

const COLS: { key: keyof Sbor; label: string; m: SpisakMetrika }[] = [
  { key: "nabirania", label: "Набирания", m: "nabirania" },
  { key: "vdignali", label: "Вдигнали", m: "vdignali" },
  { key: "razgovori", label: "Разговори", m: "razgovori" },
  { key: "zapisani", label: "Записани", m: "zapisani" },
  { key: "poGrafik", label: "Срещи", m: "pografik" },
  { key: "provedeni", label: "Дошли", m: "provedeni" },
  { key: "neDoshli", label: "Не дошли", m: "nedoshli" },
  { key: "sdelki", label: "Сделки", m: "sdelki" },
];

function Liidove({ r, h, ime }: { r: Sbor; h: Lnk; ime: string }) {
  return (
    <>
      <N v={r.liidove} href={h("liidove")} title={`Нови лийдове · ${ime}`} />
      {(r.liidoveB2b > 0 || r.liidovePrograma > 0) && (
        <span className="block text-[11px] font-normal text-[var(--color-text-tertiary)]">
          {r.liidoveB2b > 0 && (
            <ChisloLink href={h("liidove", { produkt: "ai_avtomatizacii" })} title={`🏢 лийдове · ${ime}`} hint={false}>
              🏢 {num(r.liidoveB2b)}
            </ChisloLink>
          )}
          {r.liidoveB2b > 0 && r.liidovePrograma > 0 && " · "}
          {r.liidovePrograma > 0 && (
            <ChisloLink href={h("liidove", { produkt: "programa" })} title={`🎓 лийдове · ${ime}`} hint={false}>
              🎓 {num(r.liidovePrograma)}
            </ChisloLink>
          )}
        </span>
      )}
    </>
  );
}

/** „По дни“ — превключвател ден/седмица/месец и таблица, най-новото горе, „Общо“ най-отгоре. */
export function PoDni({
  dni,
  obshto,
  grupirane,
  basePath,
  params,
  obhvat,
  sq,
  period,
}: {
  dni: DashDenRed[];
  obshto: Sbor;
  grupirane: DashGrupirane;
  basePath: string;
  params: DashParams;
  obhvat?: string;
  /** за „→ виж кои са“: човекът; периодът идва от реда */
  sq?: SpQ;
  period?: DashPeriod;
}) {
  const PO: Record<DashGrupirane, string> = { den: "По дни", sedmica: "По седмици", mesec: "По месеци" };
  const pokr = period ? pokritieNaDni(period) : null;
  const lnk = (ot: string, doD: string): Lnk => (m, extra = {}) => (sq && pokr ? sl({ ot, do: doD, kto: sq.kto }, m, extra) : null);
  const hObshto: Lnk = pokr ? lnk(pokr.ot, pokr.do) : () => null;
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
                  <Liidove r={obshto} h={hObshto} ime="общо" />
                </td>
                {COLS.map((c) => (
                  <td key={c.key} className={`${TB.td} align-top`}>
                    <N v={obshto[c.key]} href={hObshto(c.m)} title={`${c.label} · общо`} />
                  </td>
                ))}
              </tr>
              {dni.map((r) => {
                const dn = pokr ? dniNaReda(r.key, grupirane, pokr) : null;
                const h: Lnk = dn ? lnk(dn.ot, dn.do) : () => null;
                return (
                  <tr key={r.key} className="hover:bg-white/[0.04]">
                    <th scope="row" className={`${TB.tdFirst} align-top font-normal text-[var(--color-text-primary)]`}>
                      {r.label}
                    </th>
                    <td className={`${TB.td} align-top`}>
                      <Liidove r={r} h={h} ime={r.label} />
                    </td>
                    {COLS.map((c) => (
                      <td key={c.key} className={`${TB.td} align-top`}>
                        <N v={r[c.key]} href={h(c.m)} title={`${c.label} · ${r.label}`} />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
