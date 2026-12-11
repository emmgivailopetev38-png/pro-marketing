import type { DashChovek, DashCloserRed } from "@/lib/team/dashboard-types";
import { EK_CARD, EK_EMPTY, ekBadge } from "@/components/ekip/ui";
import { TB, eur, num, pct } from "./format";
import type { DashParams } from "./PeriodBar";
import { ShowMeter } from "./ShowTablici";
import { SecHead } from "./Tip";
import { ChovekCell, OtchetLink, ROW_HL, redHref } from "./EodSetteri";

/** „Дневен отчет · срещи (EOD)“ — по човек, който води срещи, с ред „Общо“. */
export function EodCloseri({
  closeri,
  obshto,
  kto,
  imaPari,
  basePath,
  params,
  otchetHref,
}: {
  closeri: DashCloserRed[];
  obshto: Omit<DashCloserRed, "chovek"> | null;
  kto: DashChovek | null;
  imaPari: boolean;
  basePath?: string;
  params?: DashParams;
  /** линкът към „Отчет EOD“ — само за който вижда модула (11.12.2026) */
  otchetHref?: string | null;
}) {
  const cols = ["Срещи", "Дошли", "Не дошли", "Show-up", "Без изход", "Предстоят", "Отменени", "DQ", "Оферти", "Сделки", "Затваряне", ...(imaPari ? ["Стойност"] : [])];
  const cells = (r: Omit<DashCloserRed, "chovek">) => [
    num(r.poGrafik),
    num(r.provedeni),
    num(r.neDoshli),
    <ShowMeter key="showup" v={r.showRate} />,
    r.bezIzhod > 0 ? (
      <span className={ekBadge("amber")} title="Часът е минал, а никой не е отбелязал как е минала срещата">
        ⚠️ {num(r.bezIzhod)}
      </span>
    ) : (
      num(0)
    ),
    num(r.predstoyat),
    num(r.otmeneni),
    num(r.dq),
    num(r.oferti),
    num(r.sdelki),
    pct(r.closeRate),
    ...(imaPari ? [eur(r.stoinost)] : []),
  ];
  return (
    <section className={EK_CARD}>
      <SecHead title="Дневен отчет · срещи (EOD)" sub="Срещите по час в периода; офертите и сделките — по датата им. Затваряне = сделки ÷ дошли.">
        {otchetHref && <OtchetLink href={otchetHref} />}
      </SecHead>
      {closeri.length === 0 ? (
        <div className={EK_EMPTY}>Няма срещи в този период.</div>
      ) : (
        <div className={`${TB.wrap} -mx-4 px-4`}>
          <table className={`${TB.table} ${imaPari ? "min-w-[60rem]" : "min-w-[54rem]"}`}>
            <thead>
              <tr className="border-b border-white/10">
                <th scope="col" className={TB.thFirst}>
                  Човек
                </th>
                {cols.map((c) => (
                  <th key={c} scope="col" className={TB.th}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {closeri.map((r) => {
                const hl = kto?.key === r.chovek.key;
                return (
                  <tr key={r.chovek.key} className={hl ? ROW_HL : "hover:bg-white/[0.04]"}>
                    <ChovekCell c={r.chovek} highlight={hl} href={redHref(basePath, params, r.chovek.key, hl)} />
                    {cells(r).map((v, i) => (
                      <td key={cols[i]} className={TB.td}>
                        {v}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
            {obshto && (
              <tfoot>
                <tr className="border-t border-white/10 font-semibold">
                  <th scope="row" className={TB.tdFirst}>
                    Общо
                  </th>
                  {cells(obshto).map((v, i) => (
                    <td key={cols[i]} className={TB.td}>
                      {v}
                    </td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </section>
  );
}
