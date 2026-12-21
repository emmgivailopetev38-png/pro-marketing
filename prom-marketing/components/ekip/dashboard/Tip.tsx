/**
 * Подсказка при посочване и при фокус с клавиатурата — само CSS, работи и в сървърни компоненти.
 * Родителят трябва да има класа `group` и `relative`.
 */
export function Tip({ children, align = "center", place = "top" }: { children: React.ReactNode; align?: "left" | "center" | "right"; place?: "top" | "bottom" }) {
  const x = align === "left" ? "left-0" : align === "right" ? "right-0" : "left-1/2 -translate-x-1/2";
  const y = place === "top" ? "bottom-full mb-2" : "top-full mt-2";
  return (
    <span
      role="tooltip"
      className={`pointer-events-none invisible absolute ${x} ${y} z-20 w-max max-w-[16rem] rounded-lg border border-white/10 bg-[var(--tb-gap)] px-3 py-2 text-left text-xs leading-5 text-[var(--color-text-primary)] opacity-0 shadow-lg group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100 group-focus-within:visible group-focus-within:opacity-100`}
    >
      {children}
    </span>
  );
}

/** Цветно квадратче за легенда. */
export function Swatch({ color }: { color: string }) {
  return <span aria-hidden className="inline-block size-2.5 shrink-0 rounded-[3px]" style={{ background: color }} />;
}

/** Заглавие на секция + по желание един ред обяснение. */
export function SecHead({ title, sub, children }: { title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-[var(--color-text-primary)]">{title}</h2>
        {sub && <p className="mt-0.5 text-[13px] text-[var(--color-text-tertiary)]">{sub}</p>}
      </div>
      {children}
    </div>
  );
}
