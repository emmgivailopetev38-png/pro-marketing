import Link from "next/link";
import { Film } from "lucide-react";
import { fmtDen, type Operativka } from "@/lib/team/operativki-rules";

/**
 * „🎥 Последна оперативка“ в „Табло“ (11.12.2026) — един дискретен ред под плочките: денят,
 * линкът към записа и „всички“ към /ekip/operativki. Страницата я слага само за хора, които
 * виждат модула, и само когато има поне един запис.
 */
export function OperativkaLenta({ o }: { o: Pick<Operativka, "heldAt" | "recordingUrl" | "title"> }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm">
      <span className="inline-flex items-center gap-1.5 font-semibold">
        <Film className="h-4 w-4 text-[var(--color-accent-cyan)]" aria-hidden /> Последна оперативка
      </span>
      <span className="text-[var(--color-text-secondary)]" title={o.title}>
        {fmtDen(o.heldAt)}
      </span>
      {o.recordingUrl ? (
        <a
          href={o.recordingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center font-semibold text-[var(--color-accent-cyan)] hover:underline lg:min-h-0"
        >
          Гледай записа →
        </a>
      ) : (
        <Link href="/ekip/operativki" className="inline-flex min-h-11 items-center font-semibold text-[var(--color-accent-cyan)] hover:underline lg:min-h-0">
          Виж записките →
        </Link>
      )}
      <Link href="/ekip/operativki" className="inline-flex min-h-11 items-center text-[var(--color-text-tertiary)] hover:underline lg:min-h-0 sm:ml-auto">
        всички
      </Link>
    </div>
  );
}
