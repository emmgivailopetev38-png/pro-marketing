import Link from "next/link";

/**
 * Всяко число е врата (15.12.2026, „всяко кътче на CRM-а да е проследимо“): числото води към
 * /ekip/spisak — точно редовете зад него. Еднакво навсякъде: пунктир отдолу, при hover —
 * плътна линия и „→ виж кои са“. Без href → обикновен текст (нищо не се чупи).
 */
export function ChisloLink({
  href,
  children,
  title,
  hint = true,
  className = "",
}: {
  href: string | null | undefined;
  children: React.ReactNode;
  /** какво точно отваря: „Набирания · Сезер“ */
  title?: string;
  /** „→ виж кои са“ при hover (в тесни клетки на таблица — false) */
  hint?: boolean;
  className?: string;
}) {
  if (!href) return <>{children}</>;
  const t = title ? `${title} — виж кои са` : "Виж кои са";
  return (
    <Link
      href={href}
      title={t}
      aria-label={t}
      className={`group/ch inline-flex items-baseline gap-1 rounded decoration-dotted decoration-[var(--color-text-tertiary)] underline-offset-4 hover:underline hover:decoration-solid hover:decoration-[var(--color-accent-cyan)] focus-visible:outline-2 focus-visible:outline-[var(--color-accent-cyan)] ${className}`}
    >
      {children}
      {hint && (
        <span aria-hidden className="hidden whitespace-nowrap text-[11px] font-normal text-[var(--color-accent-cyan)] group-hover/ch:inline">
          → виж кои са
        </span>
      )}
    </Link>
  );
}

export default ChisloLink;
