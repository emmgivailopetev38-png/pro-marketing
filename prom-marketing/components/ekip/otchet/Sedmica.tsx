import { EOD_VID_LABEL, denLabel, type CloserRed, type PopalniliRed, type SedmicaDanni, type SetterRed } from "@/lib/team/otchet-rules";
import { EK_CARD, EK_EMPTY, ekBadge } from "@/components/ekip/ui";
import { TB, eur, num, pct } from "@/components/ekip/dashboard/format";
import { SecHead } from "@/components/ekip/dashboard/Tip";
import { roleLabel } from "@/components/ekip/dashboard/EodSetteri";
import { BezIzhod, SedmicaBar } from "./Chasti";
import { VazrSedmica } from "./Vazrazhenia";
import type { OtchetNav } from "./nav";
import { ChisloLink } from "@/components/ekip/ChisloLink";
import { otchetSpisak, type OtchetSpQ } from "./spisak";

const SBOR = "bg-[var(--color-accent-cyan)]/[0.06] font-semibold";

function ImeKletka({ r, vsichki }: { r: { chovek: SetterRed["chovek"] }; vsichki: string }) {
  return (
    <th scope="row" className={`${TB.tdFirst} font-normal`}>
      {r.chovek ? (
        <span className="flex items-center gap-2">
          <span className="truncate text-[var(--color-text-primary)]">{r.chovek.name}</span>
          <span className={ekBadge("neutral")}>{roleLabel(r.chovek.role)}</span>
        </span>
      ) : (
        <span className="font-semibold text-[var(--color-text-primary)]">{vsichki}</span>
      )}
    </th>
  );
}

