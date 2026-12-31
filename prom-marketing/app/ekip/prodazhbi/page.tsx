import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { loadSalesBoard } from "@/lib/team/sales";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { STAGE_COLOR, STAGE_LABEL, type ContactStage } from "@/lib/contacts/types";
import { fmtSofia } from "@/lib/team/time";
import { isLiveBooking } from "@/lib/crm/booking-status";
import { isMovable } from "@/lib/team/kalendar-rules";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { CopyPhone } from "@/components/ekip/CopyPhone";
import { SalesCard } from "@/components/ekip/SalesCard";
import { MeetingOutcome } from "@/components/ekip/MeetingOutcome";
import { MeetingMove } from "@/components/ekip/MeetingMove";
import { MeetingCloserMove } from "@/components/ekip/MeetingCloserMove";
import { listClosers } from "@/lib/team/closer";
import { MeetingCancel } from "@/components/ekip/MeetingCancel";
import { MeetingRecording } from "@/components/ekip/MeetingRecording";
import { NapredakStrip, preloadNapredakStrip } from "@/components/ekip/NapredakStrip";
import { readSwitch } from "@/lib/voice/auto-call";
import { UebinarFuniaLenta, preloadUebinarFunia } from "@/components/ekip/UebinarFuniaLenta";
import { PokazhiVsichko } from "@/components/ekip/PokazhiVsichko";
import { EK_H2, EkPageHead } from "@/components/ekip/ui";

export const dynamic = "force-dynamic";

/**
 * „Продажби“ — денят на продавача. Единицата е картонът, който той води:
 * кого да чуе днес, кой е просрочен, кой му е предаден, докъде е всеки в
 * тръбата, срещите му и какво е затворил този месец.
 */
