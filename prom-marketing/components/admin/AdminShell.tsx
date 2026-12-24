"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Gauge,
  Menu,
  X,
  LayoutDashboard,
  Orbit,
  Sparkles,
  Lightbulb,
  Users,
  Target,
  Calendar,
  Inbox,
  Mail,
  FileSignature,
  Briefcase,
  BarChart3,
  Receipt,
  Wallet,
  Calculator,
  Repeat,
  Satellite,
  FolderOpen,
  SearchCheck,
  GraduationCap,
  Headphones,
  Bot,
  MessageCircle,
  Share2,
  Megaphone,
  LineChart,
  Clapperboard,
  ClipboardList,
  Settings,
  LogOut,
  ChevronRight,
  SunMoon,
  type LucideIcon, Mic, Presentation, Route, Gamepad2, UserCog, PhoneCall, PhoneOutgoing, TrendingUp, ListChecks, MessagesSquare, HandCoins, Handshake, BookOpen, PiggyBank, Activity, StickyNote, Landmark, Euro, Ticket} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/landing/Logo";
import { cn } from "@/lib/utils";
import { ADMIN_TEMA3_PO_PODRAZBIRANE, ADMIN_TEMA_COOKIE, ADMIN_TEMA_PO_PODRAZBIRANE, adminTemaOt, drugataTema, type Tema } from "@/lib/admin/tema";
import { CopilotWidget } from "@/components/admin/CopilotWidget";
import { QuickAddContact } from "@/components/admin/QuickAddContact";
import { CommandPalette } from "@/components/admin/CommandPalette";
import { CommandBar } from "@/components/admin/CommandBar";
import { Obvivka } from "@/components/admin/obvivka/Obvivka";

type LinkItem = { href: string; label: string; icon: LucideIcon };
type LinkGroup = { label: string; items: LinkItem[] };

