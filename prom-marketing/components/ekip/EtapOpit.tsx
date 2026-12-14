import Link from "next/link";
import { etapLabel } from "@/lib/team/etapi";
import { MAX_OPITI, opitEtiket } from "@/lib/team/opiti-rules";

function kratko(iso: string): string {
  return new Date(iso).toLocaleString("bg-BG", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Sofia",
  });
}

/**
 * Редът „Етап · Опит N от 7 · следващ · Картон →“ на всяка карта (15.12.2026, Ивайло: „на какъв
 * етап е клиента в СРМ-а“ и „до 7 пъти да им се звъни“). Пренася се на нов ред на тесен телефон.
 */
export function EtapOpit({
  id,
  stage,
  opit,
  sledvasht,
  izcherpanAt,
}: {
  id: string;
  stage: string;
  opit: number;
  /** next_followup_at — показва се, когато вече е звъняно (кога е насрочен следващият опит) */
  sledvasht?: string | null;
  izcherpanAt?: string | null;
}) {
  const chip = "inline-flex max-w-full items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold";
  const posleden = !izcherpanAt && opit + 1 === MAX_OPITI;
  const budesht = sledvasht && opit > 0 && !izcherpanAt ? sledvasht : null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      <span className={`${chip} border-sky-400/40 bg-sky-400/10 text-sky-100`}>Етап: {etapLabel(stage)}</span>
      {izcherpanAt ? (
        <span className={`${chip} border-rose-400/40 bg-rose-400/10 text-rose-100`}>🪫 {MAX_OPITI} опита без отговор</span>
      ) : (
        <span className={`${chip} ${posleden ? "border-rose-400/50 bg-rose-400/10 text-rose-100" : "border-white/15 bg-white/[0.05] text-[var(--color-text-primary)]"}`}>
          {posleden ? `Последен опит (${MAX_OPITI} от ${MAX_OPITI})` : opitEtiket(opit)}
        </span>
      )}
      {budesht && <span className={`${chip} border-white/10 text-[var(--color-text-secondary)]`}>⏰ следващ: {kratko(budesht)}</span>}
      <Link href={`/ekip/liid/${id}`} className={`${chip} border-[var(--color-accent-cyan)]/40 text-[var(--color-accent-cyan)]`}>
        Картон →
      </Link>
    </div>
  );
}