/** Таблицата „Сетъри“ на Рей: набирания · свързани · съобщения · записани · booking rate. */
export function SetteriTablica({ redove, obshto, q }: { redove: SetterRed[]; obshto: SetterRed | null; q?: OtchetSpQ }) {
  const cols = ["Набирания", "Свързани", "Съобщения", "Записани", "Booking rate"];
  const qq = q ? { ...q, setteri: redove.map((r) => r.chovek!.key) } : undefined;
  const L = (r: SetterRed, pole: string, v: string, t: string) => (
    <ChisloLink href={otchetSpisak(qq, "setter", pole, r.chovek?.key ?? null)} title={`${t} · ${r.chovek?.name ?? "всички сетъри"}`} hint={false}>
      {v}
    </ChisloLink>
  );
  const cells = (r: SetterRed) => [
    L(r, "nabirania", num(r.nabirania), "Набирания"),
    L(r, "vdignali", num(r.vdignali), "Свързани"),
    num(r.saobshtenia),
    L(r, "zapisani", num(r.zapisani), "Записани"),
    r.bookingRate !== null ? L(r, "bookingRate", pct(r.bookingRate), "Booking rate") : pct(r.bookingRate),
  ];
  if (!obshto) return <div className={EK_EMPTY}>Няма звънене и няма попълнени сетърски отчети тази седмица.</div>;
  return (
    <div className={`${TB.wrap} -mx-4 px-4`}>
      <table className={`${TB.table} min-w-[36rem]`}>
        <thead>
          <tr className="border-b border-white/10">
            <th scope="col" className={TB.thFirst}>
              Сетър
            </th>
            {cols.map((c) => (
              <th key={c} scope="col" className={TB.th}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          <tr className={SBOR}>
            <ImeKletka r={obshto} vsichki="Всички сетъри" />
            {cells(obshto).map((v, i) => (
              <td key={cols[i]} className={TB.td}>
                {v}
              </td>
            ))}
          </tr>
          {redove.map((r) => (
            <tr key={r.chovek!.key} className="hover:bg-white/[0.04]">
              <ImeKletka r={r} vsichki="" />
              {cells(r).map((v, i) => (
                <td key={cols[i]} className={TB.td}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Таблицата „Клоузъри“ на Рей. Парите — само ако гледащият вижда поне един ред с пари. */
export function CloseriTablica({ redove, obshto, imaPari, q }: { redove: CloserRed[]; obshto: CloserRed | null; imaPari: boolean; q?: OtchetSpQ }) {
  const cols = ["Срещи", "Дошли", "Show-up", "DQ", "Качествени", "Затворени", "Close rate", ...(imaPari ? ["Cash", "Revenue", "Ср. cash на среща", "Ср. revenue на среща", "Cash срещу revenue"] : [])];
  const L = (r: CloserRed, pole: string, v: string, t: string) => (
    <ChisloLink href={otchetSpisak(q, "closer", pole, r.chovek?.key ?? null)} title={`${t} · ${r.chovek?.name ?? "всички клоузъри"}`} hint={false}>
      {v}
    </ChisloLink>
  );
  // Cash и revenue са дописани на ръка в отчета — не са редове в CRM-а, затова без линк.
  const cells = (r: CloserRed) => [
    L(r, "sreshti", num(r.sreshti), "Срещи"),
    L(r, "dojdoha", num(r.dojdoha), "Дошли"),
    r.showUp !== null ? L(r, "showUp", pct(r.showUp), "Show-up") : pct(r.showUp),
    L(r, "dq", num(r.dq), "DQ"),
    L(r, "kachestveni", num(r.kachestveni), "Качествени"),
    L(r, "zatvoreni", num(r.zatvoreni), "Затворени"),
    r.closeRate !== null ? L(r, "closeRate", pct(r.closeRate), "Close rate") : pct(r.closeRate),
    ...(imaPari ? [eur(r.cash), eur(r.revenue), eur(r.avgCash), eur(r.avgRevenue), pct(r.cashVsRevenue)] : []),
  ];
  if (!obshto) return <div className={EK_EMPTY}>Няма срещи и няма попълнени клоузърски отчети тази седмица.</div>;
  return (
    <div className={`${TB.wrap} -mx-4 px-4`}>
      <table className={`${TB.table} ${imaPari ? "min-w-[64rem]" : "min-w-[42rem]"}`}>
        <thead>
          <tr className="border-b border-white/10">
            <th scope="col" className={TB.thFirst}>
              Клоузър
            </th>
            {cols.map((c) => (
              <th key={c} scope="col" className={TB.th}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          <tr className={SBOR}>
            <ImeKletka r={obshto} vsichki="Всички клоузъри" />
            {cells(obshto).map((v, i) => (
              <td key={cols[i]} className={TB.td}>
                {v}
              </td>
            ))}
          </tr>
          {redove.map((r) => (
            <tr key={r.chovek!.key} className="hover:bg-white/[0.04]">
              <ImeKletka r={r} vsichki="" />
              {cells(r).map((v, i) => (
                <td key={cols[i]} className={TB.td}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const ZNAK: Record<PopalniliRed["dni"][number], { t: string; cls: string; sr: string }> = {
  da: { t: "✓", cls: "font-bold text-emerald-300", sr: "попълнен" },
  ne: { t: "—", cls: "text-rose-300", sr: "не е попълнен" },
  pochivka: { t: "·", cls: "text-[var(--color-text-tertiary)]", sr: "почивен ден" },
  predstoi: { t: "", cls: "", sr: "предстои" },
};

/** „Кой е попълнил“: по дни от седмицата ✓ / —; събота и неделя са почивка, освен ако е попълнил. */
export function KoiPopalni({ redove, dni }: { redove: PopalniliRed[]; dni: string[] }) {
  return (
    <section className={EK_CARD}>
      <SecHead title="Кой е попълнил" sub="✓ попълнен отчет · — работен ден без отчет · точка е почивен ден." />
      {redove.length === 0 ? (
        <div className={EK_EMPTY}>Няма сетъри и клоузъри в екипа.</div>
      ) : (
        <div className={`${TB.wrap} -mx-4 px-4`}>
          <table className={`${TB.table} min-w-[34rem]`}>
            <thead>
              <tr className="border-b border-white/10">
                <th scope="col" className={TB.thFirst}>
                  Човек
                </th>
                {dni.map((d) => (
                  <th key={d} scope="col" className={`${TB.th} text-center`}>
                    {denLabel(d)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {redove.map((r) => (
                <tr key={`${r.vid}|${r.chovek.key}`}>
                  <th scope="row" className={`${TB.tdFirst} font-normal`}>
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[var(--color-text-primary)]">{r.chovek.name}</span>
                      <span className={ekBadge("neutral")}>{EOD_VID_LABEL[r.vid]}</span>
                    </span>
                  </th>
                  {r.dni.map((s, i) => (
                    <td key={dni[i]} className={`${TB.td} text-center ${ZNAK[s].cls}`}>
                      <span aria-hidden>{ZNAK[s].t}</span>
                      <span className="sr-only">{ZNAK[s].sr}</span>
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

/** „Седмица“ — Weekly Report на Рей. */
export function Sedmica({ d, nav, bezIzhodHref }: { d: SedmicaDanni; nav: OtchetNav; bezIzhodHref: string }) {
  const q = { vid: "sedmica", s: d.sedmica.tazi ? undefined : d.sedmica.ot };
  const qVs = { ...q, vc: d.vazrCloseri.izbran ?? undefined };
  const qVc = { ...q, vs: d.vazrSetteri.izbran ?? undefined };
  return (
    <div className="space-y-4">
      <SedmicaBar s={d.sedmica} nav={nav} vid="sedmica" />
      <section className={EK_CARD}>
        <SecHead title="Сетъри" sub="Booking rate = записани ÷ свързани. Тире значи, че няма свързани за седмицата." />
        <SetteriTablica redove={d.setteri} obshto={d.setteriObshto} q={{ ot: d.sedmica.ot, do: d.sedmica.doDnes }} />
      </section>
      <VazrSedmica b={d.vazrSetteri} nav={nav} q={qVs} param="vs" />
      <section className={EK_CARD}>
        <SecHead
          title="Клоузъри"
          sub="Show-up = дошли ÷ срещи. Качествени = дошли − DQ. Close rate = затворени ÷ качествени. Средните са на дошла среща."
        >
          <BezIzhod n={d.closeriObshto?.bezIzhod ?? 0} href={bezIzhodHref} />
        </SecHead>
        <CloseriTablica redove={d.closeri} obshto={d.closeriObshto} imaPari={d.imaPari} q={{ ot: d.sedmica.ot, do: d.sedmica.doDnes }} />
      </section>
      <VazrSedmica b={d.vazrCloseri} nav={nav} q={qVc} param="vc" />
      <KoiPopalni redove={d.popalnili} dni={d.sedmica.dni} />
    </div>
  );
}
