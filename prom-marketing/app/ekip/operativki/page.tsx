import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { loadOperativki } from "@/lib/team/operativki";
import { fmtDen, mozheDaRedaktira } from "@/lib/team/operativki-rules";
import { isoToSofiaLocal } from "@/lib/team/time";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { EkPageHead } from "@/components/ekip/ui";
import { DobaviOperativka, OperativkiSpisak } from "@/components/ekip/Operativki";

export const dynamic = "force-dynamic";

/**
 * „🎥 Оперативки“ (11.12.2026, Ивайло: „място, където да качваме линкове с Sales оперативките…
 * да си ги имат хората, да си гледат“). Записите от ежедневните срещи на екипа по продажбите:
 * най-новата голяма отгоре, останалите по месеци, търсачка и бързи филтри.
 * Гледат: мениджър, сетър, клоузър (и с отметка изпълнение и маркетинг). Добавят, поправят и
 * скриват: собственикът и мениджърът (lib/team/prava.ts → „operativki“).
 */
export default async function OperativkiPage() {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "operativki")) redirect(homeFor(actor.member));
  const mozhe = mozheDaRedaktira(actor);
  const [nav, vsichki] = await Promise.all([ekipNav(actor), loadOperativki({ sasSkritite: mozhe })]);
  const list = vsichki.filter((o) => !o.hidden);
  const skriti = vsichki.filter((o) => o.hidden);
  const sega = isoToSofiaLocal(new Date());
  const posledna = list[0];

  const broi = list.length === 1 ? "1 запис" : `${list.length} записа`;
  const sub = (
    <>
      Записите от срещите на екипа по продажбите. Пусни записа, виж какво решихме и кой какво поема.
      <span className="mt-1 block text-xs text-[var(--color-text-tertiary)]">
        {broi}
        {posledna ? ` · последната: ${fmtDen(posledna.heldAt)}` : ""}
      </span>
    </>
  );

  return (
    <div className="mx-auto max-w-4xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="operativki" unread={nav.unread} />
      <main className="space-y-5 px-4 py-4">
        <EkPageHead title="Оперативки" sub={sub} />
        {mozhe && <DobaviOperativka sega={sega} />}
        <OperativkiSpisak list={list} skriti={skriti} mozhe={mozhe} sega={sega} />
      </main>
    </div>
  );
}
