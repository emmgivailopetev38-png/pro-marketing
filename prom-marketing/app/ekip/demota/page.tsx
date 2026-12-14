import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { fmtSofia } from "@/lib/team/time";
import { loadDemota } from "@/lib/demo/demota";
import { DEMO_KANAL_LABEL } from "@/lib/demo/demo-status-rules";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { CopyLink } from "@/components/ekip/KalendarTools";
import { EK_CARD, EK_EMPTY, ekBadge } from "@/components/ekip/ui";

export const dynamic = "force-dynamic";

const den = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00Z`).toLocaleDateString("bg-BG", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

/**
 * „🎁 Демота“ (15.12.2026, Ивайло: „всяко едно демо, което се прави и изпраща, автоматично
 * да се записва навсякъде в CRM-а с линка и всичко“) — всички лични демота на едно място:
 * за кого, кой го води, линкът, кога е направено, пратено ли е и кога е отваряно последно.
 * Нови влизат от регистъра (lib/demo/registar.ts) и сами се записват в картона.
 */
export default async function DemotaPage() {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "demota")) redirect(homeFor(actor.member));
  const [nav, redove] = await Promise.all([ekipNav(actor), loadDemota(actor.kind === "owner" ? "owner" : "member")]);
  const kartoni = allowed(actor, "liidove");

  return (
    <div className="mx-auto max-w-5xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="demota" unread={nav.unread} />
      <main className="space-y-4 px-4 py-4">
        <div>
          <h1 className="font-display text-2xl font-bold leading-tight sm:text-[1.75rem]">🎁 Демота · {redove.length}</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Личните демота, направени за един човек след срещата. Линкът е личен — по него се вижда кога е отварял. Като го пратиш, отбележи го в картона му — „📤 Пратих демото“.
          </p>
        </div>
        {redove.length === 0 ? (
          <p className={EK_EMPTY}>Още няма лични демота.</p>
        ) : (
          <ul className="space-y-2">
            {redove.map((d) => {
              const pr = d.status.prateno[0] ?? null;
              return (
                <li key={d.path} className={EK_CARD}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-base font-semibold">
                      {d.contactId && kartoni ? (
                        <Link href={`/ekip/liid/${d.contactId}`} className="text-[var(--color-accent-cyan)] underline">
                          {d.liid ?? d.ime}
                        </Link>
                      ) : (
                        d.liid ?? d.ime
                      )}
                      {d.lichno && <span className={`ml-2 ${ekBadge("violet")}`}>при Ивайло</span>}
                    </p>
                    <p className="text-xs text-[var(--color-text-tertiary)]">
                      направено {den(d.data)}
                      {d.targovec ? ` · води ${d.targovec}` : ""}
                    </p>
                  </div>
                  <p className="text-sm text-[var(--color-text-secondary)]">{d.tema}</p>
                  <a href={d.url} target="_blank" rel="noreferrer" className="mt-0.5 block break-all text-xs text-[var(--color-accent-cyan)] underline">
                    {d.url}
                  </a>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {!d.contactId && <span className={ekBadge("amber")}>⚠️ няма картон в CRM-а</span>}
                    {pr ? (
                      <span className={ekBadge("emerald")}>
                        📤 пратено {fmtSofia(pr.at)} · {DEMO_KANAL_LABEL[pr.kanal]}
                        {pr.by ? ` · ${pr.by}` : ""}
                      </span>
                    ) : (
                      <span className={ekBadge("neutral")}>📤 не е отбелязано като пратено</span>
                    )}
                    {d.status.posledno ? (
                      <span className={ekBadge("sky")}>
                        👀 последно отворено {fmtSofia(d.status.posledno)} · {d.status.otvaryano.length} {d.status.otvaryano.length === 1 ? "ден" : "дни"}
                      </span>
                    ) : (
                      <span className={ekBadge("neutral")}>👀 не е отваряно</span>
                    )}
                    <CopyLink url={d.url} label="📋 Линкът" />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
