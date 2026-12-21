import Link from "next/link";
import { ClipboardList } from "lucide-react";
import type { EodLenta } from "@/lib/team/otchet-rules";

/**
 * Дискретната лента в „Табло“ (11.12.2026): сетър/клоузър след 16:00 без днешен отчет →
 * „Попълни дневния отчет · 1 минута →“; собственик/мениджър след 18:00 → кой не е попълнил.
 */
export function EodLentaView({ l }: { l: NonNullable<EodLenta> }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-sm">
      <ClipboardList className="h-4 w-4 shrink-0 text-amber-300" aria-hidden />
      {l.tip === "az" ? (
        <Link href={l.href} className="inline-flex min-h-11 items-center font-semibold text-[var(--color-text-primary)] hover:underline lg:min-h-0">
          Попълни дневния отчет · 1 минута →
        </Link>
      ) : (
        <>
          <span className="text-[var(--color-text-primary)]">
            <span className="font-semibold">Не са попълнили днес:</span> {l.lipsvat.join(", ")}
          </span>
          <Link href={l.href} className="inline-flex min-h-11 items-center font-semibold text-[var(--color-accent-cyan)] hover:underline lg:min-h-0 sm:ml-auto">
            Дневникът →
          </Link>
        </>
      )}
    </div>
  );
}
