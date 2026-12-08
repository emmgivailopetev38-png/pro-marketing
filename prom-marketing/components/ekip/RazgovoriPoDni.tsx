import Link from "next/link";
import type { PoDniData } from "@/lib/team/po-dni";
import { DAY_OUTCOME_LABEL, FIRST_MONTH, dayLabel, monthLabel, monthOf, shiftMonth } from "@/lib/team/po-dni-rules";
import { isWeekend } from "@/lib/team/napredak-rules";

/**
 * „📞 Разговорите по дни“ — месецът ден по ден, със стрелки назад към старите
 * месеци; с клик на ден се отварят обажданията му (час · човек · изход).
 */
export function RazgovoriPoDni({ data, basePath, who, days }: { data: PoDniData; basePath: string; who?: string | null; days?: number }) {
  const cur = monthOf(new Date());
  const prev = shiftMonth(data.month, -1);
  const next = shiftMonth(data.month, 1);
  const href = (m: string, den?: string | null) => {
    const q = new URLSearchParams();
    if (days) q.set("d", String(days));
    if (who) q.set("who", who);
    q.set("m", m);
    if (den) q.set("den", den);
    return `${basePath}?${q.toString()}#po-dni`;
  };
  const t = data.total;
  const time = (iso: string) => new Date(iso).toLocaleTimeString("bg-BG", { timeZone: "Europe/Sofia", hour: "2-digit", minute: "2-digit" });

  return (
    <section id="po-dni" className="scroll-mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <h2 className="text-[10px] uppercase tracking-[0.15em] text-[var(--color-text-tertiary)]">📞 Разговорите по дни</h2>
      <p className="mt-1 text-[11px] text-[var(--color-text-tertiary)]">колко обаждания има всеки ден · натисни ден, за да видиш кои са · стрелките връщат към старите месеци</p>

      <div className="mt-3 flex items-center justify-between gap-2">
        {prev >= FIRST_MONTH ? (
          <Link href={href(prev)} data-po-dni-prev className="rounded-lg border border-white/10 px-3 py-1.5 text-sm hover:bg-white/5">
            ← {monthLabel(prev).split(" ")[0]}
          </Link>
        ) : (
          <span />
        )}
        <p className="text-sm font-semibold text-[var(--color-text-primary)]">{monthLabel(data.month)}</p>
        {next <= cur ? (
          <Link href={href(next)} className="rounded-lg border border-white/10 px-3 py-1.5 text-sm hover:bg-white/5">
            {monthLabel(next).split(" ")[0]} →
          </Link>
        ) : (
          <span className="w-16" />
        )}
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2 text-center">
        {[
          { v: t.calls, l: "обаждания", c: "var(--color-accent-cyan)" },
          { v: t.reached, l: "вдигнали", c: "#35c08c" },
          { v: t.booked, l: "срещи", c: "#e5c069" },
          { v: t.workedDays, l: "дни със звънене", c: "var(--color-text-primary)" },
        ].map((x) => (
          <div key={x.l} className="rounded-xl bg-white/[0.04] px-1 py-2">
            <p className="text-xl font-bold" style={{ color: x.c }}>
              {x.v}
            </p>
            <p className="text-[9px] uppercase leading-tight tracking-[0.1em] text-[var(--color-text-tertiary)]">{x.l}</p>
          </div>
        ))}
      </div>

      <table className="mt-3 w-full text-sm" data-po-dni-table>
        <thead>
          <tr className="text-[10px] uppercase tracking-[0.1em] text-[var(--color-text-tertiary)]">
            <th className="py-1 text-left font-normal">ден</th>
            <th className="py-1 text-right font-normal">обаждания</th>
            <th className="py-1 text-right font-normal">вдигнали</th>
            <th className="py-1 text-right font-normal">не вдигна</th>
            <th className="py-1 text-right font-normal">срещи</th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((r) => {
            const open = r.day === data.day;
            const empty = r.calls === 0 && r.booked === 0;
            return (
              <tr key={r.day} data-day={r.day} className={`border-t border-white/5 ${open ? "bg-white/[0.06]" : ""} ${empty ? "opacity-45" : ""}`}>
                <td className="py-1.5">
                  <Link href={href(data.month, open ? null : r.day)} className="underline-offset-2 hover:underline" style={isWeekend(r.day) ? { color: "#9b8ec9" } : undefined}>
                    {dayLabel(r.day)}
                  </Link>
                </td>
                <td className="py-1.5 text-right font-semibold" data-calls>
                  {r.calls}
                </td>
                <td className="py-1.5 text-right" style={{ color: r.reached ? "#35c08c" : undefined }}>
                  {r.reached}
                </td>
                <td className="py-1.5 text-right">{r.noAnswer}</td>
                <td className="py-1.5 text-right" style={{ color: r.booked ? "#e5c069" : undefined }}>
                  {r.booked}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {data.day && (
        <div className="mt-4 rounded-xl border border-white/10 p-3" data-po-dni-day={data.day}>
          <p className="text-sm font-semibold">
            {dayLabel(data.day)} · {data.dayCalls.length} {data.dayCalls.length === 1 ? "обаждане" : "обаждания"}
          </p>
          {data.dayCalls.length === 0 ? (
            <p className="mt-1 text-[12px] text-[var(--color-text-tertiary)]">Няма записани обаждания за този ден.</p>
          ) : (
            <ul className="mt-2 space-y-1 text-[13px]">
              {data.dayCalls.map((c, i) => (
                <li key={`${c.at}-${i}`} className="flex items-baseline justify-between gap-2">
                  <span className="min-w-0 truncate">
                    <span className="text-[var(--color-text-tertiary)]">{time(c.at)}</span> · {c.name}
                  </span>
                  <span className="shrink-0 text-[12px] text-[var(--color-text-secondary)]">{DAY_OUTCOME_LABEL[c.outcome]}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
