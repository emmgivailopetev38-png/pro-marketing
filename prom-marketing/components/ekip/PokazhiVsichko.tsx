"use client";
import { useState, type ReactNode } from "react";

/** Под толкова знака и редове текстът се вижда целият — без бутон. */
export const PREVIEW_CHARS = 280;

const CLAMP: Record<number, string> = {
  2: "line-clamp-2",
  3: "line-clamp-3",
  4: "line-clamp-4",
  6: "line-clamp-6",
};

/** Дълъг ли е текстът за кратък преглед (знаци или редове). */
export function isLong(text: string, lines: number, chars = PREVIEW_CHARS): boolean {
  return text.length > chars || text.split("\n").length > lines;
}

/**
 * Бележка / активност / бележка от записването — кратък преглед, а под него
 * „Виж всичко ▾“, който разгъва ЦЕЛИЯ текст на място (30.11.2026, Теодор:
 * „бележките имат ограничение на символите и не може да се прочете цялото инфо“).
 * Текстът винаги стига до браузъра целият — тук само се свива.
 */
export function PokazhiVsichko({
  text,
  prefix,
  lines = 4,
  className = "",
}: {
  text: string;
  /** Нещо преди текста на същия ред — „📝 “, „📩 “ */
  prefix?: ReactNode;
  /** Колко реда се виждат свито: 2, 3, 4 или 6 */
  lines?: 2 | 3 | 4 | 6;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const long = isLong(text, lines);
  return (
    <div>
      <p className={`whitespace-pre-line break-words ${long && !open ? CLAMP[lines] : ""} ${className}`}>
        {prefix}
        {text}
      </p>
      {long && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="mt-0.5 text-[11px] font-semibold text-[var(--color-accent-cyan)] hover:underline"
        >
          {open ? "Скрий ▴" : "Виж всичко ▾"}
        </button>
      )}
    </div>
  );
}
