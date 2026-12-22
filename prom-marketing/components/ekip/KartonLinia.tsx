import { izhodNaObazhdane, izhodNaSreshta, linkNaAkt, poDni, tekstNaAkt, tipEtiket, type KartonAkt, type KartonSreshta, type VremeRed } from "@/lib/team/karton-rules";
import type { NoteViewer } from "@/lib/team/sreshta-belezhki";
import { MeetingNotes } from "./MeetingNotes";
import { PokazhiVsichko } from "./PokazhiVsichko";
import { bukvalRed } from "@/lib/team/bukval-rules";
import { ekBadge } from "./ui";

const TZ = "Europe/Sofia";
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
const denEtiket = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString("bg-BG", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

function Akt({ a }: { a: KartonAkt }) {
  const link = linkNaAkt(a);
  const tekst = tekstNaAkt(a);
  const izhod = izhodNaObazhdane(a);
  const zaglavie = (a.title ?? "").trim();
  return (
    <li className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm">
        <span className="tabular-nums text-xs text-[var(--color-text-tertiary)]">{hhmm(a.at)}</span>
        <span className="font-semibold">{tipEtiket(a.type)}</span>
        {izhod && <span className={ekBadge("neutral")}>{izhod}</span>}
        {a.by && <span className="text-[11px] text-[var(--color-text-tertiary)]">· {a.by}</span>}
      </p>
      {zaglavie && <p className="mt-0.5 break-words text-sm text-[var(--color-text-secondary)]">{zaglavie}</p>}
      {tekst && tekst !== zaglavie && (
        <div className="mt-1">
          <PokazhiVsichko text={tekst} lines={6} className="text-xs text-[var(--color-text-secondary)]" />
        </div>
      )}
      {link && (
        <a href={link} target="_blank" rel="noreferrer" className="mt-1 inline-block break-all text-xs text-[var(--color-accent-cyan)] underline">
          🔗 {link.length > 70 ? `${link.slice(0, 70)}…` : link}
        </a>
      )}
    </li>
  );
}

function Sreshta({ s, now, canNote, noteViewer }: { s: KartonSreshta; now: Date; canNote: boolean; noteViewer: NoteViewer | null }) {
  const iz = izhodNaSreshta(s.status, s.at, now);
  const predstoi = new Date(s.at).getTime() > now.getTime();
  return (
    <li id={`b-${s.id}`} className="scroll-mt-24 rounded-xl border border-[var(--color-accent-cyan)]/30 bg-[var(--color-accent-cyan)]/[0.05] p-3">
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm">
        <span className="tabular-nums text-xs text-[var(--color-text-tertiary)]">{hhmm(s.at)}</span>
        <span className="font-semibold">🤝 Среща · {s.minutes} мин</span>
        <span className={ekBadge(iz.ton)}>{iz.label}</span>
      </p>
      <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
        води <b>{s.closer ?? "Ивайло"}</b>
        {s.bukval ? ` · ${bukvalRed(s.bukval, s.poredna, s.bookedBy)}` : s.bookedBy ? ` · записа ${s.bookedBy}` : ""}
      </p>
      <div className="mt-1 flex flex-wrap gap-3 text-xs">
        {s.recording ? (
          <a href={s.recording} target="_blank" rel="noreferrer" className="text-[var(--color-accent-cyan)] underline">
            🎥 записът
          </a>
        ) : (
          !predstoi && s.status === "completed" && <span className="text-[var(--color-text-tertiary)]">🎥 няма закачен запис</span>
        )}
        {!predstoi && canNote && (
          <a href={`?demo=1&b=${s.id}#demo`} className="font-semibold text-violet-300 underline">
            🎁 Поръчай демо
          </a>
        )}
        {predstoi && s.meetUrl && (
          <a href={s.meetUrl} target="_blank" rel="noreferrer" className="text-emerald-300 underline">
            🎥 Meet линкът
          </a>
        )}
      </div>
      <MeetingNotes bookingId={s.id} notes={s.notes} viewer={noteViewer} canWrite={canNote} />
    </li>
  );
}

/** Историята на човека по дни, най-новото горе — записите от картона и срещите заедно. */
export function KartonLinia({ redove, now, canNote, noteViewer }: { redove: VremeRed[]; now: Date; canNote: boolean; noteViewer: NoteViewer | null }) {
  if (redove.length === 0) return <p className="text-sm text-[var(--color-text-secondary)]">Още няма нищо записано за този човек.</p>;
  return (
    <ol className="space-y-4">
      {poDni(redove).map((d) => (
        <li key={d.den}>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-tertiary)]">{denEtiket(d.den)}</p>
          <ul className="space-y-2">
            {d.redove.map((r) =>
              r.kind === "sreshta" ? (
                <Sreshta key={`s-${r.sreshta.id}`} s={r.sreshta} now={now} canNote={canNote} noteViewer={noteViewer} />
              ) : (
                <Akt key={`a-${r.akt.id}`} a={r.akt} />
              )
            )}
          </ul>
        </li>
      ))}
    </ol>
  );
}