// Менюто (10.12.2026): пак ВСИЧКИ страници, но подредени по това какво правя през деня —
// таблата най-горе, после ежедневната работа, парите, маркетингът, екипът и демотата.
// Групите се сгъват (<details>), за да не е стена от 55 реда; отворена е „Табла“ и
// групата на страницата, в която съм.
const LINK_GROUPS: LinkGroup[] = [
  {
    label: "Табла",
    items: [
      { href: "/admin", label: "Моето табло", icon: LayoutDashboard },
      // единият клик до екипното табло (EOD на продажбите) — живее в /ekip, не в /admin
      { href: "/ekip/dashboard", label: "Екипът · продажби", icon: BarChart3 },
      { href: "/admin/tablo", label: "Реклами · Стефчо", icon: BarChart3 },
      { href: "/admin/efektivnost", label: "Моята ефективност", icon: Gauge },
      { href: "/admin/napredak", label: "Напредък на екипа", icon: Activity },
      { href: "/admin/konversii", label: "Конверсии", icon: TrendingUp },
      { href: "/admin/accounting", label: "Счетоводно табло", icon: BarChart3 },
    ],
  },
  {
    label: "Работа",
    items: [
      { href: "/admin/moi-novi", label: "🆕 Моите нови", icon: Sparkles },
      { href: "/admin/clients", label: "Клиенти", icon: Users },
      { href: "/admin/follow-up", label: "Follow-up", icon: Target },
      { href: "/admin/zvanene", label: "Звънене", icon: PhoneCall },
      { href: "/admin/bookings", label: "Срещи", icon: Calendar },
      { href: "/admin/zadachi", label: "Задачи", icon: ListChecks },
      { href: "/admin/saobshtenia", label: "Съобщения", icon: MessagesSquare },
      { href: "/admin/offers", label: "Оферти", icon: FileSignature },
      { href: "/admin/projects", label: "Проекти", icon: Briefcase },
      { href: "/admin/leads", label: "Meta лидове", icon: Inbox },
      { href: "/admin/email", label: "Имейл", icon: Mail },
      { href: "/admin/studeni", label: "Студени обаждания", icon: PhoneOutgoing },
      { href: "/ekip", label: "Звънене · опашка", icon: PhoneCall },
    ],
  },
  {
    label: "Пари",
    items: [
      { href: "/admin/pari", label: "Пари · равносметка", icon: Landmark },
      { href: "/admin/invoices", label: "Фактури", icon: Receipt },
      { href: "/admin/payments", label: "Плащания", icon: Wallet },
      { href: "/admin/expenses", label: "Разходи", icon: Calculator },
      { href: "/admin/recurring", label: "Абонаменти", icon: Repeat },
      { href: "/admin/komisioni", label: "Комисионни", icon: HandCoins },
      { href: "/admin/afiliati", label: "Афилиейти", icon: Handshake },
      { href: "/admin/lichni-finansi", label: "Лични финанси", icon: PiggyBank },
      { href: "/admin/gps", label: "GPS устройства", icon: Satellite },
      { href: "/admin/documents", label: "Документи", icon: FolderOpen },
      { href: "/admin/manual-review", label: "Ръчна проверка", icon: SearchCheck },
      { href: "/admin/finansirane", label: "Евро проекти", icon: Euro },
    ],
  },
  {
    label: "Маркетинг",
    items: [
      { href: "/admin/ads", label: "Реклами", icon: Megaphone },
      { href: "/admin/meta-ads", label: "Meta анализ", icon: LineChart },
      { href: "/admin/social", label: "Соц. мрежи", icon: Share2 },
      { href: "/admin/messenger", label: "Messenger", icon: MessageCircle },
      { href: "/admin/whatsapp", label: "WhatsApp", icon: MessageCircle },
      { href: "/admin/chatbots", label: "Чатботове", icon: Bot },
    ],
  },
  {
    label: "Екип и обучение",
    items: [
      { href: "/admin/ekip", label: "Екип", icon: UserCog },
      { href: "/admin/belezhki", label: "Бележки от екипа", icon: StickyNote },
      // записите от оперативките на продажбите — живеят в /ekip (11.12.2026)
      { href: "/ekip/operativki", label: "Оперативки · записи", icon: Clapperboard },
      // таблицата на Рей (EOD): ден, седмица, месец, дневник — живее в /ekip (11.12.2026)
      { href: "/ekip/otchet", label: "Отчет EOD · Рей", icon: ClipboardList },
      { href: "/admin/materiali", label: "Материали · обучение", icon: BookOpen },
      { href: "/admin/agent-rules", label: "Правила за работниците", icon: GraduationCap },
      { href: "/admin/trenirovka", label: "Тренировка МВП", icon: GraduationCap },
      { href: "/admin/skript", label: "Разговорът", icon: Route },
      { href: "/admin/igra", label: "Кандидати · Играта", icon: Gamepad2 },
      { href: "/admin/liniyata", label: "Линията · цените", icon: Sparkles },
      { href: "/admin/tombola", label: "Томбола · уебинар", icon: Ticket },
      { href: "/admin/suvetnik", label: "Съветник на живо", icon: Headphones },
    ],
  },
  {
    label: "Демо и AI",
    items: [
      { href: "/admin/jarvis", label: "JARVIS", icon: Bot },
      { href: "/admin/deck", label: "Командна палуба", icon: Orbit },
      { href: "/admin/demo-glas", label: "Гласово демо", icon: Presentation },
      { href: "/admin/demo", label: "Demo", icon: Clapperboard },
      { href: "/admin/glas", label: "Глас", icon: Mic },
      { href: "/admin/new-leads", label: "Нови лидове", icon: Sparkles },
      { href: "/admin/insights", label: "Оптимизация", icon: Lightbulb },
    ],
  },
  {
    label: "Система",
    items: [{ href: "/admin/settings", label: "Настройки", icon: Settings }],
  },
];

const ALL_LINKS = LINK_GROUPS.flatMap((g) => g.items);

// Демо достъпът на екипа (lib/admin/demo-paths.ts): само страниците за показване
// пред клиент + връщане в /ekip. Списъкът тук и там трябва да съвпадат.
const DEMO_GROUPS: LinkGroup[] = [
  {
    label: "Демо за клиента",
    items: [
      { href: "/admin/jarvis", label: "JARVIS", icon: Bot },
      { href: "/admin/deck", label: "Командна палуба", icon: Orbit },
      { href: "/admin/demo-glas", label: "Гласово демо", icon: Presentation },
    ],
  },
  {
    label: "Моята зона",
    items: [
      { href: "/ekip/demo", label: "Всички демота", icon: Clapperboard },
      { href: "/ekip/prodazhbi", label: "Към моите хора", icon: Users },
    ],
  },
];

