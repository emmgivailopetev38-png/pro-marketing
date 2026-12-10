import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { loadMarketing, marketingPeriod } from "@/lib/team/marketing";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { MarketingView } from "@/components/ekip/marketing/MarketingView";

export const dynamic = "force-dynamic";

/**
 * „Маркетинг“ (10.12.2026, Ивайло): целият текущ маркетинг на фирмата на едно място — за
 * екипа по продажбите и за маркетинга. Разходът, живите кампании (уебинарните отделно),
 * € на проведена среща (най-отгоре — по него се мери рекламата) и откъде идват лийдовете.
 * Всичко се обновява само (синхронът с Meta всеки час + CRM-ът); само четене.
 * Периодът е в адреса (?p=7d|30d), за да може екранът да се праща като линк.
 */
export default async function MarketingPage({ searchParams }: { searchParams: Promise<{ p?: string | string[] }> }) {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "marketing")) redirect(homeFor(actor.member));
  const sp = await searchParams;
  const [nav, data] = await Promise.all([ekipNav(actor), loadMarketing(marketingPeriod(sp.p))]);

  return (
    <div className="mx-auto max-w-6xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="marketing" unread={nav.unread} />
      <MarketingView data={data} basePath="/ekip/marketing" />
    </div>
  );
}
