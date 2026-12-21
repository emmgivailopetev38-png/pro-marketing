import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { loadIzcherpani } from "@/lib/team/izcherpani";
import { MAX_OPITI, mozheDaVrashta } from "@/lib/team/opiti-rules";
import { fmtSofia } from "@/lib/team/time";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { CopyPhone } from "@/components/ekip/CopyPhone";
import { EtapOpit } from "@/components/ekip/EtapOpit";
import { VarniVOpashkata } from "@/components/ekip/VarniVOpashkata";
import { EK_CARD, EK_EMPTY, EkPageHead } from "@/components/ekip/ui";

export const dynamic = "force-dynamic";

/**
 * „🪫 Изчерпани · 7 опита“ (15.12.2026). Тези хора не са казали „не“ — просто не вдигнаха
 * седем пъти. Не изпадат: стоят тук с цялата история. Ивайло и мениджърът ги връщат в
 * опашката; сетърът ги вижда, без бутона. Звънне ли човекът сам — търсачката в „Звънене“.
 */
export default async function IzcherpaniPage() {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "zvanene") && !allowed(actor, "liidove")) redirect(homeFor(actor.member));
  const vrashta = mozheDaVrashta(actor.kind === "owner" ? { kind: "owner" } : { kind: "member", member: actor.member });
  const [nav, leads] = await Promise.all([ekipNav(actor), loadIzcherpani()]);

  return (
    <div className="mx-auto max-w-2xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="zvanene" unread={nav.unread} />
      <main className="space-y-4 px-4 py-4">
        <p className="text-xs">
          <Link href="/ekip?vid=povtorno" className="text-[var(--color-text-tertiary)] underline">
            ← Звънене
          </Link>
        </p>
        <EkPageHead
          title={`🪫 Изчерпани · ${MAX_OPITI} опита · ${leads.length}`}
          sub={`Звъняно им е ${MAX_OPITI} пъти без отговор. Не са отказали и етапът им не е пипан. ${
            vrashta ? "„↩ Върни в опашката“ ги дава пак на екипа и броячът тръгва от 0." : "Връщат ги Ивайло и мениджърът."
          }`}
        />
        {leads.length === 0 ? (
          <p className={EK_EMPTY}>Няма изчерпани. Всички са в опашката или имат изход.</p>
        ) : (
          leads.map((l) => (
            <article key={l.id} className={EK_CARD}>
              <h3 className="truncate text-lg font-bold">{l.full_name?.trim() || "Без име"}</h3>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <a href={`tel:${l.phone}`} className="font-semibold tabular-nums text-[var(--color-accent-cyan)]">
                  📞 {l.phone}
                </a>
                <CopyPhone phone={l.phone} className="rounded-lg px-2 text-xs" />
              </div>
              <EtapOpit id={l.id} stage={l.stage} opit={l.opit ?? MAX_OPITI} izcherpanAt={l.izcherpan_at ?? null} />
              {l.last_attempt && (
                <p className="mt-2 text-xs text-[var(--color-text-tertiary)]">
                  Последно: {l.last_attempt.title} · {fmtSofia(l.last_attempt.at)}
                  {l.last_attempt.by ? ` · ${l.last_attempt.by}` : ""}
                </p>
              )}
              {(l.team_notes?.length ?? 0) > 0 && (
                <p className="mt-1 line-clamp-2 text-xs text-[var(--color-text-secondary)]">📝 {l.team_notes![0].body}</p>
              )}
              {vrashta && (
                <div className="mt-3">
                  <VarniVOpashkata contactId={l.id} />
                </div>
              )}
            </article>
          ))
        )}
      </main>
    </div>
  );
}
