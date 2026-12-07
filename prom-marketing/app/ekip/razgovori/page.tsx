import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { loadRazgovori, type RazgovorAnaliz, type RazgovorRow } from "@/lib/team/razgovori";
import { isTeamMeeting, uchebniRazgovori } from "@/lib/team/kalendar-rules";
import { fmtSofia } from "@/lib/team/time";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { CopyPhone } from "@/components/ekip/CopyPhone";
import { RequestAnaliz } from "@/components/ekip/RequestAnaliz";
import { SpodeliRazgovor } from "@/components/ekip/SpodeliRazgovor";
import { Biblioteka } from "@/components/ekip/Biblioteka";

export const dynamic = "force-dynamic";

const FAZI: Record<string, string> = {
  discovery: "Разпитване",
  pitch: "Представяне",
  vazrazheniya: "Възражения",
  zatvaryane: "Затваряне",
};

const STATUS: Record<string, { label: string; cls: string }> = {
  completed: { label: "✅ проведена", cls: "text-emerald-300" },
  no_show: { label: "🙈 не се яви", cls: "text-amber-300" },
  rejected: { label: "отказана", cls: "text-rose-300" },
};

function Ocenki({ ocenki }: { ocenki: Record<string, number> }) {
  const keys = Object.keys(ocenki);
  if (!keys.length) return null;
  return (
    <div className="grid gap-1.5 sm:grid-cols-2">
      {keys.map((k) => {
        const v = Math.max(0, Math.min(10, ocenki[k]));
        const color = v >= 7 ? "bg-emerald-400" : v >= 5 ? "bg-amber-400" : "bg-rose-400";
        return (
          <div key={k} className="text-xs">
            <div className="flex justify-between text-[var(--color-text-secondary)]">
              <span>{FAZI[k] ?? k}</span>
              <span className="tabular-nums font-semibold text-[var(--color-text-primary)]">{v}/10</span>
            </div>
            <div className="mt-0.5 h-1.5 rounded-full bg-white/10">
              <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${v * 10}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Razbor({ a }: { a: RazgovorAnaliz }) {
  return (
    <div className="mt-3 space-y-3 rounded-xl border border-violet-400/25 bg-violet-500/[0.05] p-3">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-200">🧠 Разборът на разговора</p>
      {a.obobshtenie && <p className="text-sm leading-snug">{a.obobshtenie}</p>}
      <Ocenki ocenki={a.ocenki} />
      {a.dobre.length > 0 && (
        <div>
          <p className="text-xs font-semibold">✅ Какво беше добре</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-[var(--color-text-secondary)]">
            {a.dobre.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
        </div>
      )}
      {a.za_podobrenie.length > 0 && (
        <div>
          <p className="text-xs font-semibold">🔧 Какво да подобри</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-[var(--color-text-secondary)]">
            {a.za_podobrenie.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
        </div>
      )}
      {a.citati.length > 0 && (
        <div>
          <p className="text-xs font-semibold">💬 От разговора</p>
          <ul className="mt-1 space-y-1 text-xs italic text-[var(--color-text-secondary)]">
            {a.citati.map((x, i) => (
              <li key={i} className="border-l-2 border-white/15 pl-2">
                „{x}“
              </li>
            ))}
          </ul>
        </div>
      )}
      {a.sledvashta_stapka && (
        <p className="rounded-lg border border-[var(--color-accent-cyan)]/30 bg-[var(--color-accent-cyan)]/[0.06] px-3 py-2 text-xs">
          👉 Следваща стъпка: {a.sledvashta_stapka}
        </p>
      )}
    </div>
  );
}

function Row({ m, uchebni = false, isOwner = false }: { m: RazgovorRow; uchebni?: boolean; isOwner?: boolean }) {
  const st = STATUS[m.status];
  const outcome = m.outcome?.title || (st ? st.label : null);
  const q = m.phone || m.email || m.name;
  return (
    <li className={`rounded-2xl border p-3 ${uchebni ? "border-amber-300/30 bg-amber-400/[0.04]" : "border-white/10 bg-white/[0.03]"}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-sm font-semibold">
          {uchebni && !isOwner ? (
            // учебният пример е за наблюдение — без телефона и картона на човека
            <span>{m.name}</span>
          ) : (
            <>
              <Link href={`/ekip/liidove?q=${encodeURIComponent(q)}`} className="hover:underline">
                {m.name}
              </Link>
              {m.phone && <CopyPhone phone={m.phone} className="ml-2" />}
            </>
          )}
        </p>
        <p className="text-[11px] text-[var(--color-text-tertiary)]">
          {fmtSofia(m.at)} · води <b className="text-[var(--color-text-secondary)]">{m.closer ?? "Ивайло"}</b>
        </p>
      </div>
      {outcome && <p className={`mt-0.5 text-xs ${st?.cls ?? "text-[var(--color-text-secondary)]"}`}>{outcome}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        {m.recording ? (
          <a href={m.recording} target="_blank" rel="noreferrer" className="rounded-md border border-emerald-400/50 px-2.5 py-1 font-semibold text-emerald-200">
            ▶ Запис
          </a>
        ) : (
          <span className="text-[var(--color-text-tertiary)]">без запис</span>
        )}
        {m.recording && !m.analiz && <RequestAnaliz bookingId={m.id} />}
        {isOwner && !m.closerId && m.recording && <SpodeliRazgovor bookingId={m.id} shared={m.spodelen === true} />}
        {m.analiz?.status === "pending" && <span className="text-violet-200">🧠 Анализът идва. Ще се появи тук.</span>}
        {m.analiz?.status === "failed" && <span className="text-rose-300">Анализът не стана. Ивайло ще го пусне пак.</span>}
      </div>
      {m.analiz?.status === "done" && <Razbor a={m.analiz} />}
    </li>
  );
}

/**
 * „🎙 Разговори“ (30.11.2026) — проведените срещи: записът, изходът и разборът.
 * Клоузърът вижда своите (и „Всички“), сетърът — срещите на екипа, мениджърът и собственикът — всички.
 */
export default async function RazgovoriPage({ searchParams }: { searchParams: Promise<{ v?: string; c?: string; b?: string }> }) {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "razgovori")) redirect(homeFor(actor.member));
  const sp = await searchParams;
  const [nav, data] = await Promise.all([ekipNav(actor), loadRazgovori()]);
  const me = actor.kind === "member" ? actor.member : null;
  const seesAll = actor.kind === "owner" || me?.role === "manager";
  const isCloser = me?.role === "sales";
  const closerIds = new Set(data.closers.map((c) => c.id));
  const scope = isCloser && sp.v !== "all" ? "mine" : "all";

  const isOwner = actor.kind === "owner";
  // „🎓 Разговорите на Ивайло · за пример“ — виждат ги всички с модула, отделно от списъка.
  const uchebni = uchebniRazgovori(data.rows);
  const uchebniIds = new Set(uchebni.map((m) => m.id));
  let list = (seesAll ? data.rows : data.rows.filter((m) => isTeamMeeting(m, closerIds))).filter((m) => !uchebniIds.has(m.id));
  if (scope === "mine" && me) list = list.filter((m) => m.closerId === me.id);
  const pick = sp.c && closerIds.has(sp.c) ? sp.c : null;
  if (pick) list = list.filter((m) => m.closerId === pick);
  const withRec = list.filter((m) => m.recording).length;
  const done = list.filter((m) => m.analiz?.status === "done").length;

  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1.5 text-xs font-semibold ${on ? "border-[var(--color-accent-cyan)]/60 bg-[var(--color-accent-cyan)]/15 text-[var(--color-accent-cyan)]" : "border-white/10 text-[var(--color-text-secondary)]"}`;

  return (
    <div className="mx-auto max-w-4xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="razgovori" unread={nav.unread} />
      <main className="space-y-5 px-4 py-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold leading-tight sm:text-[1.75rem]">🎙 Разговори</h1>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Проведените срещи от последните 60 дни, най-новите отгоре. Пусни записа, виж как е минала и какво да подобриш следващия път.
            </p>
            <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
              🧠 AI разборът тук е бърза самопроверка. Истинският разбор е на живо, на{" "}
              <Link href="/ekip/trenirovka" className="text-[var(--color-accent-cyan)] hover:underline">
                лична сесия при Рей и екипа →
              </Link>
            </p>
            <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">
              {list.length} срещи · {withRec} със запис · {done} с разбор
            </p>
            <a href="#biblioteka" className="mt-1 inline-block text-xs font-semibold text-[var(--color-accent-cyan)] hover:underline">
              📚 Библиотека с разговори — всички записи с урок ↓
            </a>
          </div>
          <nav className="flex flex-wrap gap-1.5" aria-label="Изглед">
            {isCloser && (
              <Link href="/ekip/razgovori" className={chip(scope === "mine" && !pick)}>
                Моите
              </Link>
            )}
            <Link href="/ekip/razgovori?v=all" className={chip(scope === "all" && !pick)}>
              Всички
            </Link>
            {data.closers.map((c) => (
              <Link key={c.id} href={`/ekip/razgovori?v=all&c=${c.id}`} className={chip(pick === c.id)}>
                {c.name}
              </Link>
            ))}
          </nav>
        </div>

        {uchebni.length > 0 && (
          <section className="space-y-2" aria-label="Разговорите на Ивайло за пример">
            <div>
              <h2 className="text-base font-semibold">🎓 Разговорите на Ивайло · за пример</h2>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Ивайло ги споделя с целия екип. Пусни записа, прочети разбора и вземи урока за своите срещи.
              </p>
            </div>
            <ul className="space-y-2">
              {uchebni.map((m) => (
                <Row key={m.id} m={m} uchebni isOwner={isOwner} />
              ))}
            </ul>
          </section>
        )}

        {list.length === 0 ? (
          <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-[var(--color-text-tertiary)]">Тук още няма проведени срещи.</p>
        ) : (
          <ul className="space-y-2">
            {list.map((m) => (
              <Row key={m.id} m={m} isOwner={isOwner} />
            ))}
          </ul>
        )}

        <Biblioteka filter={sp.b} />
      </main>
    </div>
  );
}
