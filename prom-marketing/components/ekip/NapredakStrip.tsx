import Link from "next/link";
import { Suspense, cache } from "react";
import { loadNapredak } from "@/lib/team/napredak";
import type { TeamActor } from "@/lib/team/session";
import { DUE_TONE_COLOR } from "@/lib/team/tasks-rules";

/**
 * Едно четене на заявка (React cache) — страницата го пуска в началото
 * (preloadNapredakStrip), успоредно със своите данни, а лентата после само
 * взема готовото. До 30.11.2026 лентата започваше да чете чак след като
 * опашката на /ekip свърши — още ~0,5–1 s отгоре на всяко зареждане.
 */
const loadStrip = cache((days: number, actorName: string, actorKind: "owner" | "member", memberId: string | null, memberRole: string | null) =>
  loadNapredak({
    days,
    actorName,
    actorKind,
    memberId,
    memberRole: (memberRole ?? null) as Parameters<typeof loadNapredak>[0]["memberRole"],
  })
);

function stripFor(actor: TeamActor, days: number) {
  return loadStrip(days, actor.name, actor.kind, actor.member?.id ?? null, actor.member?.role ?? null);
}

/** Пуска четенето на лентата отсега, без да чака (виж loadStrip). */
export function preloadNapredakStrip(actor: TeamActor, days = 7): void {
  stripFor(actor, days).catch(() => undefined);
}

/**
 * „Моят напредък“ на всяко работно табло (звънене, проекти, продажби): шест
 * числа за последните 7 дни с промяната спрямо предходната седмица и първият
 * извод. Пълното табло е на /ekip/napredak. Ако числата не се заредят,
 * лентата просто не се показва — таблото не бива да пада заради нея.
 * В Suspense: ако закъснее, страницата не я чака — лентата идва след нея.
 */
export function NapredakStrip({ actor, days = 7 }: { actor: TeamActor; days?: number }) {
  return (
    <Suspense fallback={null}>
      <NapredakStripInner actor={actor} days={days} />
    </Suspense>
  );
}

async function NapredakStripInner({ actor, days }: { actor: TeamActor; days: number }) {
  let data;
  try {
    data = await stripFor(actor, days);
  } catch {
    return null;
  }
  const me = data.me;
  const c = me.cur;
  const role = actor.member?.role ?? "owner";
  const caller = role === "owner" || role === "setter" || role === "sales" || c.volume.calls > 0;

  const items: Array<{ label: string; value: number; delta: number | null; color?: string }> = [
    ...(caller
      ? [
          { label: "обаждания", value: c.volume.calls, delta: me.deltas.calls },
          { label: "говорихме", value: c.volume.talked, delta: me.deltas.talked },
          { label: "срещи", value: c.meetings.booked, delta: me.deltas.meetings },
        ]
      : []),
    { label: "готови задачи", value: c.tasksDone, delta: me.deltas.tasksDone },
    { label: "отворени", value: me.tasks.open, delta: null },
    { label: "закъснели", value: me.tasks.overdue, delta: null, color: me.tasks.overdue > 0 ? DUE_TONE_COLOR.red : DUE_TONE_COLOR.green },
  ];

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[10px] uppercase tracking-[0.15em] text-[var(--color-text-tertiary)]">📈 Моят напредък · последните {days} дни</p>
        <Link href="/ekip/napredak" className="text-[11px] text-[var(--color-accent-cyan)] underline-offset-2 hover:underline">
          цялото табло →
        </Link>
      </div>
      <div className={`mt-2 grid gap-2 text-center ${items.length > 4 ? "grid-cols-3 sm:grid-cols-6" : "grid-cols-3"}`}>
        {items.map((it) => (
          <div key={it.label} className="rounded-xl border border-white/10 px-1 py-2">
            <p className="text-xl font-bold" style={{ color: it.color ?? "var(--color-text-primary)" }}>
              {it.value}
            </p>
            <p className="text-[10px] uppercase leading-tight tracking-[0.1em] text-[var(--color-text-tertiary)]">{it.label}</p>
            {it.delta !== null && <p className="text-[10px]" style={{ color: it.delta > 0 ? "#35c08c" : it.delta < 0 ? "#e2574e" : "var(--color-text-tertiary)" }}>{it.delta > 0 ? `▲ ${it.delta}%` : it.delta < 0 ? `▼ ${Math.abs(it.delta)}%` : "="}</p>}
          </div>
        ))}
      </div>
      {me.insights[0] && <p className="mt-2 text-xs text-[var(--color-text-secondary)]">💡 {me.insights[0]}</p>}
    </section>
  );
}
