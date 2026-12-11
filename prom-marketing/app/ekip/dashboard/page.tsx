import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { loadDashboard } from "@/lib/team/dashboard";
import type { Viewer } from "@/lib/team/manager-rules";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { DashboardView } from "@/components/ekip/dashboard/DashboardView";
import { OperativkaLenta } from "@/components/ekip/dashboard/OperativkaLenta";
import { poslednaOperativka } from "@/lib/team/operativki";
import { loadEodLenta } from "@/lib/team/otchet";
import { EodLentaView } from "@/components/ekip/otchet/EodLentaView";

export const dynamic = "force-dynamic";

type Params = { p?: string | string[]; ot?: string | string[]; do?: string | string[]; kto?: string | string[]; gr?: string | string[] };

const edno = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v) || undefined;

/**
 * „Табло“ — първият екран на екипа по продажбите (10.12.2026, оперативката: „трябва да може тая
 * статистика направо в CRM-а да излиза“). Колко лийда влизат, колко набирания, колко вдигат,
 * колко срещи се записват и колко идват + дневният отчет (EOD) на всеки, по дни, седмици и
 * месеци, сравнен с предходния период. Нищо не се въвежда на ръка — смята се от бутоните в картите.
 *
 * Периодът, човекът и групирането са в адреса (?p=&ot=&do=&kto=&gr=), за да може екранът да се
 * праща като линк. Числата: lib/team/dashboard-rules.ts; четенето: lib/team/dashboard.ts.
 */
export default async function DashboardPage({ searchParams }: { searchParams: Promise<Params> }) {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "dashboard")) redirect(homeFor(actor.member));
  const sp = await searchParams;
  const params = { p: edno(sp.p), ot: edno(sp.ot), do: edno(sp.do), kto: edno(sp.kto), gr: edno(sp.gr) };
  const viewer: Viewer = actor.kind === "owner" ? { kind: "owner" } : { kind: "member", member: actor.member };
  const vizhdaOtchet = allowed(actor, "otchet");
  const [nav, data, operativka, eodLenta] = await Promise.all([
    ekipNav(actor),
    loadDashboard({ viewer, ...params }),
    // „🎥 Последна оперативка“ — само за който вижда модула; при 0 записа лентата я няма.
    allowed(actor, "operativki") ? poslednaOperativka() : Promise.resolve(null),
    // „Попълни дневния отчет“ / „Не са попълнили днес“ — само за който вижда „Отчет EOD“ (11.12.2026).
    vizhdaOtchet ? loadEodLenta(actor) : Promise.resolve(null),
  ]);
  // Изходът на минала среща се отбелязва в „Календар“ (там е и „⚠️ N“); който няма календар — в „Срещите“.
  const bezIzhodHref = allowed(actor, "kalendar") ? "/ekip/kalendar" : "/ekip?vid=sreshti&st=bez_izhod";

  return (
    <div className="mx-auto max-w-6xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="dashboard" unread={nav.unread} />
      <DashboardView data={data} basePath="/ekip/dashboard" params={params} bezIzhodHref={bezIzhodHref} lenta={operativka ? <OperativkaLenta o={operativka} /> : null}
        otchetHref={vizhdaOtchet ? "/ekip/otchet" : null}
        eodLenta={eodLenta ? <EodLentaView l={eodLenta} /> : null}
      />
    </div>
  );
}
