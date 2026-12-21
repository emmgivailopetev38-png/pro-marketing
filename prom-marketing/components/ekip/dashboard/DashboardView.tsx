import type { Dashboard } from "@/lib/team/dashboard-types";
import { EkPageHead } from "@/components/ekip/ui";
import { chasSofia } from "./format";
import { PeriodBar, type DashParams } from "./PeriodBar";
import { KpiTiles } from "./KpiTiles";
import { Funia } from "./Funia";
import { SreshtiKarta } from "./SreshtiKarta";
import { LiidoveGrafika } from "./LiidoveGrafika";
import { ShowTablici } from "./ShowTablici";
import { EodSetteri } from "./EodSetteri";
import { EodCloseri } from "./EodCloseri";
import { PoDni } from "./PoDni";
import { KakSeSmyata } from "./KakSeSmyata";
import { periodParams } from "@/lib/team/spisak-metriki";
import type { SpQ } from "./spisak-link";

export interface DashboardViewProps {
  data: Dashboard;
  /** „/ekip/dashboard“ */
  basePath: string;
  params: DashParams;
  /** къде води „N срещи чакат да отбележиш…“ */
  bezIzhodHref: string;
  /** лентата „🎥 Последна оперативка“ под плочките; няма я — нищо (11.12.2026) */
  lenta?: React.ReactNode;
  /** „Отчет EOD“ (11.12.2026): линкът в двата EOD отчета (само за който вижда модула) и лентата „Попълни дневния отчет“ */
  otchetHref?: string | null;
  eodLenta?: React.ReactNode;
}

/** „Табло“ — цялото тяло на страницата под шапката. */
export function DashboardView({ data, basePath, params, bezIzhodHref, lenta, otchetHref, eodLenta }: DashboardViewProps) {
  const sub = `${data.period.opisanie} · сравнено с ${data.period.opisaniePredi}${data.kto ? ` · само ${data.kto.name}` : ""}`;
  // При кратък период (днес, вчера, до 6 дни) графиката и „По дни“ показват последните 14 дни — за контекст.
  const obhvat = data.period.sega.dni < 7 ? "Последните 14 дни" : undefined;
  // Мини-тенденциите в плочките — само когато редовете „По дни“ покриват точно периода.
  const tilesDni = data.period.sega.dni >= 7 ? data.dni : undefined;
  // Всяко число води към „Откъде идва числото“ (/ekip/spisak) със същия период и човек.
  const sq: SpQ = { ...periodParams(data.period), kto: data.kto?.key ?? null };
  return (
    <main className="space-y-4 px-4 py-4">
      <div className="space-y-4">
        <EkPageHead title="Табло" sub={sub} />
        <PeriodBar data={data} basePath={basePath} params={params} />
      </div>
      {eodLenta}
      <KpiTiles kpi={data.kpi} dni={tilesDni} sq={sq} />
      {lenta}
      <div className="grid gap-4 lg:grid-cols-2">
        <Funia funia={data.funia} sq={sq} />
        <SreshtiKarta s={data.sreshti} bezIzhodHref={bezIzhodHref} sq={sq} />
      </div>
      <LiidoveGrafika dni={data.dni} grupirane={data.grupirane} obhvat={obhvat} />
      <ShowTablici poProizhod={data.poProizhod} poZapisvane={data.poZapisvane} poProdukt={data.poProdukt} hora={data.hora} basePath={basePath} params={params} sq={sq} />
      <EodSetteri setteri={data.setteri} obshto={data.setteriObshto} kto={data.kto} basePath={basePath} params={params} otchetHref={otchetHref} sq={sq} />
      <EodCloseri closeri={data.closeri} obshto={data.closeriObshto} kto={data.kto} imaPari={data.imaPari} basePath={basePath} params={params} otchetHref={otchetHref} sq={sq} />
      <PoDni dni={data.dni} obshto={data.dniObshto} grupirane={data.grupirane} basePath={basePath} params={params} obhvat={obhvat} sq={sq} period={data.period} />
      <KakSeSmyata />
      <p className="text-xs text-[var(--color-text-tertiary)]">Обновено {chasSofia(data.smetnatoV)}</p>
    </main>
  );
}

export default DashboardView;