/** Дали страницата `path` е под този линк — за отварянето на групата (самото оцветяване си остава точно съвпадение). */
function podLinka(path: string, href: string): boolean {
  return path === href || (href !== "/admin" && path.startsWith(href + "/"));
}

function NavList({ path, onNav, groups = LINK_GROUPS }: { path: string; onNav?: () => void; groups?: LinkGroup[] }) {
  return (
    <nav className="mt-6 flex flex-col gap-2 overflow-y-auto pr-1">
      {groups.map((g, i) => (
        // Сгъваема група (10.12.2026): нативно <details> — без състояние в React. Първата група
        // („Табла“; в демото — „Демо за клиента“) и групата с текущата страница са отворени.
        <details key={g.label} open={i === 0 || g.items.some((l) => podLinka(path, l.href))} className="group/grp">
          <summary className="flex cursor-pointer list-none items-center justify-between rounded-md px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-[var(--color-text-tertiary)] transition-colors hover:text-[var(--color-text-secondary)] [&::-webkit-details-marker]:hidden">
            <span>{g.label}</span>
            <ChevronRight className="h-3 w-3 shrink-0 transition-transform group-open/grp:rotate-90" aria-hidden />
          </summary>
          <div className="mt-0.5">
            {g.items.map((l) => {
              const active = path === l.href;
              const Icon = l.icon;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={onNav}
                  className={cn(
                    "group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                    l.href === "/admin/trenirovka" && "min-h-16 text-base",
                    active
                      ? "bg-[var(--color-accent-cyan)]/10 text-[var(--color-accent-cyan)]"
                      : "text-[var(--color-text-secondary)] hover:bg-white/5 hover:text-[var(--color-text-primary)]"
                  )}
                >
                  {active && (
                    <span className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-[var(--color-accent-cyan)] shadow-[0_0_8px_var(--color-accent-cyan)]" />
                  )}
                  <Icon
                    className={cn(
                      "h-[18px] w-[18px] shrink-0 transition-colors",
                      active
                        ? "text-[var(--color-accent-cyan)]"
                        : "text-[var(--color-text-tertiary)] group-hover:text-[var(--color-accent-cyan)]"
                    )}
                    strokeWidth={1.75}
                  />
                  <span>{l.label}</span>
                </Link>
              );
            })}
          </div>
        </details>
      ))}
    </nav>
  );
}

/**
 * Долът на менюто: имейлът, „Изглед“ и „Изход“. „Изглед“ (10.12.2026) прави същото като
 * бутона в /ekip — пише бисквитката `admin_tema` и презарежда сървърните компоненти; текущият
 * изглед се чете от data-tema на платното (.cc-bg), което слага сървърът.
 */
