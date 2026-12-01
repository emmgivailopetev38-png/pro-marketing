import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { CopyPhone } from "@/components/ekip/CopyPhone";
import { EK_EMPTY } from "@/components/ekip/ui";
import { fmtSofia } from "@/lib/team/time";
import { NA_ZHIVO } from "@/lib/uebinar/na-zhivo";
import { MINALO, novoLabel, zarediNapomnyaniya } from "@/lib/team/napomnyaniya";
import { NAPOMNYANE_LABEL, NAPOMNYANE_OUTCOMES, type NapomnyaneRed, type RedStatus } from "@/lib/team/napomnyaniya-rules";
import { napomnyaneAction } from "./actions";

export const dynamic = "force-dynamic";

const CHIP: Record<RedStatus, { label: string; cls: string }> = {
  chaka: { label: "🔔 Звънни", cls: "border-amber-400/40 bg-amber-400/10 text-amber-200" },
  no_answer: { label: "📵 Не вдигна · пробвай пак", cls: "border-white/15 bg-white/5 text-[var(--color-text-secondary)]" },
  confirmed_webinar: { label: "✅ Ще дойде", cls: "border-emerald-400/40 bg-emerald-400/10 text-emerald-200" },
  declined_webinar: { label: "❌ Няма да дойде", cls: "border-rose-400/40 bg-rose-400/10 text-rose-200" },
};

const BTN: Record<string, string> = {
  confirmed_webinar: "border-emerald-400/50 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25",
  no_answer: "border-white/20 bg-white/5 text-[var(--color-text-primary)] hover:bg-white/10",
  declined_webinar: "border-rose-400/50 bg-rose-500/10 text-rose-100 hover:bg-rose-500/20",
};

function Red({ r, grupa }: { r: NapomnyaneRed; grupa: "novi" | "izpusnali" }) {
  const done = r.status === "confirmed_webinar" || r.status === "declined_webinar";
  return (
    <li className={`rounded-2xl border border-white/10 p-4 ${done ? "bg-white/[0.01] opacity-70" : "bg-white/[0.03]"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-lg font-bold leading-tight">{r.ime}</p>
          <p className="mt-1 flex items-center gap-2 text-xl">
            <a href={`tel:${r.telefon.replace(/\s+/g, "")}`} className="font-semibold tabular-nums text-[var(--color-accent-cyan)] underline-offset-2 hover:underline">
              📞 {r.telefon}
            </a>
            <CopyPhone phone={r.telefon} />
          </p>
        </div>
        <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${CHIP[r.status].cls}`}>{CHIP[r.status].label}</span>
      </div>
      {r.posledno && (
        <p className="mt-1 text-[11px] text-[var(--color-text-tertiary)]">
          Последно: {fmtSofia(r.posledno.at)}
          {r.posledno.by ? ` · ${r.posledno.by}` : ""}
          {r.opiti > 1 ? ` · ${r.opiti} обаждания` : ""}
        </p>
      )}
      <form action={napomnyaneAction} className="mt-3 grid grid-cols-3 gap-2">
        <input type="hidden" name="contact_id" value={r.id} />
        <input type="hidden" name="grupa" value={grupa} />
        {NAPOMNYANE_OUTCOMES.map((o) => (
          <button key={o} type="submit" name="outcome" value={o} className={`min-h-12 rounded-lg border px-2 py-2.5 text-sm font-semibold leading-tight ${BTN[o]}`}>
            {NAPOMNYANE_LABEL[o]}
          </button>
        ))}
      </form>
    </li>
  );
}

function Grupa({ title, hint, kazvash, rows, grupa }: { title: string; hint: string; kazvash: string; rows: NapomnyaneRed[]; grupa: "novi" | "izpusnali" }) {
  const ostavat = rows.filter((r) => r.status === "chaka").length;
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-bold">
          {title} <span className="text-sm font-normal text-[var(--color-text-tertiary)]">· {rows.length} души · остават {ostavat}</span>
        </h2>
        <p className="text-xs text-[var(--color-text-tertiary)]">{hint}</p>
        <p className="mt-1.5 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-[var(--color-text-secondary)]">
          <span className="font-semibold text-[var(--color-text-primary)]">Какво казваш: </span>
          {kazvash}
        </p>
      </div>
      {rows.length === 0 ? (
        <p className={EK_EMPTY}>Засега няма никого тук.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <Red key={r.id} r={r} grupa={grupa} />
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * /ekip/napomnyaniya — напомнянията преди уебинара (30.11.2026, Росенка).
 * Един екран: кого да звънне, телефонът и три бутона. Sales екипът и
 * мениджърът виждат същия списък и брояча горе.
 */
export default async function NapomnyaniyaPage() {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "napomnyaniya")) redirect(homeFor(actor.member));
  const [nav, s] = await Promise.all([ekipNav(actor), zarediNapomnyaniya()]);
  const novo = novoLabel();
  const b = s.broyach;

  return (
    <div className="mx-auto max-w-3xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="napomnyaniya" unread={nav.unread} />
      <main className="space-y-6 px-4 py-4">
        <div>
          <h1 className="font-display text-2xl font-bold leading-tight sm:text-[1.75rem]">🔔 Напомняния за уебинара</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Обучението „{NA_ZHIVO.name}“ е {NA_ZHIVO.dateLabel.charAt(0).toLowerCase() + NA_ZHIVO.dateLabel.slice(1)} в {NA_ZHIVO.platform}. Звънни, напомни и натисни какво ти каза човекът.
          </p>
        </div>

        <section className="rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.05] p-4">
          <p className="text-2xl font-bold">
            Потвърдили: <span className="text-emerald-300">{b.potvardili}</span> от {b.zvanni} звъннати
          </p>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            📵 не вдигнаха {b.nevdignali} · ❌ няма да дойдат {b.otkazali} · 🔔 остават {b.ostavat}
          </p>
        </section>

        <Grupa
          title={`🆕 Записани за новото обучение (${novo})`}
          hint="Записаха се за новото обучение. Напомни им да влязат."
          kazvash={`„Здравейте, обаждам се от екипа на Ивайло Петев. Записали сте се за безплатното обучение „${NA_ZHIVO.name}“ ${NA_ZHIVO.dayShort} в ${NA_ZHIVO.platform}. Само да Ви напомня. Ще успеете ли да влезете?“`}
          rows={s.novi}
          grupa="novi"
        />
        <Grupa
          title={`🔁 Изпуснаха миналия (${MINALO.label})`}
          hint="Бяха записани за миналото обучение, но не влязоха. Покани ги за новото."
          kazvash={`„Здравейте, обаждам се от екипа на Ивайло Петев. Бяхте записани за обучението „${NA_ZHIVO.name}“ миналата неделя. Правим го отново ${NA_ZHIVO.dayShort} в ${NA_ZHIVO.platform}. Записването е безплатно на ivailopetev.com. Ще успеете ли да влезете?“`}
          rows={s.izpusnali}
          grupa="izpusnali"
        />
      </main>
    </div>
  );
}
