"use client";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { salesAction, salesDnevnikAction } from "@/app/ekip/prodazhbi/actions";
import { DnevnikForm } from "@/components/admin/clients/DnevnikForm";
import { CopyPhone } from "./CopyPhone";
import { STAGE_COLOR, STAGE_LABEL, type ContactStage } from "@/lib/contacts/types";
import { moodOf, REMIND_PRESETS } from "@/lib/contacts/dnevnik";
import { SERVICE_TYPES, SERVICE_TYPE_LABEL } from "@/lib/team/service-types";
import type { SalesRow } from "@/lib/team/sales";
import type { EkipActionResult } from "@/lib/team/types";
import { ago } from "@/lib/team/time";
import { briefLines, type BriefSegment } from "@/lib/team/brief-rules";
import { PayLinks } from "./PayLinks";
import { PokazhiVsichko } from "./PokazhiVsichko";
import { ZatopliPanel } from "./Zatoplyane";
import { ProduktChip } from "./ProduktChip";
import { PlashtaneFields } from "./PlashtaneFields";

/**
 * Един картон в таблото на продавача. Отгоре кой е и докъде е, после
 * бутоните: записах разговор · оферта · спечелен · загубен · напомняне ·
 * предай на Ивайло. Картата не изчезва след действие — човекът вижда какво е
 * станало и решава нататък.
 */

const PANEL = "rounded-2xl border border-white/10 bg-white/[0.03] p-4";
const FIELD =
  "w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-tertiary)]";
const STAGES: ContactStage[] = ["contacted", "discovery", "presentation_sent", "offer_sent", "negotiating"];

