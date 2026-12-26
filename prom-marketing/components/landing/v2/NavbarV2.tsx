"use client";
/* =====================================================================
   NavbarV2 — the public Navbar in the "2050 / Luminescent Depth" visual
   language. Full site navigation: primary links + "Разгледай" mega
   dropdown reaching every public page (demo, Jarvis, strategy lab,
   AI trading deck, plan, model, webinar, courses, shop, trading book,
   audit, partners, booking). Anchor links are absolute ("/#services")
   so the navbar works from any page, not just the homepage.

   Tokens come from app/v2/v2-design.css; this component is rendered
   inside the .v2-scope root, so --v2-* variables resolve.
   ===================================================================== */
import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Menu,
  X,
  Phone,
  ChevronDown,
  MonitorPlay,
  Bot,
  Map,
  Boxes,
  BookOpen,
  Radar,
  ShieldCheck,
  Handshake,
  Megaphone,
  Calendar,
  Clapperboard,
  MessageSquareQuote,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "../Logo";
import { NeuralCoreLazy } from "./NeuralCoreLazy";
import { openBookingPopup, skokDoKalendara } from "@/lib/cal/embed";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics/track";
import { PRIZIV } from "@/lib/site/priziv";
import { SAIT_KONTAKT, type TelKontakt } from "@/lib/site/kontakt";
import { sledZaklyuchvaniyata, zaklyuchiSkrola } from "@/lib/ui/zaklyuchi-skrol";

// „Услуги“ вече сочи към истинска страница, не към котва в началната:
// котвата не е адрес, Google не я брои за отделна страница и авторитетът
// от менюто не стигаше доникъде.
//
// Позициите са четири плюс „Разгледай“. При седем „AI агенти“ и „Jarvis“
// се пречупваха на два реда още при 1280px, а между 768 и 1024 менюто се
// наслагваше върху логото — затова и прагът на хоризонталното меню е
// вдигнат на `lg`. Стълбовете за AI агенти и чатбот стоят в „Разгледай“,
// където имат и описание под името.
// „Работа при нас" (обявата за търговци) е свалена от менюто по желание на
// Ивайло (04.10.2026); на мястото ѝ — тийзърът за робота. Пренасочването
// /rabota → играта остава в next.config.ts за линковете, които вече са пратени.
const NAV: { href: string; label: string; isNew?: boolean; soon?: boolean }[] = [
  { href: "/ai-avtomatizacia", label: "Услуги" },
  { href: "/portfolio", label: "Портфолио", isNew: true },
  { href: "/uspehi", label: "Успехи" },
  { href: "https://petevai.com", label: "petevai.com", isNew: true },
  { href: "/rakovodstva", label: "Ръководства" },
  { href: "/video", label: "Видео" },
  { href: "/#kontakti", label: "Контакти" },
];

