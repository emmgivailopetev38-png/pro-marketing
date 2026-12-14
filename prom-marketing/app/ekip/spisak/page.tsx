import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import type { Viewer } from "@/lib/team/manager-rules";
import { loadSpisak } from "@/lib/team/spisak";
import { periodParams } from "@/lib/team/spisak-metriki";
import { bezLichniSreshti, spisakDostap } from "@/lib/team/spisak-prava";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { SpisakView } from "@/components/ekip/spisak/SpisakView";

export const dynamic = "force-dynamic";

type Params = Record<string, string | string[] | undefined>;

/**
 * „Откъде идва числото“ (15.12.2026, Ивайло: „всяко кътче на CRM системата да е проследимо:
 * откъде, какво, защо“). Всяко число в „Табло“, „Отчет EOD“, „Маркетинг“ и „Напредък“ води тук:
 * ?m=<метрика>&p=<период> | ?ot=&do= &kto=&zapisal=&vodi=&proizhod=&produkt=
 * Редовете са от същите правила като числото (lib/team/spisak-rules.ts) — бройката е числото.
 * Кой какво отваря: lib/team/spisak-prava.ts (с „Табло“/„Отчет EOD“ — както таблото; само с
 * „Напредък“ — само своите обаждания; иначе нищо). Личните срещи на Ивайло и чуждите пари
 * се крият по същите правила като в „Табло“.
 */
export default async function SpisakPage({ searchParams }: { searchParams: Promise<Params> }) {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  const dostap = spisakDostap(actor.kind === "owner" ? { kind: "owner" } : { kind: "member", slug: actor.slug, member: actor.member });
  if (dostap.vid === "nyama") redirect(homeFor(actor.member));
  const sp = await searchParams;
  const viewer: Viewer = actor.kind === "owner" ? { kind: "owner" } : { kind: "member", member: actor.member };
  const [nav, d] = await Promise.all([ekipNav(actor), loadSpisak({ viewer, dostap, sp })]);
  if (!d) redirect(homeFor(actor.member));

  return (
    <div className="mx-auto max-w-6xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="dashboard" unread={nav.unread} />
      <SpisakView spisak={d.spisak} period={d.period} filtri={d.filtri} hora={d.hora} periodQ={periodParams(d.period)} smetnatoV={d.smetnatoV} bezLichniSreshti={bezLichniSreshti(actor.kind, d.filtri.m)} />
    </div>
  );
}