function when(iso: string): string {
  return new Date(iso).toLocaleString("bg-BG", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Sofia" });
}

function Submit({ children, tone = "plain" }: { children: React.ReactNode; tone?: "plain" | "go" | "win" | "bad" }) {
  const { pending } = useFormStatus();
  const cls =
    tone === "go"
      ? "border-[var(--color-accent-cyan)]/50 text-[var(--color-accent-cyan)]"
      : tone === "win"
        ? "border-emerald-400/50 text-emerald-300"
        : tone === "bad"
          ? "border-rose-400/40 text-rose-300"
          : "border-white/15 text-[var(--color-text-secondary)]";
  return (
    <button type="submit" disabled={pending} className={`rounded-xl border px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${cls}`}>
      {pending ? "…" : children}
    </button>
  );
}

function Seg({ s }: { s: BriefSegment }) {
  if (s.kind === "link")
    return (
      <a href={s.href} target="_blank" rel="noreferrer" className="break-all text-[var(--color-accent-cyan)] underline">
        {s.label}
      </a>
    );
  if (s.kind === "bold") return <b className="text-[var(--color-text-primary)]">{s.text}</b>;
  return <>{s.text}</>;
}

/**
 * Брифът от Ивайло (05.11.2026: „всичко да е в системата, в неговата система да си е“):
 * кой е човекът, оферта, възражения дословно с линк към записа, къде се изгуби,
 * как да го отвори. Свит по подразбиране — отваря се с един клик на картата.
 */
function BriefBox({ brief }: { brief: NonNullable<SalesRow["brief"]> }) {
  const lines = briefLines(brief.body);
  return (
    <details className="rounded-xl border border-amber-400/30 bg-amber-400/5 px-3 py-2">
      <summary className="cursor-pointer select-none text-xs font-semibold text-amber-200">
        {brief.title} · {when(brief.at)}
      </summary>
      <div className="mt-2 max-h-[28rem] space-y-1 overflow-y-auto text-[12px] leading-snug text-[var(--color-text-secondary)]">
        {lines.map((l, i) => {
          if (l.kind === "blank") return <div key={i} className="h-1" />;
          if (l.kind === "h")
            return (
              <p key={i} className={`font-semibold text-[var(--color-text-primary)] ${l.level === 3 ? "mt-2 text-[12px]" : "mt-3 text-[13px]"}`}>
                {l.segments.map((s, j) => (
                  <Seg key={j} s={s} />
                ))}
              </p>
            );
          return (
            <p key={i} className="whitespace-pre-wrap break-words">
              {l.segments.map((s, j) => (
                <Seg key={j} s={s} />
              ))}
            </p>
          );
        })}
      </div>
    </details>
  );
}

function Result({ res }: { res: EkipActionResult | null }) {
  if (!res) return null;
  return <p className={`mt-2 text-xs ${res.ok ? "text-emerald-300" : "text-red-300"}`}>{res.message ?? res.error}</p>;
}

type Panel = "none" | "dnevnik" | "offer" | "won" | "lost" | "remind" | "handoff" | "stage" | "zatopli";

export function SalesCard({ row, mode, isOwner = false }: { row: SalesRow; mode: "today" | "overdue" | "handed" | "pipeline" | "won" | "lost"; isOwner?: boolean }) {
  const [panel, setPanel] = useState<Panel>("none");
  const [res, act] = useActionState(salesAction, null);
  const color = STAGE_COLOR[row.stage as ContactStage] ?? "#879cba";
  const mood = moodOf(row.mood);
  const closed = row.stage === "won" || row.stage === "lost";
  const toggle = (p: Panel) => setPanel((cur) => (cur === p ? "none" : p));

  return (
    <article id={`sales-${row.id}`} className={PANEL} style={{ borderColor: mode === "overdue" ? "rgba(251,113,133,.35)" : mode === "today" ? "rgba(252,211,77,.35)" : undefined }}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold leading-snug">
            {row.full_name ?? row.company ?? "Без име"}
            {mood && (
              <span className="ml-2 text-base" title={mood.label}>
                {mood.emoji}
              </span>
            )}
          </h3>
          <p className="mt-0.5 text-xs text-[var(--color-text-tertiary)]">
            <ProduktChip produkt={row.produkt} small className="mr-1.5 align-middle" />
            {[row.company, row.business].filter(Boolean).join(" · ") || "—"}
            {row.deal_value_eur != null ? ` · ${row.deal_value_eur.toLocaleString("bg-BG")} €` : ""}
          </p>
        </div>
        <span className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: `${color}1a`, color, border: `1px solid ${color}55` }}>
          {STAGE_LABEL[row.stage as ContactStage] ?? row.stage}
        </span>
      </header>

      <div className="mt-2 flex flex-wrap gap-2 text-xs">
        {row.phone && (
          <a href={`tel:${row.phone}`} className="rounded-full border border-[var(--color-accent-cyan)]/40 px-3 py-1 font-semibold text-[var(--color-accent-cyan)]">
            📞 {row.phone}
          </a>
        )}
        {row.phone && <CopyPhone phone={row.phone} className="rounded-full px-2.5" />}
        {row.email && (
          <a href={`mailto:${row.email}`} className="rounded-full border border-white/10 px-3 py-1 text-[var(--color-text-secondary)]">
            ✉️ {row.email}
          </a>
        )}
        {isOwner && (
          <a href={`/admin/clients/${row.id}`} className="rounded-full border border-white/10 px-3 py-1 text-[var(--color-text-tertiary)]">
            картонът
          </a>
        )}
      </div>

      {mode !== "won" && mode !== "lost" && <PayLinks contactId={row.id} email={row.email} />}

      <div className="mt-2 space-y-1 text-xs text-[var(--color-text-secondary)]">
        {row.next_followup_at && (
          <p>
            🔔 да го чуя: <b className={mode === "overdue" ? "text-rose-300" : "text-amber-200"}>{when(row.next_followup_at)}</b>
          </p>
        )}
        {row.next_meeting && (
          <p>
            📅 среща: <b className="text-emerald-300">{when(row.next_meeting)}</b>
            {row.next_meeting_url && (
              <>
                {" · "}
                <a href={row.next_meeting_url} target="_blank" rel="noreferrer" className="text-[var(--color-accent-cyan)] underline">
                  ▶ Meet
                </a>
              </>
            )}
          </p>
        )}
        {row.next_meeting_note && (
          <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/5 px-2 py-1 text-[11px] leading-snug text-emerald-100">
            <PokazhiVsichko prefix="📝 При записването: " text={row.next_meeting_note} lines={3} />
          </div>
        )}
        {row.promises.length > 0 && (
          <ul className="space-y-0.5">
            {row.promises.slice(0, 4).map((p) => (
              <li key={p.id}>
                {p.who === "them" ? "🤝 той обеща:" : "🫡 аз обещах:"} {p.text}
              </li>
            ))}
          </ul>
        )}
        {row.last_activity && (
          <p className="text-[11px] text-[var(--color-text-tertiary)]">
            {row.last_activity.by ?? "—"} · {row.last_activity.title} · {ago(row.last_activity.at)}
          </p>
        )}
        {/* „История на лийда“ (30.11.2026): какво е разказал търговецът след всеки разговор. */}
        {row.stories.length > 0 && (
          <div aria-label="История на разговорите" className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-sky-200/80">
              📝 История на разговорите{row.stories.length > 1 ? ` · ${row.stories.length}` : ""}
            </p>
            {/* Цялата история в кутия със скрол (11.12.2026, Тео: „няма скрол и по-старите бележки се скриват“). */}
            <div tabIndex={0} className="max-h-80 space-y-1 overflow-y-auto overscroll-contain pr-1">
            {row.stories.map((s, i) => (
              <div key={`${s.at}-${i}`} className="rounded-lg border border-sky-400/25 bg-sky-400/[0.06] px-2 py-1 text-[11px] leading-snug">
                <p className="text-[10px] text-[var(--color-text-tertiary)]">
                  {when(s.at)} · {s.by ?? "—"}
                  {s.title ? ` · ${s.title}` : ""}
                </p>
                <PokazhiVsichko text={s.text} lines={3} className="text-[var(--color-text-primary)]" />
              </div>
            ))}
            </div>
            {/* На телефона кутията със скрол не личи (15.12.2026) — казваме, че по-старите са вътре. */}
            {row.stories.length > 3 && <p className="text-[10px] text-[var(--color-text-tertiary)]">↕ Всички {row.stories.length} са тук: превърти в кутията за по-старите.</p>}
          </div>
        )}
        {row.brief && <BriefBox brief={row.brief} />}
      </div>

      {!closed && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          <button type="button" onClick={() => toggle("dnevnik")} className="rounded-xl border border-[var(--color-accent-cyan)]/50 px-3 py-2 text-xs font-semibold text-[var(--color-accent-cyan)]">
            ✍️ Записах разговор
          </button>
          <button type="button" onClick={() => toggle("offer")} className="rounded-xl border border-amber-400/40 px-3 py-2 text-xs font-semibold text-amber-200">
            💎 Пратих оферта
          </button>
          <button type="button" onClick={() => toggle("won")} className="rounded-xl border border-emerald-400/50 px-3 py-2 text-xs font-semibold text-emerald-300">
            🏆 Спечелен
          </button>
          <button type="button" onClick={() => toggle("remind")} className="rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-[var(--color-text-secondary)]">
            🔔 Чуване
          </button>
          {/* 07.12.2026, оперативката: „ще помисля“ / не се яви → между обажданията нещо за гледане. */}
          <button
            type="button"
            aria-expanded={panel === "zatopli"}
            onClick={() => toggle("zatopli")}
            className="rounded-xl border border-orange-400/50 bg-orange-500/10 px-3 py-2 text-xs font-semibold text-orange-100"
          >
            🔥 Затопли
          </button>
          <button type="button" onClick={() => toggle("stage")} className="rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-[var(--color-text-secondary)]">
            🔄 Етап
          </button>
          <button type="button" onClick={() => toggle("lost")} className="rounded-xl border border-rose-400/30 px-3 py-2 text-xs font-semibold text-rose-300">
            ✕ Загубен
          </button>
          {!isOwner && (
            <button type="button" onClick={() => toggle("handoff")} className="rounded-xl border border-violet-400/40 px-3 py-2 text-xs font-semibold text-violet-200">
              🤝 На Ивайло
            </button>
          )}
        </div>
      )}

      {panel === "zatopli" && (
        <div className="mt-3">
          <ZatopliPanel ime={row.full_name} />
        </div>
      )}

      {panel === "dnevnik" && (
        <div className="mt-3 rounded-xl border border-white/10 p-3">
          <DnevnikForm contactId={row.id} compact action={salesDnevnikAction} onSaved={() => setPanel("none")} />
        </div>
      )}

      {panel === "offer" && (
        <form action={act} className="mt-3 space-y-2 rounded-xl border border-amber-400/20 p-3">
          <input type="hidden" name="contact_id" value={row.id} />
          <input type="hidden" name="action" value="offer" />
          <div className="grid grid-cols-2 gap-2">
            <input name="deal_value" inputMode="decimal" placeholder="сума в € (с ДДС)" defaultValue={row.deal_value_eur ?? ""} className={FIELD} />
            <select name="remind_preset" defaultValue="3d" className={FIELD}>
              {REMIND_PRESETS.map((r) => (
                <option key={r.key} value={r.key}>
                  чуване {r.label}
                </option>
              ))}
            </select>
          </div>
          <input name="note" placeholder="какво съдържа офертата, с една дума" className={FIELD} />
          <Submit tone="go">Запиши офертата</Submit>
        </form>
      )}

      {panel === "won" && (
        <form action={act} className="mt-3 space-y-2 rounded-xl border border-emerald-400/20 p-3">
          <input type="hidden" name="contact_id" value={row.id} />
          <input type="hidden" name="action" value="won" />
          <select name="service_type" required defaultValue="" className={FIELD}>
            <option value="" disabled>
              вид услуга — по нея е комисионната
            </option>
            {SERVICE_TYPES.map((t) => (
              <option key={t} value={t}>
                {SERVICE_TYPE_LABEL[t]}
              </option>
            ))}
          </select>
          <input name="deal_value" inputMode="decimal" placeholder="сума на сделката в € (с ДДС)" defaultValue={row.deal_value_eur ?? ""} className={FIELD} />
          <PlashtaneFields />
          <input name="note" placeholder="какво точно купи, кога стартира" className={FIELD} />
          <Submit tone="win">🏆 Отбележи спечелен</Submit>
        </form>
      )}

      {panel === "lost" && (
        <form action={act} className="mt-3 space-y-2 rounded-xl border border-rose-400/20 p-3">
          <input type="hidden" name="contact_id" value={row.id} />
          <input type="hidden" name="action" value="lost" />
          <input name="note" placeholder="защо — с негови думи, за да се учим" className={FIELD} />
          <Submit tone="bad">Отбележи загубен</Submit>
        </form>
      )}

      {panel === "remind" && (
        <form action={act} className="mt-3 space-y-2 rounded-xl border border-white/10 p-3">
          <input type="hidden" name="contact_id" value={row.id} />
          <input type="hidden" name="action" value="remind" />
          <div className="grid grid-cols-2 gap-2">
            <select name="remind_preset" defaultValue="tomorrow" className={FIELD}>
              {REMIND_PRESETS.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label}
                </option>
              ))}
            </select>
            <input type="datetime-local" name="remind_at" className={FIELD} title="или точен ден и час" />
          </div>
          <input name="note" placeholder="за какво ще говорите" className={FIELD} />
          <Submit>Запиши напомняне</Submit>
        </form>
      )}

      {panel === "stage" && (
        <form action={act} className="mt-3 flex flex-wrap gap-2 rounded-xl border border-white/10 p-3">
          <input type="hidden" name="contact_id" value={row.id} />
          <input type="hidden" name="action" value="stage" />
          <select name="stage" defaultValue={row.stage} className={`${FIELD} max-w-xs`}>
            {STAGES.map((st) => (
              <option key={st} value={st}>
                {STAGE_LABEL[st]}
              </option>
            ))}
          </select>
          <Submit>Смени етапа</Submit>
        </form>
      )}

      {panel === "handoff" && (
        <form action={act} className="mt-3 space-y-2 rounded-xl border border-violet-400/20 p-3">
          <input type="hidden" name="contact_id" value={row.id} />
          <input type="hidden" name="action" value="handoff" />
          <input type="datetime-local" name="retry_at" className={FIELD} title="докога Ивайло да звънне" />
          <input name="note" placeholder="какво каза човекът и защо е за Ивайло" className={FIELD} />
          <Submit>🤝 Предай на Ивайло</Submit>
        </form>
      )}

      <Result res={res} />
    </article>
  );
}
