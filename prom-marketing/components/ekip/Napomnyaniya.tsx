import { CopyPhone } from "@/components/ekip/CopyPhone";
import { EK_EMPTY } from "@/components/ekip/ui";
import { fmtSofia } from "@/lib/team/time";
import { NA_ZHIVO } from "@/lib/uebinar/na-zhivo";
import {
  NAPOMNYANE_LABEL,
  NAPOMNYANE_OUTCOMES,
  POPRAVKA_MIN,
  skriptNapomnyane,
  type NapomnyaneRed,
  type RedStatus,
} from "@/lib/team/napomnyaniya-rules";
import { napomnyaneAction } from "@/app/ekip/napomnyaniya/actions";
import { PratiNaUebinaraForma } from "@/components/ekip/PratiNaUebinara";

/** Частите на /ekip/napomnyaniya: картата „Какво казваш“, групата и редът с бутоните. */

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

const telHref = (t: string) => `tel:${t.replace(/[^\d+]/g, "")}`;

export function Red({ r, grupa }: { r: NapomnyaneRed; grupa: "novi" | "izpusnali" }) {
  const done = r.status === "confirmed_webinar" || r.status === "declined_webinar";
  return (
    <li className={`rounded-2xl border border-white/10 p-4 ${done ? "bg-white/[0.015]" : "bg-white/[0.03]"}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xl font-bold leading-tight">{r.ime}</p>
          {r.pratenOt && <p className="text-[11px] text-[var(--color-text-tertiary)]">🎓 пратен от {r.pratenOt}</p>}
        </div>
        <span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${CHIP[r.status].cls}`}>{CHIP[r.status].label}</span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <a
          href={telHref(r.telefon)}
          className="inline-flex min-h-12 min-w-[9.5rem] flex-1 items-center whitespace-nowrap justify-center rounded-xl border border-cyan-400/50 bg-cyan-400/15 px-4 text-lg font-bold text-cyan-100 active:bg-cyan-400/30"
        >
          📞 Обади се
        </a>
        <span className="flex items-center gap-1 text-base font-semibold tabular-nums text-[var(--color-text-secondary)]">
          {r.telefon}
          <CopyPhone phone={r.telefon} />
        </span>
      </div>
      {r.posledno && r.status !== "chaka" && (
        <p className="mt-3 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm">
          <b>Отбелязано: {NAPOMNYANE_LABEL[r.status]}</b>
          <span className="text-[var(--color-text-tertiary)]">
            {" "}
            · {fmtSofia(r.posledno.at)}
            {r.posledno.by ? ` · ${r.posledno.by}` : ""}
            {r.opiti > 1 ? ` · ${r.opiti} обаждания` : ""}
          </span>
          <span className="mt-0.5 block text-xs text-[var(--color-text-tertiary)]">Сбъркан бутон? Натисни верния до {POPRAVKA_MIN} минути — поправя се.</span>
        </p>
      )}
      <form action={napomnyaneAction} className="mt-3 grid grid-cols-3 gap-2">
        <input type="hidden" name="contact_id" value={r.id} />
        <input type="hidden" name="grupa" value={grupa} />
        {NAPOMNYANE_OUTCOMES.map((o) => (
          <button
            key={o}
            type="submit"
            name="outcome"
            value={o}
            aria-pressed={r.status === o}
            className={`min-h-12 rounded-xl border px-1.5 py-2 text-sm font-semibold leading-tight ${BTN[o]} ${r.status === o ? "ring-2 ring-white/70" : ""}`}
          >
            {NAPOMNYANE_LABEL[o]}
          </button>
        ))}
      </form>
      {/* „🔁 Изпуснаха миналия“ (01.12.2026, Сезер): с едно натискане — за новото издание. */}
      {grupa === "izpusnali" && <PratiNaUebinaraForma contactId={r.id} imaImeil={!!r.imaImeil} />}
    </li>
  );
}

export function Grupa({
  title,
  hint,
  kazvash,
  rows,
  grupa,
  prazno,
}: {
  title: string;
  hint?: string;
  kazvash?: string;
  rows: NapomnyaneRed[];
  grupa: "novi" | "izpusnali";
  prazno: string;
}) {
  const ostavat = rows.filter((r) => r.status === "chaka").length;
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-bold">
          {title} <span className="text-sm font-normal text-[var(--color-text-tertiary)]">· {rows.length} души · остават {ostavat}</span>
        </h2>
        {hint && <p className="text-xs text-[var(--color-text-tertiary)]">{hint}</p>}
        {kazvash && (
          <p className="mt-1.5 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-[var(--color-text-secondary)]">
            <span className="font-semibold text-[var(--color-text-primary)]">Какво казваш: </span>
            {kazvash}
          </p>
        )}
      </div>
      {rows.length === 0 ? (
        <p className={EK_EMPTY}>{prazno}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <Red key={r.id} r={r} grupa={grupa} />
          ))}
        </ul>
      )}
    </section>
  );
}

/** „📞 Какво казваш“ — винаги най-горе; за ролята „napomnyane“ отворена. */
export function KakvoKazvash({ ime, otvorena }: { ime: string; otvorena: boolean }) {
  const s = skriptNapomnyane({ ime, obuchenie: NA_ZHIVO.name, denGovorimo: NA_ZHIVO.dayGovorimo });
  return (
    <details open={otvorena} className="group rounded-2xl border border-cyan-400/30 bg-cyan-400/[0.05] p-4">
      <summary className="cursor-pointer list-none text-xl font-bold">
        📞 Какво казваш <span className="text-sm font-normal text-[var(--color-text-tertiary)] group-open:hidden">· натисни да видиш</span>
      </summary>
      <div className="mt-3 space-y-3 text-lg leading-snug">
        <p className="rounded-xl bg-black/20 p-3">
          „{s.otvaryane.map((l, i) => (
            <span key={i}>
              {l}
              {i < s.otvaryane.length - 1 && <br />}
            </span>
          ))}“
        </p>
        <p>
          ✅ <b>Казва „да“</b> → „{s.da}“ → натискаш <b>„Ще дойде“</b>.
        </p>
        <p>
          ❌ <b>Казва „не мога“</b> → „{s.ne}“ → натискаш <b>„Няма да дойде“</b>.
        </p>
        <p>
          📵 <b>Не вдига</b> → натискаш <b>„Не вдигна“</b> и пробваш още веднъж по-късно.
        </p>
        <p>
          ❓ <b>Пита нещо (цена, какво е)</b> → „{s.pita}“
        </p>
      </div>
    </details>
  );
}

