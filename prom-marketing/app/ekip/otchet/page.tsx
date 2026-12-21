import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { loadOtchet } from "@/lib/team/otchet";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { OtchetView } from "@/components/ekip/otchet/OtchetView";
import { zapishiOtchetAction } from "./actions";

export const dynamic = "force-dynamic";

type Params = Record<string, string | string[] | undefined>;
const edno = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v) || undefined;
const PARAMS = ["vid", "den", "kto", "tip", "s", "m", "vs", "vc"] as const;

/**
 * „Отчет EOD“ (11.12.2026, Ивайло: „направете тази таблица, която Рей изпрати… в Sales
 * дашборда… на най-високо ниво“). Таблицата на Рей в CRM-а: „Моят ден“ (формата за края на
 * деня), „Седмица“ (Weekly Report), „Месец“ (Monthly Report), „Дневник“ (двата EOD листа).
 *
 * Изгледът и изборите са в адреса (?vid=den|sedmica|mesec|dnevnik, ?den=, ?kto=&tip=, ?s=, ?m=,
 * ?vs=/?vc= — чии възражения), за да може екранът да се праща като линк.
 * Числата: lib/team/otchet-rules.ts (+ правилата на „Табло“); четенето и записът: lib/team/otchet.ts.
 */
export default async function OtchetPage({ searchParams }: { searchParams: Promise<Params> }) {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "otchet")) redirect(homeFor(actor.member));
  const raw = await searchParams;
  const sp: Record<string, string | undefined> = {};
  for (const k of PARAMS) sp[k] = edno(raw[k]);
  const bezIzhodHref = allowed(actor, "kalendar") ? "/ekip/kalendar" : "/ekip?vid=sreshti&st=bez_izhod";
  const [nav, data] = await Promise.all([ekipNav(actor), loadOtchet({ actor, sp, bezIzhodHref })]);

  return (
    <div className="mx-auto max-w-6xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="otchet" unread={nav.unread} />
      <OtchetView data={data} nav={{ basePath: "/ekip/otchet" }} action={zapishiOtchetAction} />
    </div>
  );
}
