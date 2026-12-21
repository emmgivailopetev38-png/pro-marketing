import Link from "next/link";
import type { DashChovek, DashShowRed } from "@/lib/team/dashboard-types";
import { EK_CARD, EK_EMPTY } from "@/components/ekip/ui";
import { TB, ktoHref, num, pct, showupBoya } from "./format";
import type { DashParams } from "./PeriodBar";
import { SecHead } from "./Tip";
import { ChisloLink } from "@/components/ekip/ChisloLink";
import type { SpisakFiltri, SpisakMetrika } from "@/lib/team/spisak-metriki";
import { sl, type SpQ } from "./spisak-link";

/** Процент + лента в цвета на състоянието (зелено ≥ 60 %, жълто 40–59 %, червено < 40 %). */
export function ShowMeter({ v }: { v: number | null }) {
  if (v === null) return <span className="text-[var(--color-text-tertiary)]">—</span>;
  return (
    <span className="inline-flex items-center justify-end gap-2">
      <span className="font-semibold tabular-nums text-[var(--color-text-primary)]">{pct(v)}</span>
      <span aria-hidden className="block h-1.5 w-16 rounded-[4px] bg-[var(--tb-track)]">
        <span className="block h-full rounded-[4px]" style={{ width: `${Math.max(0, Math.min(100, v))}%`, background: showupBoya(v) }} />
      </span>
    </span>
  );
}

/** Нулата е бледа, за да изпъкват редовете с работа. */
function N({ v, href, title }: { v: number; href?: string | null; title?: string }) {
  if (v === 0) return <span className="text-[var(--color-text-tertiary)]">0</span>;
  return (
    <ChisloLink href={href} title={title} hint={false}>
      {num(v)}
    </ChisloLink>
  );
}

const COLS = ["Срещи", "Дошли", "Не дошли", "Без изход", "Предстоят", "Show-up"];

/**
 * „Идват ли на срещите“ — една таблица с три групи (произход · кой е записал · продукт).
 * Една таблица, не три една до друга: колоните са подравнени и се сравнява с един поглед
 * (уебинар срещу реклама срещу записали се сами — въпросът от оперативката на 10.12.2026).
 */
export function ShowTablici({
  poProizhod,
  poZapisvane,
  poProdukt,
  hora,
  basePath,
  params,
  sq,
}: {
  poProizhod: DashShowRed[];
  poZapisvane: DashShowRed[];
  poProdukt: DashShowRed[];
  hora?: DashChovek[];
  basePath?: string;
  params?: DashParams;
  /** периодът и човекът на таблото — за линковете „→ виж кои са“ */
  sq?: SpQ;
}) {
  const grupi: Array<{ title: string; rows: DashShowRed[]; chovek: boolean; filtar: (k: string) => Partial<SpisakFiltri> }> = [
    { title: "По произход на лийда", rows: poProizhod, chovek: false, filtar: (k: string) => ({ proizhod: k as SpisakFiltri["proizhod"] }) },
    { title: "По това кой е записал срещата", rows: poZapisvane, chovek: true, filtar: (k: string) => ({ zapisal: k }) },
    { title: "По продукт", rows: poProdukt, chovek: false, filtar: (k: string) => ({ produkt: k }) },
  ].filter((g) => g.rows.length > 0);
  return (
    <section className={EK_CARD}>
      <SecHead title="Идват ли на срещите" sub="Срещи с час в периода, без отменените. Show-up = дошли ÷ (дошли + не дошли); лентата: зелена от 60 %, жълта 40–59 %, червена под 40 %." />
      {grupi.length === 0 ? (
        <div className={EK_EMPTY}>Няма срещи с час в този период.</div>
      ) : (
        <div className={`${TB.wrap} -mx-4 px-4`}>
          <table className={`${TB.table} min-w-[40rem]`}>
            <thead>
              <tr className="border-b border-white/10">
                <th scope="col" className={TB.thFirst}>
                  <span className="sr-only">Група</span>
                </th>
                {COLS.map((c) => (
                  <th key={c} scope="col" className={TB.th}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            {grupi.map((g) => (
              <tbody key={g.title} className="divide-y divide-white/5">
                <tr>
                  <th scope="colgroup" colSpan={COLS.length + 1} className="px-2.5 pb-1.5 pt-4 text-left text-xs font-semibold text-[var(--color-text-secondary)]">
                    {g.title}
                  </th>
                </tr>
                {g.rows.map((r) => {
                  const link = g.chovek && basePath && params && hora?.some((h) => h.key === r.key) ? ktoHref(basePath, params, r.key) : null;
                  const h = (m: SpisakMetrika) => sl(sq, m, g.filtar(r.key));
                  return (
                    <tr key={r.key} className="hover:bg-white/[0.04]">
                      <th scope="row" className={`${TB.tdFirst} max-w-[16rem] truncate font-normal text-[var(--color-text-primary)]`} title={r.label}>
                        {link ? (
                          <Link href={link} title={`Цялото табло само за ${r.label}`} className="underline-offset-2 hover:underline">
                            {r.label}
                          </Link>
                        ) : (
                          r.label
                        )}
                      </th>
                      <td className={TB.td}>
                        <N v={r.sreshti} href={h("pografik")} title={`${r.label} · срещи`} />
                      </td>
                      <td className={TB.td}>
                        <N v={r.provedeni} href={h("provedeni")} title={`${r.label} · дошли`} />
                      </td>
                      <td className={TB.td}>
                        <N v={r.neDoshli} href={h("nedoshli")} title={`${r.label} · не дошли`} />
                      </td>
                      <td className={TB.td}>
                        <N v={r.bezIzhod} href={h("bezizhod")} title={`${r.label} · без изход`} />
                      </td>
                      <td className={TB.td}>
                        <N v={r.predstoyat} href={h("predstoyat")} title={`${r.label} · предстоят`} />
                      </td>
                      <td className={TB.td}>
                        {r.showRate !== null ? (
                          <ChisloLink href={h("showup")} title={`${r.label} · show-up`} hint={false}>
                            <ShowMeter v={r.showRate} />
                          </ChisloLink>
                        ) : (
                          <ShowMeter v={r.showRate} />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            ))}
          </table>
        </div>
      )}
    </section>
  );
}