/** Менюто на /en: само главните страници. Останалите са на български и там биха объркали. */
const NAV_EN: typeof NAV = [
  { href: "/ai-avtomatizacia", label: "Services" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/uspehi", label: "Results" },
  { href: "https://petevai.com", label: "petevai.com" },
  { href: "mailto:emmgivailopetev38@gmail.com", label: "Contact" },
  { href: "/", label: "Български" },
];

const NADPISI = {
  bg: {
    nachalo: "ProMarketing начало", obadi: "Обади се", sreshta: "Среща", konsultacia: "Консултация",
    bezplatna: PRIZIV.butonKas, buton: PRIZIV.buton, otvori: "Отвори меню", zatvori: "Затвори меню",
    dialog: "Мобилна навигация", grupa: "Начало",
  },
  en: {
    nachalo: "ProMarketing home", obadi: "Call", sreshta: "Call", konsultacia: "Consultation",
    bezplatna: "Free consultation", buton: "Book a free consultation", otvori: "Open menu", zatvori: "Close menu",
    dialog: "Mobile navigation", grupa: "Menu",
  },
} as const;

type ExploreItem = {
  href: string;
  label: string;
  sub: string;
  icon: LucideIcon;
  color: string;
  isNew?: boolean;
};

const EXPLORE: ExploreItem[] = [
  // Стълбовете стоят най-отгоре нарочно. Мястото във вътрешното меню е
  // сигнал за важност — Google чете реда на връзките, а и посетителят
  // среща първо това, което продаваме.
  { href: "/ai-avtomatizacia", label: "AI автоматизация", sub: "кои процеси тръгват сами", icon: Radar, color: "#22d3ee" },
  { href: "/ai-agenti", label: "AI агенти", sub: "виртуален асистент за бизнеса", icon: Bot, color: "#67e8f9" },
  { href: "/ai-chatbot", label: "AI чатбот", sub: "на сайта и в Messenger, на български", icon: MonitorPlay, color: "#34d399" },
  { href: "/ai-crm", label: "AI CRM система", sub: "на твоя домейн, попълва се сама", icon: Boxes, color: "#a78bfa" },
  { href: "/glasov-ai-agent", label: "Гласов AI агент", sub: "вдига телефона вместо теб", icon: Handshake, color: "#d946ef" },
  { href: "/ai-marketing", label: "AI маркетинг", sub: "реклами, видеа и фунии", icon: Megaphone, color: "#f472b6" },
  { href: "/kibersigurnost", label: "Киберсигурност", sub: "проверка, поправки и поддръжка", icon: ShieldCheck, color: "#34d399", isNew: true },
  { href: "/ai-avtomatizacia-plovdiv", label: "AI в Пловдив", sub: "срещи на живо в региона", icon: Map, color: "#fbbf24" },
  { href: "/rakovodstva", label: "Ръководства", sub: "как се прави, с числа и граници", icon: BookOpen, color: "#34d399" },
  { href: "/video", label: "Видео", sub: "AI върху истински задачи", icon: Clapperboard, color: "#22d3ee" },
  { href: "/otzivi", label: "Отзиви", sub: "клиентите разказват", icon: MessageSquareQuote, color: "#fbbf24" },
  { href: "/jarvis", label: "Jarvis", sub: "асистентът от бъдещето", icon: Bot, color: "#22d3ee", isNew: true },
  { href: "/demo", label: "Живо демо", sub: "системата отвътре", icon: MonitorPlay, color: "#22d3ee" },
  { href: "/plan", label: "План и фази", sub: "как протича работата", icon: Map, color: "#67e8f9" },
  { href: "/kurs", label: "Курсове", sub: "AI умения за бизнеса", icon: BookOpen, color: "#fbbf24" },
  { href: "/ai-reshenia", label: "AI решения", sub: "системи · агенти · обучения", icon: Sparkles, color: "#fbbf24" },
  { href: "/automation-audit", label: "AI Одит", sub: "безплатен одит на процесите", icon: Radar, color: "#d946ef" },
  { href: "/partneri", label: "Партньори", sub: "работи с нас", icon: Handshake, color: "#67e8f9" },
  { href: "/booking", label: "Резервация", sub: "избери час за среща", icon: Calendar, color: "#22d3ee" },
];

function SoonChip() {
  return (
    <span
      className="v2-mono ml-1.5 inline-block rounded-full px-1.5 py-px align-middle text-[9px] uppercase tracking-[0.14em]"
      style={{ color: "var(--v2-cyan)", border: "1px solid var(--v2-line-bright)", background: "rgba(34, 211, 238, 0.08)" }}
    >
      скоро
    </span>
  );
}

function NewDot() {
  return (
    <span
      aria-label="ново"
      className="ml-1 inline-block h-1.5 w-1.5 rounded-full align-middle"
      style={{ background: "var(--v2-mint)", boxShadow: "0 0 6px var(--v2-mint)" }}
    />
  );
}

/** `light` — светлата зелена гама на началната страница (app/v2/zeleno.css, 20.12.2026).
 *  Без него навбарът е тъмният v2 (другите страници не се променят).
 *  `tel` — телефонът в лентата и в мобилното меню (SAIT_KONTAKT по подразбиране).
 *  `lang="en"` — менюто на английската страница: без „Разгледай“. */
export function NavbarV2({ tel = SAIT_KONTAKT, light = false, lang = "bg" }: { tel?: TelKontakt; light?: boolean; lang?: "bg" | "en" } = {}) {
  const en = lang === "en";
  const nav = en ? NAV_EN : NAV;
  const n = NADPISI[lang];
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [explore, setExplore] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // и чуждите заключвания (прозорецът на Cal.com на /partneri) стигат до <html>
  useEffect(() => sledZaklyuchvaniyata(), []);

  useEffect(() => {
    if (!open) return;
    const otklyuchi = zaklyuchiSkrola();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      otklyuchi();
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!explore) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExplore(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [explore]);

  const openExplore = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setExplore(true);
  };
  const scheduleCloseExplore = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setExplore(false), 160);
  };

  const handleBooking = () => {
    setOpen(false);
    track("cta_clicked", { location: "mobile_menu", target: "booking" });
    if (!skokDoKalendara()) void openBookingPopup();
  };

  return (
    <header
      lang={en ? "en" : undefined}
      className={cn(
        "fixed inset-x-0 top-0 z-40 flex justify-center px-4 transition-all duration-300",
        scrolled ? "pt-2" : "pt-4"
      )}
      style={{ fontFamily: "var(--v2-font-display)" }}
    >
      <nav
        className={cn(
          "v2-glow flex w-full items-center justify-between gap-2 rounded-full xl:gap-5 px-3 py-2.5 transition-all duration-300 sm:px-4 md:px-5",
          /* 24.12.2026: лентата е широка колкото героя, за да се събере „Безплатна консултация“ */
          light ? "max-w-[1296px]" : "max-w-[1240px]",
          light
            ? "border"
            : scrolled || explore
              ? "border shadow-[0_0_40px_-8px_var(--v2-glow-cyan)]"
              : "border border-transparent bg-transparent"
        )}
        style={
          light
            ? { background: "#ffffff", borderColor: scrolled || explore ? "var(--pm-line)" : "transparent" }
            : scrolled || explore
            ? {
                background: "rgba(7, 10, 22, 0.88)",
                backdropFilter: "blur(22px) saturate(125%)",
                WebkitBackdropFilter: "blur(22px) saturate(125%)",
                borderColor: "var(--v2-line)",
              }
            : undefined
        }
      >
        <a href="/" aria-label={n.nachalo} className="min-w-0 shrink lg:shrink-0">
          <Logo markId="pm-nav" />
        </a>
        <ul
          className={cn(
            "hidden items-center gap-4 whitespace-nowrap text-sm xl:gap-6",
            /* светлата (началната): Montserrat е по-широк — менюто се събира от 1280 px */
            light ? "xl:flex" : "lg:flex"
          )}
          style={{ color: "var(--v2-muted)" }}
        >
          {nav.map((item) => (
            <li key={item.href}>
              <a href={item.href} className="v2-navlink whitespace-nowrap transition-colors">
                {item.label}
                {item.isNew && <NewDot />}
                {item.soon && <SoonChip />}
              </a>
            </li>
          ))}
          <li
            className={cn("relative", en && "hidden")}
            onMouseEnter={openExplore}
            onMouseLeave={scheduleCloseExplore}
          >
            <button
              type="button"
              className="v2-navlink inline-flex items-center gap-1 transition-colors"
              aria-expanded={explore}
              aria-haspopup="true"
              onClick={() => setExplore((v) => !v)}
            >
              Разгледай
              <ChevronDown
                className={cn("h-3.5 w-3.5 transition-transform", explore && "rotate-180")}
              />
            </button>
            {explore && (
              <div
                className="absolute right-0 top-[calc(100%+18px)] w-[560px] rounded-2xl border p-3"
                style={light ? { background: "#ffffff", borderColor: "var(--pm-line)" } : {
                  background: "rgba(7, 10, 22, 0.96)",
                  backdropFilter: "blur(24px) saturate(130%)",
                  WebkitBackdropFilter: "blur(24px) saturate(130%)",
                  borderColor: "var(--v2-line-bright)",
                  boxShadow: "0 30px 80px -30px rgba(0,0,0,0.95), 0 0 44px -10px var(--v2-glow-cyan)",
                }}
                role="menu"
                aria-label="Всички страници"
              >
                <p
                  className="v2-mono px-3 pb-2 pt-1 text-[10px] uppercase tracking-[0.24em]"
                  style={{ color: "var(--v2-faint)" }}
                >
                  // Цялата екосистема
                </p>
                <div className="grid grid-cols-2 gap-1">
                  {EXPLORE.map((it) => (
                    <a
                      key={it.href}
                      href={it.href}
                      role="menuitem"
                      onClick={() => {
                        setExplore(false);
                        track("cta_clicked", { location: "navbar_explore", target: it.href });
                      }}
                      className="v2-explore-item group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors"
                    >
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-transform group-hover:scale-110"
                        style={light ? { borderColor: "var(--pm-line)", background: "var(--pm-soft)" } : { borderColor: `${it.color}44`, background: `${it.color}12` }}
                      >
                        <it.icon className="h-4 w-4" style={{ color: light ? "var(--pm-g)" : it.color }} />
                      </span>
                      <span className="min-w-0">
                        <span
                          className="flex items-center text-[13px] font-semibold leading-tight"
                          style={{ color: "var(--v2-ink)" }}
                        >
                          <span className="truncate">{it.label}</span>
                          {it.isNew && <NewDot />}
                        </span>
                        <span
                          className="block truncate text-[11px]"
                          style={{ color: "var(--v2-faint)" }}
                        >
                          {it.sub}
                        </span>
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </li>
        </ul>
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
          <a
            href={tel.href}
            aria-label={`${n.obadi}: ${tel.display}`}
            className="v2-phone-pill hidden items-center gap-2 rounded-full px-3 py-2 text-sm transition-colors xl:inline-flex"
            style={{
              border: "1px solid var(--v2-line)",
              color: "var(--v2-muted)",
            }}
          >
            <Phone className="h-3.5 w-3.5" />
            <span style={{ fontFamily: "var(--v2-font-mono)", letterSpacing: "0.04em" }}>
              {tel.display}
            </span>
          </a>
          <button
            type="button"
            onClick={() => {
              track("cta_clicked", { location: "navbar", target: "booking" });
              if (!skokDoKalendara()) void openBookingPopup();
            }}
            className="v2-btn v2-btn-primary inline-flex whitespace-nowrap !px-3 !py-2.5 !text-xs md:!px-4 md:!py-2 md:!text-sm"
          >
            {/* Под sm целият надпис избутва логото: „Консултация“ от 390 px, „Среща“ под това.
                py-2.5 вместо py-1.5: беше висок 28px, под минимума от 44px
                за цел, която се натиска с пръст. */}
            <span className="min-[390px]:hidden">{n.sreshta}</span>
            <span className="hidden min-[390px]:inline sm:hidden">{n.konsultacia}</span>
            <span className="hidden sm:inline">{n.bezplatna}</span>
          </button>
          <button
            type="button"
            aria-label={n.otvori}
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className={cn(
              "inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors",
              light ? "hover:bg-[var(--pm-soft)] xl:hidden" : "hover:bg-white/5 lg:hidden"
            )}
            style={{ color: "var(--v2-ink)" }}
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </nav>

      {open && (
        <div
          className={cn(
            "v2-glass fixed inset-0 z-50 flex flex-col overflow-hidden px-6 pt-6 pb-10",
            light ? "xl:hidden" : "lg:hidden"
          )}
          role="dialog"
          aria-modal="true"
          aria-label={n.dialog}
          style={{ background: light ? "#ffffff" : "var(--v2-grad-surface)" }}
        >
          {/* Atmospheric 2050 backdrop — faint NeuralCore + aurora glow */}
          {!light && (
            <>
              <div
                aria-hidden
                className="pointer-events-none absolute left-1/2 top-[38%] h-[120vw] w-[120vw] -translate-x-1/2 -translate-y-1/2 opacity-[0.35]"
              >
                <NeuralCoreLazy radius={1.5} nodeCount={180} spin={0.6} />
              </div>
              <div className="v2-aurora" aria-hidden />
            </>
          )}

          <div className="relative z-[2] flex items-center justify-between">
            <a href="/" aria-label={n.nachalo} onClick={() => setOpen(false)}>
              <Logo markId="pm-nav-menu" />
            </a>
            <button
              type="button"
              aria-label={n.zatvori}
              onClick={() => setOpen(false)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-white/5"
              style={{ color: "var(--v2-ink)" }}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative z-[2] mt-8 flex-1 overflow-y-auto pb-6">
            <p
              className="v2-mono mb-2 px-2 text-[10px] uppercase tracking-[0.24em]"
              style={{ color: "var(--v2-faint)" }}
            >
              {`// ${n.grupa}`}
            </p>
            <ul
              className="flex flex-col text-lg font-medium"
              style={{ color: "var(--v2-ink)" }}
            >
              {nav.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="v2-mobile-link block rounded-lg px-2 py-2.5 transition-colors"
                  >
                    {item.label}
                    {item.isNew && <NewDot />}
                    {item.soon && <SoonChip />}
                  </a>
                </li>
              ))}
            </ul>

            <p
              hidden={en}
              className="v2-mono mb-2 mt-6 px-2 text-[10px] uppercase tracking-[0.24em]"
              style={{ color: "var(--v2-faint)" }}
            >
              // Разгледай всичко
            </p>
            <ul className={en ? "hidden" : "grid grid-cols-1 gap-1"}>
              {EXPLORE.map((it) => (
                <li key={it.href}>
                  <a
                    href={it.href}
                    onClick={() => {
                      setOpen(false);
                      track("cta_clicked", { location: "mobile_menu_explore", target: it.href });
                    }}
                    className="v2-mobile-link flex items-center gap-3 rounded-xl px-2 py-2 transition-colors"
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
                      style={light ? { borderColor: "var(--pm-line)", background: "var(--pm-soft)" } : { borderColor: `${it.color}44`, background: `${it.color}12` }}
                    >
                      <it.icon className="h-4 w-4" style={{ color: light ? "var(--pm-g)" : it.color }} />
                    </span>
                    <span className="min-w-0">
                      <span
                        className="flex items-center text-[15px] font-semibold leading-tight"
                        style={{ color: "var(--v2-ink)" }}
                      >
                        <span className="truncate">{it.label}</span>
                        {it.isNew && <NewDot />}
                      </span>
                      <span className="block truncate text-[11px]" style={{ color: "var(--v2-faint)" }}>
                        {it.sub}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative z-[2] mt-auto space-y-3 pt-3">
            <button
              type="button"
              onClick={handleBooking}
              className="v2-btn v2-btn-primary is-lg w-full justify-center text-center leading-tight min-[360px]:whitespace-nowrap !px-2 !text-[14.5px] min-[390px]:!text-base"
            >
              {n.buton}
              <span aria-hidden className="v2-arrow max-sm:hidden">→</span>
            </button>
            <a
              href={tel.href}
              onClick={() => setOpen(false)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-base font-medium transition-colors hover:bg-white/5"
              style={{
                border: "1px solid var(--v2-line)",
                color: "var(--v2-ink)",
              }}
            >
              <Phone className="h-4 w-4" />
              <span style={{ fontFamily: "var(--v2-font-mono)", letterSpacing: "0.04em" }}>
                {tel.display}
              </span>
            </a>
          </div>
        </div>
      )}

      {/* scoped micro-styles for hover states the token classes don't cover */}
      <style>{`
        .v2-navlink:hover { color: var(--v2-ink); }
        .v2-phone-pill:hover { border-color: var(--v2-line-bright) !important; color: var(--v2-cyan) !important; }
        .v2-mobile-link:hover { color: var(--v2-cyan); }
        .v2-explore-item:hover { background: ${light ? "var(--pm-soft)" : "rgba(34, 211, 238, 0.07)"}; }
      `}</style>
    </header>
  );
}
