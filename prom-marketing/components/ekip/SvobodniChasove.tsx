import type { SvobodniMrezha } from "@/lib/team/kalendar-rules";

const PRODUKT_ZNAK: Record<string, string> = { ai_avtomatizacii: "🏢", programa: "🎓" };

const dayLabel = (key: string) =>
  new Date(`${key}T12:00:00Z`).toLocaleDateString("bg-BG", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** Малкото име — клетката е тясна; цялото име е в подсказката. */
const kratko = (name: string) => name.trim().split(/\s+/)[0] || name;

/**
 * „🟢 Свободни часове“ (08.12.2026, Сезер: „в календара да мога да виждам кои са
 * свободни часове, кои хора са в календара“). Клоузър × час за всеки от следващите
 * дни: зелено = свободно, лилаво = има среща (с името), 🌙 = късен час, който само
 * сетърът записва. Без hooks — върви в сървърната страница.
 */
export function SvobodniChasove({ data, today }: { data: SvobodniMrezha; today: string }) {
  if (data.days.length === 0 || data.days[0].rows.length === 0) return null;
  const th = "px-1 py-1 text-center text-[10px] font-semibold tabular-nums text-[var(--color-text-tertiary)]";
  return (
    <div className="space-y-3">
      {data.days.map((d) => {
        const freeTotal = d.rows.reduce((s, r) => s + r.free, 0);
        return (
          <div key={d.day} className="overflow-x-auto rounded-xl border border-white/10 bg-black/20 p-2">
            <p className="mb-1 flex flex-wrap items-baseline justify-between gap-2 px-1 text-xs font-semibold capitalize text-[var(--color-text-secondary)]">
              <span>
                {d.day === today ? "Днес · " : ""}
                {dayLabel(d.day)}
              </span>
              <span className={`text-[11px] font-normal normal-case ${freeTotal ? "text-emerald-300" : "text-[var(--color-text-tertiary)]"}`}>
                {freeTotal ? `${freeTotal} свободни часа` : "няма свободни часове"}
              </span>
            </p>
            <table className="w-full min-w-[640px] table-fixed border-separate border-spacing-0.5 text-xs">
              <thead>
                <tr>
                  <th className="w-24 px-1 py-1 text-left text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-tertiary)]">Клоузър</th>
                  {data.hours.map((h) => (
                    <th key={h} className={th}>
                      {String(h).padStart(2, "0")}:00
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {d.rows.map((r) => (
                  <tr key={r.id}>
                    <td className="truncate px-1 py-1 text-xs font-semibold text-[var(--color-text-primary)]" title={r.name}>
                      💼 {kratko(r.name)}
                    </td>
                    {r.cells.map((k) => {
                      const base = "h-9 truncate rounded-md px-1 text-center align-middle text-[11px] leading-tight";
                      if (k.st === "busy")
                        return (
                          <td
                            key={k.hour}
                            data-st="busy"
                            title={`${String(k.hour).padStart(2, "0")}:00 · ${k.name ?? "среща"}${k.produkt ? ` · ${k.produkt === "programa" ? "Програма" : "AI автоматизации"}` : ""}`}
                            className={`${base} border border-violet-400/50 bg-violet-500/20 font-semibold text-violet-100`}
                          >
                            {k.produkt ? `${PRODUKT_ZNAK[k.produkt] ?? ""} ` : ""}
                            {kratko(k.name ?? "среща")}
                          </td>
                        );
                      if (k.st === "free")
                        return (
                          <td key={k.hour} data-st="free" title={`${String(k.hour).padStart(2, "0")}:00 · свободно при ${r.name}`} className={`${base} border border-emerald-400/50 bg-emerald-500/15 font-semibold text-emerald-200`}>
                            свободно
                          </td>
                        );
                      if (k.st === "late")
                        return (
                          <td key={k.hour} data-st="late" title={`${String(k.hour).padStart(2, "0")}:00 · късен час — записва го само сетърът, ако лийдът може само тогава`} className={`${base} border border-amber-400/35 bg-amber-400/[0.07] text-amber-200`}>
                            🌙
                          </td>
                        );
                      return (
                        <td key={k.hour} data-st={k.st} className={`${base} bg-white/[0.02] text-[var(--color-text-tertiary)]/50`}>
                          {r.scheduled || k.st === "past" ? "·" : ""}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
      <p className="text-[11px] text-[var(--color-text-tertiary)]">
        <span className="text-emerald-300">свободно</span> = можеш да запишеш среща в този час · <span className="text-violet-200">име</span> = вече има среща (🎓 програма · 🏢 AI
        автоматизации) · 🌙 = късен час извън графика, само ако лийдът може само тогава · „·“ = не е на линия или часът мина.
      </p>
    </div>
  );
}