export default async function ProdazhbiPage() {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "prodazhbi")) redirect(homeFor(actor.member));

  preloadNapredakStrip(actor);
  preloadUebinarFunia();
  const [board, nav, sw, closers] = await Promise.all([
    loadSalesBoard(actor),
    ekipNav(actor),
    readSwitch().catch(() => ({ on: true })),
    listClosers().catch(() => []),
  ]);
  // „🔁 При <клоузър>“ (31.12.2026): клоузърът дава своя предстояща среща на другия. Останалите местят от „📅 Календар“.
  const drugiKlozari =
    actor.kind === "member" && actor.member.role === "sales"
      ? closers.filter((c) => c.id !== actor.member.id).map((c) => ({ id: c.id, name: c.full_name }))
      : [];
  // Ели изключена → неявилите се излизат в опашката за звънене на екипа (lib/team/noshow.ts).
  const eli = sw.on;
  const isOwner = actor.kind === "owner";
  const s = board.score;
  // Минали срещи без резултат чакат изхода от водещия (06.11.2026; петте изхода — 02.12.2026).
  const nowMs = Date.now();
  const isPast = (at: string) => new Date(at).getTime() < nowMs - 15 * 60_000;
  const upcoming = board.meetings.filter((m) => !isPast(m.at) && isLiveBooking(m.status));
  const pastOpen = board.meetings.filter((m) => isPast(m.at) && isLiveBooking(m.status));
  const pastDone = board.meetings.filter((m) => isPast(m.at) && !isLiveBooking(m.status));
  // 🎥 минали срещи (без „не се яви“) без линк от записа — за анализа на разговорите (10.11.2026)
  const noRecording = board.meetings.filter((m) => isPast(m.at) && m.status !== "no_show" && !m.recording_url && !m.recording_skip);

  return (
    <div className="mx-auto max-w-2xl pb-24">
      <EkipHeader name={actor.name} isOwner={isOwner} nav={nav.items} section="prodazhbi" unread={nav.unread} />

      <main className="space-y-6 px-4 py-4">
        <EkPageHead title="💼 Продажби" sub="Твоите срещи и сделки: кого да звъннеш днес, какво е в тръбата и какъв е изходът от всяка среща." />
        <section className="grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
          <Stat label="днес" value={board.today.length} accent="amber" />
          <Stat label="просрочени" value={board.overdue.length} accent="rose" />
          <Stat label="предадени" value={board.handed.length} accent="violet" />
          <Stat label="в тръбата" value={board.pipeline.length} accent="cyan" />
          <Stat label="срещи 14 дни" value={upcoming.length} accent="emerald" />
          <Stat label="спечелени 30д" value={board.won.length} accent="emerald" />
        </section>

        {/* Уебинарът: колко дойдоха, чуха офертата и си записаха час — и докъде е звъненето (26.11.2026) */}
        <UebinarFuniaLenta />

        <NapredakStrip actor={actor} />

        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-[10px] uppercase tracking-[0.15em] text-[var(--color-text-tertiary)]">Тръбата ти сега</p>
          <div className="mt-2 space-y-1.5">
            {board.steps.map((st) => {
              const max = Math.max(1, ...board.steps.map((x) => x.count));
              const color = STAGE_COLOR[st.stage as ContactStage] ?? "#879cba";
              return (
                <div key={st.stage} className="flex items-center gap-2 text-xs">
                  <span className="w-28 shrink-0 text-[var(--color-text-secondary)]">{STAGE_LABEL[st.stage as ContactStage]}</span>
                  <div className="h-4 flex-1 overflow-hidden rounded bg-white/5">
                    <div className="h-full rounded" style={{ width: `${Math.max(3, Math.round((st.count / max) * 100))}%`, background: `${color}66` }} />
                  </div>
                  <span className="w-24 shrink-0 text-right font-mono text-[var(--color-text-secondary)]">
                    {st.count}
                    {st.value > 0 ? ` · ${st.value.toLocaleString("bg-BG")} €` : ""}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-[var(--color-text-tertiary)]">
            За 30 дни: {s.calls} разговора · {s.meetings} срещи · {s.offers} оферти · {s.won} спечелени за {s.value.toLocaleString("bg-BG")} €
            {s.closeRate !== null ? ` · затваряш ${s.closeRate}% от срещите` : ""}
          </p>
        </section>

        {board.handed.length > 0 && (
          <Section title={`🤝 Предадени на теб · ${board.handed.length}`} tone="text-violet-300" hint="Някой е говорил с човека и го е дал на теб. Звънни днес — влизаш с повода от бележката.">
            {board.handed.map((r) => (
              <SalesCard key={r.id} row={r} mode="handed" isOwner={isOwner} />
            ))}
          </Section>
        )}

        {board.overdue.length > 0 && (
          <Section title={`⏰ Просрочени · ${board.overdue.length}`} tone="text-rose-300" hint="Обещал си чуване и денят мина. Първо тях — обещанието е обещание.">
            {board.overdue.map((r) => (
              <SalesCard key={r.id} row={r} mode="overdue" isOwner={isOwner} />
            ))}
          </Section>
        )}

        <Section title={`📌 За днес · ${board.today.length}`} tone="text-amber-300" hint={board.today.length === 0 ? "Никой не чака чуване днес. Вземи някого от тръбата." : undefined}>
          {board.today.map((r) => (
            <SalesCard key={r.id} row={r} mode="today" isOwner={isOwner} />
          ))}
        </Section>

        {noRecording.length > 0 && (
          <section className="rounded-2xl border border-amber-400/30 bg-amber-400/[0.06] px-4 py-3">
            <p className="text-sm font-semibold text-amber-200">🎥 {noRecording.length === 1 ? "1 среща чака" : `${noRecording.length} срещи чакат`} линк от записа</p>
            <p className="mt-0.5 text-xs text-[var(--color-text-tertiary)]">
              След всяка среща: „🎥 Запис“ → линкът от Fathom / Meet / Drive (или го прати на асистента в Telegram). Записите ги анализираме — какво казва
              човекът и къде се губи сделката.
            </p>
          </section>
        )}

        {pastOpen.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-rose-300">🧾 Минали срещи · какъв е резултатът? · {pastOpen.length}</h2>
            <p className="-mt-1 text-xs text-[var(--color-text-tertiary)]">
              Веднага след срещата: 💰 затворена · 📄 оферта дадена · 🤝 в преговори · 🚫 без оферта (DQ) · 🙈 не се яви · ❌ отменена от теб. При „не се яви“ никой не звъни сам —
              само ако отметнеш „да го потърси {eli ? "Ели" : "екипът"} пак“.
            </p>
            <ul className="divide-y divide-white/5 rounded-2xl border border-rose-400/20">
              {pastOpen.map((m) => (
                <li key={m.id} className="px-4 py-2 text-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-medium">
                      {m.name}
                      {m.phone && (
                        <a href={`tel:${m.phone}`} className="ml-2 text-xs font-normal text-[var(--color-accent-cyan)]">
                          📞 {m.phone}
                        </a>
                      )}
                      {m.phone && <CopyPhone phone={m.phone} className="ml-1.5" />}
                    </span>
                    <span className="text-[var(--color-text-secondary)]">{fmtSofia(m.at)}</span>
                  </div>
                  <MeetingOutcome bookingId={m.id} name={m.name} when={fmtSofia(m.at)} eli={eli} />
                  {isMovable(m.status) && (
                    <div className="mt-1.5">
                      <MeetingMove bookingId={m.id} past />
                    </div>
                  )}
                  <MeetingRecording bookingId={m.id} url={m.recording_url} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {upcoming.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-emerald-300">📅 Срещи · следващите 14 дни</h2>
            <p className="-mt-1 text-xs text-[var(--color-text-tertiary)]">📝 = какво е казал човекът, когато си е записал срещата (на Ели или във формата).</p>
            <ul className="divide-y divide-white/5 rounded-2xl border border-white/10">
              {upcoming.map((m) => (
                <li key={m.id} className="px-4 py-2 text-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-medium">
                      {m.name}
                      {m.phone && (
                        <a href={`tel:${m.phone}`} className="ml-2 text-xs font-normal text-[var(--color-accent-cyan)]">
                          📞 {m.phone}
                        </a>
                      )}
                      {m.phone && <CopyPhone phone={m.phone} className="ml-1.5" />}
                    </span>
                    <span className="text-[var(--color-text-secondary)]">
                      {fmtSofia(m.at)}
                      {m.meeting_url && (
                        <>
                          {" · "}
                          <a href={m.meeting_url} target="_blank" rel="noreferrer" className="text-[var(--color-accent-cyan)] underline">
                            ▶ Meet
                          </a>
                        </>
                      )}
                    </span>
                  </div>
                  {m.note && (
                    <div className="mt-0.5">
                      <PokazhiVsichko prefix="📝 " text={m.note} lines={2} className="text-[11px] leading-snug text-[var(--color-text-tertiary)]" />
                    </div>
                  )}
                  {isMovable(m.status) && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <MeetingMove bookingId={m.id} past={new Date(m.at).getTime() <= nowMs} />
                      {/* 04.12.2026 (Тео): отпадна ли преди часа — „❌ Отказа“ я отменя и освобождава часа. */}
                      {new Date(m.at).getTime() > nowMs && <MeetingCancel bookingId={m.id} name={m.name} when={fmtSofia(m.at)} />}
                      {new Date(m.at).getTime() > nowMs && <MeetingCloserMove bookingId={m.id} name={m.name} drugi={drugiKlozari} />}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {pastDone.length > 0 && (
          <details open={pastDone.some((m) => m.status !== "no_show" && !m.recording_url && !m.recording_skip)} className="rounded-2xl border border-white/10 p-3">
            <summary className="cursor-pointer text-sm text-[var(--color-text-tertiary)]">🗂 Минали срещи с резултат · 7 дни · {pastDone.length}</summary>
            <ul className="mt-2 divide-y divide-white/5 text-sm">
              {pastDone.map((m) => (
                <li key={m.id} className="py-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span>{m.name}</span>
                    <span className="text-xs text-[var(--color-text-secondary)]">
                      {fmtSofia(m.at)} · {m.status === "completed" ? "✅ проведена" : m.status === "no_show" ? (eli ? "🙈 не се яви · Ели звъни" : "🙈 не се яви · за нов час") : m.status}
                    </span>
                  </div>
                  {m.status !== "no_show" && <MeetingRecording bookingId={m.id} url={m.recording_url} />}
                </li>
              ))}
            </ul>
          </details>
        )}

        <Section title={`💼 В тръбата · ${board.pipeline.length}`} tone="text-[var(--color-accent-cyan)]" hint={board.pipeline.length === 0 ? "Още нямаш картони на свое име. Ивайло ги дава от картона на клиента — „Отговорник“." : undefined}>
          {board.pipeline.map((r) => (
            <SalesCard key={r.id} row={r} mode="pipeline" isOwner={isOwner} />
          ))}
        </Section>

        {board.won.length > 0 && (
          <Section title={`🏆 Спечелени · 30 дни · ${board.won.length}`} tone="text-emerald-300">
            {board.won.map((r) => (
              <SalesCard key={r.id} row={r} mode="won" isOwner={isOwner} />
            ))}
          </Section>
        )}

        {board.lost.length > 0 && (
          <details className="rounded-2xl border border-white/10 p-3">
            <summary className="cursor-pointer text-sm text-[var(--color-text-tertiary)]">✕ Загубени · 30 дни · {board.lost.length}</summary>
            <div className="mt-3 space-y-3">
              {board.lost.map((r) => (
                <SalesCard key={r.id} row={r} mode="lost" isOwner={isOwner} />
              ))}
            </div>
          </details>
        )}
      </main>
    </div>
  );
}

function Section({ title, tone, hint, children }: { title: string; tone: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className={`${EK_H2} ${tone}`}>{title}</h2>
      {hint && <p className="-mt-1 text-xs text-[var(--color-text-tertiary)]">{hint}</p>}
      {children}
    </section>
  );
}

const STAT_COLOR = {
  cyan: "var(--color-accent-cyan)",
  amber: "rgb(252 211 77)",
  emerald: "rgb(110 231 183)",
  violet: "rgb(196 181 253)",
  rose: "rgb(253 164 175)",
} as const;

function Stat({ label, value, accent }: { label: string; value: number; accent: keyof typeof STAT_COLOR }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-1 py-3">
      <p className="text-2xl font-bold tabular-nums" style={{ color: STAT_COLOR[accent] }}>
        {value}
      </p>
      <p className="text-[10px] uppercase leading-tight tracking-[0.12em] text-[var(--color-text-tertiary)]">{label}</p>
    </div>
  );
}
