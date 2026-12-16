import Link from "next/link";
import { BEZPLATNO_SEKCIA } from "@/lib/leads/bezplatno";

export interface BezplatnoRed {
  id: string;
  name: string;
  createdAt: string;
  /** какво е отговорил във формата / откъде е — един кратък ред */
  detail?: string | null;
}

const den = (iso: string) =>
  new Date(iso).toLocaleDateString("bg-BG", { day: "2-digit", month: "2-digit", timeZone: "Europe/Sofia" });

/**
 * „🆓 Търсят безплатно · не се звънят (N)“ — свита секция само за преглед (16.12.2026).
 * Лийдовете, отбелязали във формата, че търсят само безплатни неща, излизат от
 * опашките за звънене; тук се виждат, за да не се губят. Без бутони за звънене:
 * картонът се отваря с линка, ако Ивайло или мениджърът реши да го даде на някого.
 */
export function BezplatnoSekcia({
  redove,
  hrefFor = (id) => `/ekip?k=${encodeURIComponent(id)}`,
}: {
  redove: BezplatnoRed[];
  /** накъде води „картонът“; null = без линк */
  hrefFor?: ((id: string) => string) | null;
}) {
  if (redove.length === 0) return null;
  return (
    <details className="rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.03] p-3" data-bezplatno-sekcia>
      <summary className="cursor-pointer select-none text-sm font-semibold text-emerald-200">
        {BEZPLATNO_SEKCIA} ({redove.length})
      </summary>
      <p className="mt-2 text-xs text-[var(--color-text-tertiary)]">
        Във формата са отбелязали, че търсят само безплатни неща. Не им звъним за продажба. Тук са само за преглед.
      </p>
      <ul className="mt-2 divide-y divide-white/5">
        {redove.map((r) => (
          <li key={r.id} className="flex items-baseline justify-between gap-3 py-2 text-sm">
            <span className="min-w-0">
              <span className="font-semibold text-[var(--color-text-primary)]">{r.name}</span>
              {r.detail && <span className="block truncate text-xs text-[var(--color-text-tertiary)]">{r.detail}</span>}
            </span>
            <span className="flex shrink-0 items-baseline gap-2 text-xs text-[var(--color-text-tertiary)]">
              {den(r.createdAt)}
              {hrefFor && (
                <Link href={hrefFor(r.id)} className="underline">
                  картонът
                </Link>
              )}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
