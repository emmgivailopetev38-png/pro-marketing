import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { AvtomatizaciiSpisak } from "@/components/ekip/AvtomatizaciiSpisak";
import { GRUPI, OBNOVENO } from "@/lib/team/avtomatizacii-danni";

export const dynamic = "force-dynamic";

/**
 * „⚙️ Какво автоматизираме“ (15.12.2026, обещано на екипа на 09.12): всичко, което можем да
 * автоматизираме за клиента, по групи, с търсачка. Съдържанието е в lib/team/avtomatizacii-danni.ts.
 */
export default async function AvtomatizaciiPage() {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "avtomatizacii")) redirect(homeFor(actor.member));
  const nav = await ekipNav(actor);

  return (
    <div className="mx-auto max-w-3xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="avtomatizacii" unread={nav.unread} />
      <main className="space-y-5 px-4 py-4">
        <div>
          <h1 className="font-display text-2xl font-bold leading-tight sm:text-[1.75rem]">⚙️ Какво автоматизираме</h1>
          <p className="text-base text-[var(--color-text-secondary)]">
            Всичко, което можем да направим за клиента: за кого е, каква болка махаме и пример. Търси по бранша или по болката. Обновено {OBNOVENO}.
          </p>
        </div>
        <AvtomatizaciiSpisak grupi={GRUPI} />
      </main>
    </div>
  );
}
