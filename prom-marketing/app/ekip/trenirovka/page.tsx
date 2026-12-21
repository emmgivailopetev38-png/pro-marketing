import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { listMembers } from "@/lib/team/repository";
import { createServiceClient } from "@/lib/supabase/service";
import { scenariiById } from "@/lib/team/trenirovka-scenarii";
import { loadEkipLinkove } from "@/lib/team/ekip-linkove";
import { fmtSofia } from "@/lib/team/time";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { TrenirovkaChat } from "@/components/ekip/TrenirovkaChat";

export const dynamic = "force-dynamic";

interface TrenRow {
  id: string;
  team_member_id: string | null;
  scenarii_id: string;
  razbor: string | null;
  ocenka: number | null;
  created_at: string;
}

/** Тренировките: своите (всеки) или на целия екип (мениджър, собственик). Без таблица — празен списък. */
async function loadTrenirovki(memberId: string | null, all: boolean): Promise<TrenRow[]> {
  try {
    const sb = createServiceClient();
    let q = sb.from("trenirovki").select("id, team_member_id, scenarii_id, razbor, ocenka, created_at").order("created_at", { ascending: false }).limit(200);
    if (!all) {
      if (!memberId) return [];
      q = q.eq("team_member_id", memberId);
    }
    const { data, error } = await q;
    if (error) return [];
    return (data ?? []) as TrenRow[];
  } catch {
    return [];
  }
}

/**
 * „🏋️ Тренировка“ (30.11.2026) — ролеви тренажор: AI-то играе лийда, човекът
 * пише репликите си, накрая получава разбор и оценка. Мениджърът и собственикът
 * виждат и таб „Екипът“ с тренировките на всички.
 */
export default async function TrenirovkaPage({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "trenirovka")) redirect(homeFor(actor.member));
  const sp = await searchParams;
  const seesTeam = actor.kind === "owner" || actor.member?.role === "manager";
  const tab = seesTeam && sp.v === "ekipat" ? "ekipat" : "trenirai";
  const [nav, rows, members, sesii, skriptove] = await Promise.all([
    ekipNav(actor),
    tab === "ekipat" ? loadTrenirovki(null, true) : loadTrenirovki(actor.member?.id ?? null, false),
    tab === "ekipat" ? listMembers() : Promise.resolve([]),
    tab === "trenirai" ? loadEkipLinkove("sesia") : Promise.resolve([]),
    tab === "trenirai" ? loadEkipLinkove("skript") : Promise.resolve([]),
  ]);
  const nameOf = new Map(members.map((m) => [m.id, m.full_name]));
  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1.5 text-xs font-semibold ${on ? "border-[var(--color-accent-cyan)]/60 bg-[var(--color-accent-cyan)]/15 text-[var(--color-accent-cyan)]" : "border-white/10 text-[var(--color-text-secondary)]"}`;

  return (
    <div className="mx-auto max-w-4xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="trenirovka" unread={nav.unread} />
      <main className="space-y-5 px-4 py-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold leading-tight sm:text-[1.75rem]">🏋️ Тренировка</h1>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Най-много научаваш на живата сесия с Рей и екипа му. AI тренажорът е за упражнения между сесиите.
            </p>
          </div>
          {seesTeam && (
            <nav className="flex gap-1.5" aria-label="Изглед">
              <Link href="/ekip/trenirovka" className={chip(tab === "trenirai")}>
                Тренирай
              </Link>
              <Link href="/ekip/trenirovka?v=ekipat" className={chip(tab === "ekipat")}>
                Екипът
              </Link>
            </nav>
          )}
        </div>

        {tab === "trenirai" ? (
          <>
            <section className="space-y-3 rounded-2xl border border-[var(--color-accent-cyan)]/30 bg-[var(--color-accent-cyan)]/[0.05] p-4">
              <h2 className="font-display text-lg font-bold">📅 Лична сесия за разбор · RevStream</h2>
              <p className="text-sm text-[var(--color-text-secondary)]">
                С Рей или някой от екипа му гледате заедно цял твой записан разговор, от откриването и офертата до възраженията, и получаваш обратна връзка на живо. Час си записваш направо при тях, когато ти е удобно.
              </p>
              {sesii.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                  {sesii.map((l) => (
                    <li key={l.id}>
                      <a
                        href={l.url}
                        target="_blank"
                        rel="noreferrer"
                        title={l.opisanie ?? undefined}
                        className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-accent-cyan)]/60 bg-[var(--color-accent-cyan)]/15 px-3 py-2 text-sm font-semibold text-[var(--color-accent-cyan)]"
                      >
                        {l.ime} <span className="text-xs">Запази час →</span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[var(--color-text-tertiary)]">Линковете за записване при Рей и екипа идват всеки момент — дотогава пиши в групата.</p>
              )}
            </section>

            {skriptove.length > 0 && (
              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold">📜 Скриптове</h2>
                <ul className="divide-y divide-white/5 rounded-2xl border border-white/10">
                  {skriptove.map((l) => (
                    <li key={l.id} className="px-4 py-2 text-sm">
                      <a href={l.url} target="_blank" rel="noreferrer" className="font-semibold hover:underline">
                        {l.ime} ↗
                      </a>
                      {l.opisanie && <p className="text-xs text-[var(--color-text-secondary)]">{l.opisanie}</p>}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold">🏋️ Тренирай с AI между сесиите</h2>
              <p className="text-sm text-[var(--color-text-secondary)]">
                Избери сценарий. AI-то играе лийда, ти пишеш какво би казал по телефона. Като приключиш, получаваш разбор и оценка.
              </p>
            </section>
            <TrenirovkaChat />
            {rows.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-[var(--color-text-tertiary)]">Моите тренировки</h2>
                <ul className="divide-y divide-white/5 rounded-2xl border border-white/10">
                  {rows.slice(0, 20).map((r) => (
                    <li key={r.id} className="px-4 py-2 text-sm">
                      <details>
                        <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-x-3">
                          <span>{scenariiById(r.scenarii_id)?.ime ?? r.scenarii_id}</span>
                          <span className="text-[var(--color-text-secondary)]">
                            {fmtSofia(r.created_at)} · <b className="tabular-nums text-emerald-200">{r.ocenka ?? "?"}/10</b>
                          </span>
                        </summary>
                        {r.razbor && <p className="mt-2 whitespace-pre-wrap text-xs text-[var(--color-text-secondary)]">{r.razbor}</p>}
                      </details>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        ) : (
          <section className="space-y-2">
            <p className="text-sm text-[var(--color-text-secondary)]">Всички тренировки на екипа, най-новите отгоре. Цъкни ред за разбора.</p>
            {rows.length === 0 ? (
              <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-[var(--color-text-tertiary)]">Още няма тренировки.</p>
            ) : (
              <ul className="divide-y divide-white/5 rounded-2xl border border-white/10">
                {rows.map((r) => (
                  <li key={r.id} className="px-4 py-2 text-sm">
                    <details>
                      <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-x-3">
                        <span>
                          <b>{r.team_member_id ? nameOf.get(r.team_member_id) ?? "Член на екипа" : "Ивайло"}</b> · {scenariiById(r.scenarii_id)?.ime ?? r.scenarii_id}
                        </span>
                        <span className="text-[var(--color-text-secondary)]">
                          {fmtSofia(r.created_at)} · <b className="tabular-nums text-emerald-200">{r.ocenka ?? "?"}/10</b>
                        </span>
                      </summary>
                      {r.razbor && <p className="mt-2 whitespace-pre-wrap text-xs text-[var(--color-text-secondary)]">{r.razbor}</p>}
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
