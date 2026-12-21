import Link from "next/link";

/**
 * Табовете с изданията на уебинара („29.11 · 03.12“) — изнесени от таблото на Стефчо
 * (04.12.2026), за да изглеждат еднакво навсякъде: таблото, /ekip/uebinar, Звънене.
 * `href(u)` строи адреса на таба (пази останалите параметри на страницата),
 * `dop[u]` — по желание текст след етикета („чакат 14“).
 */
export function IzdaniyaTabove({
  izdaniya,
  izbrano,
  href,
  dop,
  className = "mt-4",
}: {
  izdaniya: readonly string[];
  izbrano: string;
  href: (u: string) => string;
  dop?: Record<string, string | undefined>;
  className?: string;
}) {
  return (
    <div className={`${className} flex flex-wrap items-center gap-2`}>
      <span className="text-xs text-[var(--color-text-tertiary)]">Уебинар:</span>
      {izdaniya.map((u) => (
        <Link
          key={u}
          href={href(u)}
          className="rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors"
          style={{
            borderColor: izbrano === u ? "var(--cc-gold, #d9a74a)" : "var(--color-border-default)",
            background: izbrano === u ? "rgba(217,167,74,0.12)" : "transparent",
            color: izbrano === u ? "var(--cc-gold, #d9a74a)" : "var(--color-text-secondary)",
          }}
        >
          {u}
          {dop?.[u] ? <span className="ml-1 font-normal opacity-80">· {dop[u]}</span> : null}
        </Link>
      ))}
    </div>
  );
}
