"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  Bell,
  BookOpen,
  Bot,
  Briefcase,
  CalendarDays,
  ClipboardList,
  ChartColumn,
  Clapperboard,
  Dumbbell,
  Euro,
  FileText,
  FileSignature,
  Film,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Megaphone,
  MessageSquare,
  Mic,
  MonitorPlay,
  Phone,
  Search,
  Settings,
  Sparkles,
  StickyNote,
  SunMoon,
  TrendingUp,
  Trophy,
  Users,
  UsersRound,
  Video,
  Gift,
  Wrench,
  type LucideIcon,
  Workflow,
} from "lucide-react";
import { TEMA_COOKIE, drugataTema, temaOt } from "@/lib/team/tema";
import { ekBadge } from "./ui";

export interface EkipNavItem {
  href: string;
  label: string;
  module: string;
  /** „⚠️ N“ — напр. висящи срещи без изход до „📅 Календар“ */
  warn?: number;
}

/** Името и иконата на всеки модул в менюто — една дума, една икона, без украса. */
const MODULES: Record<string, { label: string; icon: LucideIcon }> = {
  dashboard: { label: "Табло", icon: LayoutDashboard },
  otchet: { label: "Отчет EOD", icon: ClipboardList },
  zvanene: { label: "Звънене", icon: Phone },
  napomnyaniya: { label: "Напомняния", icon: Bell },
  prodazhbi: { label: "Продажби", icon: Briefcase },
  kalendar: { label: "Календар", icon: CalendarDays },
  liidove: { label: "Лийдове", icon: Users },
  zadachi: { label: "Задачи", icon: ListChecks },
  saobshtenia: { label: "Съобщения", icon: MessageSquare },
  napredak: { label: "Напредък", icon: TrendingUp },
  marketing: { label: "Маркетинг", icon: Megaphone },
  tablo: { label: "Табло на уебинара", icon: MonitorPlay },
  klasacia: { label: "Сделки и класация", icon: Trophy },
  ekipat: { label: "Екипът", icon: UsersRound },
  biznes: { label: "Бизнесът", icon: ChartColumn },
  razgovori: { label: "Разговори", icon: Mic },
  operativki: { label: "Оперативки", icon: Film },
  trenirovka: { label: "Тренировка", icon: Dumbbell },
  ceni: { label: "Оферти и цени", icon: Euro },
  oferti: { label: "Оферти · PDF", icon: FileText },
  dogovori: { label: "Договори", icon: FileSignature },
  uebinar: { label: "Уебинарът", icon: Video },
  demo: { label: "Демо", icon: Clapperboard },
  materiali: { label: "Материали", icon: BookOpen },
  demota: { label: "Демота", icon: Gift },
  avtomatizacii: { label: "Какво автоматизираме", icon: Workflow },
  proekti: { label: "Проекти", icon: Wrench },
  komisioni: { label: "Комисионни", icon: Award },
  asistent: { label: "AI асистент", icon: Bot },
  belezhki: { label: "Бележки", icon: StickyNote },
};

/**
 * Групите в менюто вляво — по важност, най-важното горе (10.12.2026, Ивайло): таблото, после
 * работата (звъненето, календарът и лийдовете преди продажбите и напомнянията), числата (с
 * „Маркетинг“ веднага след „Напредък“), продажбата, помощта. Само подредба — нищо не е махнато.
 */
const GROUPS: Array<{ title: string | null; modules: string[] }> = [
  { title: null, modules: ["dashboard", "otchet"] },
  { title: "Работа", modules: ["zvanene", "kalendar", "liidove", "prodazhbi", "saobshtenia", "zadachi", "napomnyaniya"] },
  { title: "Числа", modules: ["napredak", "marketing", "tablo", "klasacia", "ekipat", "biznes"] },
  { title: "Продажба", modules: ["razgovori", "operativki", "trenirovka", "ceni", "oferti", "dogovori", "uebinar", "demo", "materiali", "demota", "avtomatizacii", "proekti", "komisioni"] },
  { title: "Помощ", modules: ["asistent", "belezhki"] },
];

function label(n: EkipNavItem): string {
  return MODULES[n.module]?.label ?? n.label;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "•";
}

/**
 * Шапката на /ekip. На компютър — тъмносиньо меню вляво (икона + име, по групи)
 * и лента горе със заглавието на екрана, търсачката и асистента. На телефон —
 * лента горе и менюто се плъзга хоризонтално. Модулите са тези, които човекът
 * вижда (ролята + правата му).
 */
