import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { loadNapredak } from "@/lib/team/napredak";
import { spisakDostap } from "@/lib/team/spisak-prava";
import { parsePeriod } from "@/lib/team/napredak-rules";
import { dniOtNachaloto } from "@/lib/team/nachalo";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { NapredakBoard } from "@/components/ekip/NapredakBoard";
import { loadPoDni } from "@/lib/team/po-dni";
import { RazgovoriPoDni } from "@/components/ekip/RazgovoriPoDni";

export const dynamic = "force-dynamic";

/**
 * „Напредък · моите числа“ — всеки вижда собствената си работа: обаждания,
 * срещи, скорост до лийда, задачи, и как стои спрямо предходния период и
 * спрямо другите. Собственикът може да отвори чужди числа с ?who=<slug>.
 */
export default async function NapredakPage({ searchParams }: { searchParams: Promise<{ d?: string; who?: string; m?: string; den?: string }> }) {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "napredak")) redirect(homeFor(actor.member));

  const sp = await searchParams;
  // „От началото“ (?d=all, 15.12.2026): дните от първия запис в базата до днес.
  const vsichkoDni = await dniOtNachaloto();
  const days = sp.d === "all" ? vsichkoDni : parsePeriod(sp.d);
  const isOwner = actor.kind === "owner";
  const who = isOwner && sp.who ? sp.who : null;

  const person = { actorName: actor.name, actorKind: actor.kind, memberId: actor.member?.id ?? null, memberRole: actor.member?.role ?? null, who };
  const [nav, data, poDni] = await Promise.all([
    ekipNav(actor),
    loadNapredak({
      days,
      actorName: actor.name,
      actorKind: actor.kind,
      memberId: actor.member?.id ?? null,
      memberRole: actor.member?.role ?? null,
      who,
    }),
    // Разговорите по дни — ако не се заредят, таблото не пада заради тях.
    loadPoDni({ ...person, month: sp.m, day: sp.den }).catch(() => null),
  ]);
  // Числата водят към /ekip/spisak само доколкото зрителят го отваря (spisak-prava).
  const dostap = spisakDostap(actor.kind === "owner" ? { kind: "owner" } : { kind: "member", slug: actor.slug, member: actor.member });
  const shownWho = data.me.person.kind === "owner" ? null : isOwner ? data.me.person.key : null;

  return (
    <div className="mx-auto max-w-2xl pb-24">
      <EkipHeader name={actor.name} isOwner={isOwner} nav={nav.items} section="napredak" unread={nav.unread} />
      <main className="space-y-5 px-4 py-4">
        <NapredakBoard data={data} tone="ekip" basePath="/ekip/napredak" who={shownWho} switcher={isOwner} tasksHref="/ekip/zadachi" spisak={dostap.vid !== "nyama"} spisakSamoSvoi={dostap.vid === "svoi"} vsichkoDni={vsichkoDni} />
        {poDni && <RazgovoriPoDni data={poDni} basePath="/ekip/napredak" who={shownWho} days={sp.d === "all" ? undefined : days} />}
      </main>
    </div>
  );
}
