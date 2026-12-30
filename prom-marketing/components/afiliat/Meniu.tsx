"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const RAZDELI: [string, string][] = [
  ["/afiliat", "🏠 Начало"],
  ["/afiliat/zapishi", "➕ Запиши клиент"],
  ["/afiliat/sreshta", "📅 Запиши среща"],
  ["/afiliat/skript", "💬 Скрипт за чат"],
  ["/afiliat/klienti", "📋 Моите клиенти"],
  ["/afiliat/linkove", "🔗 Моите линкове"],
  ["/afiliat/biznesi", "🎯 Кои бизнеси"],
  ["/afiliat/materiali", "📦 Материали"],
  ["/afiliat/ekip", "👥 Моят екип"],
  ["/afiliat/ceni", "💶 Цени и моите %"],
  ["/afiliat/profil", "👤 Профил"],
];

export function Meniu() {
  const path = usePathname();
  return (
    <nav aria-label="Профилът ти" className="-mx-5 overflow-x-auto px-5 pt-4">
      <ul className="flex w-max gap-2">
        {RAZDELI.map(([href, ime]) => {
          const tuk = path === href;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={tuk ? "page" : undefined}
                className={`block whitespace-nowrap rounded-full border px-4 py-3 text-[14.5px] font-semibold ${
                  tuk ? "border-[var(--v2-cyan-2)] text-[var(--v2-ink)]" : "border-[var(--v2-line)] text-[var(--v2-muted)]"
                }`}
              >
                {ime}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