export function EkipHeader({
  name,
  isOwner,
  nav = [],
  section,
  unread = 0,
}: {
  name: string;
  isOwner: boolean;
  nav?: EkipNavItem[];
  section?: string;
  unread?: number;
}) {
  const router = useRouter();
  // На телефон менюто е лента, която се плъзга: активният модул се показва, дори да е далеч вдясно.
  const pills = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = pills.current?.querySelector<HTMLElement>("[aria-current=page]");
    if (el && pills.current) pills.current.scrollLeft = el.offsetLeft - 12;
  }, [section]);
  async function logout() {
    await fetch("/api/ekip/auth", { method: "DELETE" }).catch(() => {});
    router.push("/ekip/login");
    router.refresh();
  }
  /** „Изглед“: светъл ↔ тъмен. Пази се в бисквитка за една година, само за този браузър. */
  function smeniIzgleda() {
    const sega = temaOt(document.querySelector<HTMLElement>(".ekip-zona")?.dataset.tema);
    document.cookie = `${TEMA_COOKIE}=${drugataTema(sega)}; path=/ekip; max-age=31536000; samesite=lax`;
    router.refresh();
  }
  const byModule = new Map(nav.map((n) => [n.module, n]));
  const grouped = GROUPS.map((g) => ({ title: g.title, items: g.modules.map((m) => byModule.get(m)).filter((n): n is EkipNavItem => !!n) })).filter(
    (g) => g.items.length > 0
  );
  const placed = new Set(GROUPS.flatMap((g) => g.modules));
  const rest = nav.filter((n) => !placed.has(n.module));
  if (rest.length) grouped.push({ title: "Още", items: rest });
  const current = nav.find((n) => n.module === section);
  const canSearch = byModule.has("liidove");
  const canAsk = byModule.has("asistent");
  const badgeFor = (m: string) => (m === "saobshtenia" && unread > 0 ? unread : 0);

  return (
    <>
      {/* Меню вляво — компютър. Тъмносиньо и в двата изгледа, затова цветовете са изрични. */}
      <aside className="ekip-sidebar fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-[#0c1a2e] text-[#c6d0e0] lg:flex">
        <div className="flex items-center gap-2.5 px-4 pb-3 pt-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#155eef] text-[13px] font-bold text-white" aria-hidden>
            PM
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[14px] font-semibold leading-tight text-white">ProMarketing</span>
            <span className="block truncate text-[11px] leading-tight text-[#7e8ca6]">Sales CRM</span>
          </span>
        </div>
        <div className="mx-3 mb-2 flex items-center gap-2.5 rounded-lg bg-white/[0.06] px-2.5 py-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1b3152] text-[11px] font-semibold text-white" aria-hidden>
            {initials(name)}
          </span>
          <span className="min-w-0 truncate text-[13px] font-medium text-white">{name}</span>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-3" aria-label="Модули">
          {grouped.map((g, gi) => (
            <div key={g.title ?? `g${gi}`} className={gi === 0 ? "" : "mt-3"}>
              {g.title && <p className="px-2.5 pb-1 pt-1 text-[11px] font-medium text-[#7e8ca6]">{g.title}</p>}
              <ul className="space-y-0.5">
                {g.items.map((n) => {
                  const active = n.module === section;
                  const badge = badgeFor(n.module);
                  const Icon = MODULES[n.module]?.icon ?? Settings;
                  return (
                    <li key={n.href}>
                      <Link
                        href={n.href}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13.5px] transition-colors ${
                          active ? "bg-[#1b3152] font-semibold text-white" : "font-medium text-[#c6d0e0] hover:bg-white/[0.06] hover:text-white"
                        }`}
                      >
                        <Icon className={`h-[17px] w-[17px] shrink-0 ${active ? "text-[#84adff]" : "text-[#8fa0bd]"}`} aria-hidden strokeWidth={1.9} />
                        <span className="min-w-0 flex-1 truncate">{label(n)}</span>
                        {(badge > 0 || !!n.warn) && (
                          <span className="flex shrink-0 items-center gap-1">
                            {badge > 0 && (
                              <span className="min-w-5 rounded-full bg-rose-500 px-1.5 text-center text-[10px] font-bold leading-5 text-white">{badge}</span>
                            )}
                            {!!n.warn && (
                              <span
                                className="min-w-5 rounded-full bg-[#f79009] px-1.5 text-center text-[10px] font-bold leading-5 text-[#0c1a2e]"
                                title="Минали срещи без отбелязан изход"
                              >
                                {n.warn}
                              </span>
                            )}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="space-y-0.5 border-t border-white/10 p-3">
          {isOwner && (
            <Link href="/admin" className="flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13px] font-medium text-[#c6d0e0] hover:bg-white/[0.06] hover:text-white">
              <Settings className="h-[17px] w-[17px] text-[#8fa0bd]" aria-hidden strokeWidth={1.9} /> Админ CRM
            </Link>
          )}
          <button
            type="button"
            onClick={smeniIzgleda}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-[7px] text-left text-[13px] font-medium text-[#c6d0e0] hover:bg-white/[0.06] hover:text-white"
          >
            <SunMoon className="h-[17px] w-[17px] text-[#8fa0bd]" aria-hidden strokeWidth={1.9} /> Смени изгледа
          </button>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-[7px] text-left text-[13px] font-medium text-[#c6d0e0] hover:bg-white/[0.06] hover:text-[#fda29b]"
          >
            <LogOut className="h-[17px] w-[17px] text-[#8fa0bd]" aria-hidden strokeWidth={1.9} /> Изход
          </button>
        </div>
      </aside>

      {/* Лента горе */}
      <header className="ekip-topbar sticky top-0 z-20 border-b border-white/10 bg-[var(--color-bg-void)]/90 backdrop-blur">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-6">
          <div className="min-w-0">
            <p className="truncate text-[11px] text-[var(--color-text-tertiary)] lg:hidden">ProMarketing · екип</p>
            <p className="truncate text-sm font-semibold lg:text-lg">
              <span className="lg:hidden">{name}</span>
              <span className="hidden lg:inline">{current ? label(current) : "ProMarketing CRM"}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {canSearch && (
              <form action="/ekip/liidove" className="hidden items-center gap-1.5 rounded-lg border border-white/15 bg-black/20 px-3 py-1.5 md:flex">
                <Search className="h-3.5 w-3.5 text-[var(--color-text-tertiary)]" aria-hidden />
                <input
                  name="q"
                  aria-label="Търси лийд"
                  placeholder="Търси лийд, телефон…"
                  className="w-48 bg-transparent text-[13px] outline-none placeholder:text-[var(--color-text-tertiary)]"
                />
              </form>
            )}
            {canAsk && section !== "asistent" && (
              <Link
                href="/ekip/asistent"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-violet-400/40 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-200 hover:border-violet-300 lg:min-h-0"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden /> Асистент
              </Link>
            )}
            {isOwner && (
              <Link
                href="/admin"
                className="inline-flex min-h-11 items-center rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-accent-cyan)]/60 lg:hidden"
              >
                CRM
              </Link>
            )}
            <button
              type="button"
              onClick={smeniIzgleda}
              aria-label="Смени изгледа"
              className="inline-flex min-h-11 items-center rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[var(--color-text-secondary)] lg:hidden"
            >
              <SunMoon className="h-3.5 w-3.5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={logout}
              aria-label="Изход"
              className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[var(--color-text-secondary)] hover:border-red-400/60 hover:text-red-300 lg:hidden"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden /> <span className="max-[399px]:sr-only">Изход</span>
            </button>
          </div>
        </div>
        {nav.length > 1 && (
          <nav ref={pills} className="flex gap-1.5 overflow-x-auto overscroll-x-contain px-3 pb-2 lg:hidden" aria-label="Модули">
            {nav.map((n) => {
              const active = n.module === section;
              const badge = badgeFor(n.module);
              const Icon = MODULES[n.module]?.icon ?? Settings;
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
                    active
                      ? "border-[var(--color-accent-cyan)] bg-[var(--color-accent-cyan)]/15 text-[var(--color-accent-cyan)]"
                      : "border-white/10 text-[var(--color-text-secondary)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                  {label(n)}
                  {badge > 0 && <span className="min-w-5 rounded-full bg-rose-500 px-1.5 text-center text-[10px] font-bold leading-5 text-white">{badge}</span>}
                  {!!n.warn && <span className={ekBadge("amber")}>⚠️ {n.warn}</span>}
                </Link>
              );
            })}
          </nav>
        )}
      </header>
    </>
  );
}
