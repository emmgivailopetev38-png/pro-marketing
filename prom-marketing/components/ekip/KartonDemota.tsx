import { fmtSofia } from "@/lib/team/time";
import { DEMO_KANAL_LABEL } from "@/lib/demo/demo-status-rules";
import type { KartonDemo } from "@/lib/team/karton";
import { CopyLink } from "./KalendarTools";
import { PratihDemoto } from "./PratihDemoto";
import { ekBadge } from "./ui";

const denKratko = (d: string | null) => (d ? new Date(`${d.slice(0, 10)}T12:00:00Z`).toLocaleDateString("bg-BG", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }) : "—");

/** 🎁 Личните демота на човека: линк, кога е направено, пратено ли е, отваряно ли е (15.12.2026). */
export function KartonDemota({ contactId, demota, mozhe }: { contactId: string; demota: KartonDemo[]; mozhe: boolean }) {
  if (demota.length === 0) return null;
  return (
    <ul className="space-y-2">
      {demota.map((d) => {
        const st = d.status;
        const prateno = st.prateno[0] ?? null;
        return (
          <li key={d.path} className="rounded-xl border border-violet-400/30 bg-violet-500/[0.05] p-3">
            <p className="text-sm font-semibold">🎁 {d.tema}</p>
            <a href={d.url} target="_blank" rel="noreferrer" className="mt-0.5 block break-all text-xs text-[var(--color-accent-cyan)] underline">
              {d.url}
            </a>
            <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
              <span className={ekBadge("neutral")}>
                направено {denKratko(d.data)}
                {d.targovec ? ` · ${d.targovec}` : ""}
              </span>
              {prateno ? (
                <span className={ekBadge("emerald")}>
                  📤 пратено {fmtSofia(prateno.at)} · {DEMO_KANAL_LABEL[prateno.kanal]}
                  {prateno.by ? ` · ${prateno.by}` : ""}
                  {st.prateno.length > 1 ? ` (${st.prateno.length} пъти)` : ""}
                </span>
              ) : (
                <span className={ekBadge("amber")}>📤 не е отбелязано като пратено</span>
              )}
              {st.posledno ? (
                <span className={ekBadge("sky")}>
                  👀 отваряно {st.otvaryano.length} {st.otvaryano.length === 1 ? "ден" : "дни"} · последно {fmtSofia(st.posledno)}
                </span>
              ) : (
                <span className={ekBadge("neutral")}>👀 още не е отваряно</span>
              )}
            </div>
            {st.otvaryano.length > 1 && (
              <p className="mt-1 text-[11px] text-[var(--color-text-tertiary)]">Отваряно: {st.otvaryano.slice(0, 10).map((at) => fmtSofia(at)).join(" · ")}</p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <CopyLink url={d.url} label="📋 Копирай линка" />
              {mozhe && <PratihDemoto contactId={contactId} path={d.path} />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
