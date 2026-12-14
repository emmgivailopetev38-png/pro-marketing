import type { DashChovek, DashCloserRed } from "@/lib/team/dashboard-types";
import { EK_CARD, EK_EMPTY, ekBadge } from "@/components/ekip/ui";
import { TB, eur, num, pct } from "./format";
import type { DashParams } from "./PeriodBar";
import { ShowMeter } from "./ShowTablici";
import { SecHead } from "./Tip";
import { ChovekCell, OtchetLink, ROW_HL, redHref } from "./EodSetteri";
import { ChisloLink } from "@/components/ekip/ChisloLink";
import type { SpisakMetrika } from "@/lib/team/spisak-metriki";
import { sl, type SpQ } from "./spisak-link";

/** „Дневен отчет · срещи (EOD)“ — по човек, който води срещи, с ред „Общо“. */
export function EodCloseri({
  closeri,
  obshto,
  kto,
  imaPari,
  basePath,
  params,
  otchetHref,
  sq,
}: {
  closeri: DashCloserRed[];
  obshto: Omit<DashCloserRed, "chovek"> | null;
  kto: DashChovek | null;
  imaPari: boolean;
  basePath?: string;
  params?: DashParams;
  /** линкът към „Отчет EOD“ — само за който вижда модула (11.12.2026) */
  otchetHref?: string | null;
  /** периодът на таблото — за „→ виж кои са“ (редовете са винаги целият екип, без ?kto=) */
  sq?: SpQ;
}) {
  const cols = ["Срещи", "Дошли", "Не дошли", "Show-up", "Без изход", "Предстоят", "Отменени", "DQ", "Оферти", "Сделки", "Затваряне", ...(imaPari ? ["Стойност"] : [])];
  const cells = (r: Omit<DashCloserRed, "chovek">, key: string | null, ime: string) => {
    // Редът на човека → срещите, които ВОДИ (и неговите оферти/сделки); „Общо“ → целият екип.
    const h = (m: SpisakMetrika) => sl(sq, m, key ? { vodi: key } : {}, true);
    const L = (m: SpisakMetrika, v: React.ReactNode, t: string) => (
      <ChisloLink href={h(m)} title={`${t} · ${ime}`} hint={false}>
        {v}
      </ChisloLink>
    );
    return [
      L("pografik", num(r.poGrafik), "Срещи"),
      L("provedeni", num(r.provedeni), "Дошли"),
      L("nedoshli", num(r.neDoshli), "Не дошли"),
      r.showRate !== null ? L("showup", <ShowMeter key="showup" v={r.showRate} />, "Show-up") : <ShowMeter key="showup" v={r.showRate} />,
      r.bezIzhod > 0 ? (
        L(
          "bezizhod",
          <span className={ekBadge("amber")} title="Часът е минал, а никой не е отбелязал как е минала срещата">
            ⚠️ {num(r.bezIzhod)}
          </span>,
          "Без изход"
        )
      ) : (
        num(0)
      ),
      L("predstoyat", num(r.predstoyat), "Предстоят"),
      L("otmeneni", num(r.otmeneni), "Отменени"),
      L("dq", num(r.dq), "DQ на срещата"),
      L("oferti", num(r.oferti), "Оферти"),
      L("sdelki", num(r.sdelki), "Сделки"),
      r.closeRate !== null ? L("closerate", pct(r.closeRate), "Затваряне") : pct(r.closeRate),
      ...(imaPari ? [r.stoinost !== null ? L("sdelki", eur(r.stoinost), "Стойност · сделките") : eur(r.stoinost)] : []),
    ];
  };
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
                    {cells(r, r.chovek.key, r.chovek.name).map((v, i) => (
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
                  {cells(obshto, null, "Общо").map((v, i) => (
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