function SidebarFooter({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const router = useRouter();
  function smeniIzgleda() {
    const sega = adminTemaOt(document.querySelector<HTMLElement>(".admin-v2 .cc-bg")?.dataset.tema);
    document.cookie = `${ADMIN_TEMA_COOKIE}=${drugataTema(sega)}; path=/admin; max-age=31536000; samesite=lax`;
    router.refresh();
  }
  return (
    <div className="mt-auto">
      <p className="mb-2 text-xs text-[var(--color-text-tertiary)]">{email}</p>
      <Button variant="ghost" onClick={smeniIzgleda} className="w-full justify-start gap-2">
        <SunMoon className="h-4 w-4" /> Изглед
      </Button>
      <Button variant="ghost" onClick={onSignOut} className="w-full justify-start gap-2">
        <LogOut className="h-4 w-4" /> Изход
      </Button>
    </div>
  );
}

type ShellProps = { children: React.ReactNode; email: string; demo?: boolean; tema?: Tema };

/**
 * Собственикът вижда новата обвивка („Реката“, components/admin/obvivka, 24.12.2026).
 * Човекът от екипа с модул „Демо“ остава на старата, без промяна.
 */
export function AdminShell(props: ShellProps) {
  if (props.demo) return <StaraObvivka {...props} />;
  return (
    <Obvivka email={props.email} tema={props.tema ?? ADMIN_TEMA3_PO_PODRAZBIRANE} grupi={LINK_GROUPS}>
      {props.children}
    </Obvivka>
  );
}

function StaraObvivka({ children, email, demo = false, tema = ADMIN_TEMA_PO_PODRAZBIRANE }: ShellProps) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const groups = demo ? DEMO_GROUPS : LINK_GROUPS;
  const sectionLabel =
    [...ALL_LINKS]
      .sort((a, b) => b.href.length - a.href.length)
      .find((l) => path === l.href || path.startsWith(l.href + "/"))?.label ?? "Команден център";

  const signOut = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.push(demo ? "/ekip/login" : "/admin/login");
    router.refresh();
  };

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <div className="admin-v2 min-h-screen">
      <div className="cc-boot" aria-hidden />
      {/* Mobile top bar */}
      <div className="md:hidden sticky top-0 z-30 flex items-center justify-between border-b border-[var(--color-border-default)] bg-[var(--color-bg-deep)]/80 px-4 py-3 backdrop-blur">
        <Link href="/admin" onClick={() => setOpen(false)}>
          <Logo markId="pm-admin-a" />
        </Link>
        <button
          type="button"
          aria-label="Отвори меню"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--color-text-primary)] transition-colors hover:bg-white/5"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile drawer backdrop */}
      <div
        onClick={() => setOpen(false)}
        className={cn(
          "fixed inset-0 z-40 bg-black/60 transition-opacity md:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        aria-hidden="true"
      />

      {/* Mobile drawer */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col gap-2 border-r border-[var(--color-border-default)] bg-[var(--color-bg-deep)] p-6 transition-transform duration-300 md:hidden",
          open ? "translate-x-0" : "-translate-x-full"
        )}
        role="dialog"
        aria-modal="true"
        aria-label="Админ навигация"
      >
        <div className="flex items-center justify-between">
          <Link href="/admin" onClick={() => setOpen(false)}>
            <Logo markId="pm-admin-b" />
          </Link>
          <button
            type="button"
            aria-label="Затвори меню"
            onClick={() => setOpen(false)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--color-text-primary)] transition-colors hover:bg-white/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <NavList path={path} onNav={() => setOpen(false)} groups={groups} />
        <SidebarFooter email={email} onSignOut={signOut} />
      </aside>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-2 border-r border-[var(--color-border-default)] bg-[var(--color-bg-deep)]/60 p-6 md:flex">
        <Link href="/admin">
          <Logo markId="pm-admin-c" />
        </Link>
        <NavList path={path} groups={groups} />
        <SidebarFooter email={email} onSignOut={signOut} />
      </aside>
      <main className="md:pl-64">
        {/* Изгледът (10.12.2026) се слага на платното, не на корена: менюто вляво остава тъмно
            и в светлия изглед — както в GoHighLevel (тъмно меню + светло съдържание). */}
        <div data-tema={tema} className={cn("cc-bg min-h-screen", tema === "svetla" && "admin-ghl")}>
          <div className="cc-scan" aria-hidden />
          <div className="cc-grain" aria-hidden />
          <CommandBar section={sectionLabel} />
          {children}
        </div>
      </main>
      {!demo && <QuickAddContact />}
      <CopilotWidget />
      {!demo && <CommandPalette />}

      {/* Мобилен долен бар — петте най-важни места; „Меню" отваря цялото чекмедже */}
      {!demo && (
        <nav className="cc-tabbar md:hidden" aria-label="Бърза навигация">
          {(
            [
              { href: "/admin", label: "Преглед", icon: LayoutDashboard },
              { href: "/admin/clients", label: "Клиенти", icon: Users },
              { href: "/admin/zvanene", label: "Звънене", icon: PhoneCall },
              { href: "/admin/bookings", label: "Срещи", icon: Calendar },
            ] as LinkItem[]
          ).map((t) => {
            const activeTab = t.href === "/admin" ? path === "/admin" : path === t.href || path.startsWith(t.href + "/");
            const Icon = t.icon;
            return (
              <Link key={t.href} href={t.href} className={cn("cc-tab", activeTab && "is-active")} onClick={() => setOpen(false)}>
                <Icon className="h-5 w-5" strokeWidth={1.75} />
                <span>{t.label}</span>
              </Link>
            );
          })}
          <button type="button" className="cc-tab" onClick={() => setOpen(true)} aria-label="Отвори цялото меню">
            <Menu className="h-5 w-5" strokeWidth={1.75} />
            <span>Меню</span>
          </button>
        </nav>
      )}
    </div>
  );
}

export { ALL_LINKS };
