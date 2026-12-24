"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Calendar, LayoutDashboard, Menu as MenuIkona, PhoneCall, Search, UserPlus, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { ADM_SHRIFT_KLASOVE } from "@/lib/admin/shrift";
import type { Tema } from "@/lib/admin/tema";
import { CommandPalette } from "@/components/admin/CommandPalette";
import { CopilotWidget } from "@/components/admin/CopilotWidget";
import { QuickAddContact } from "@/components/admin/QuickAddContact";
import { DataChas } from "./DataChas";
import { Menu } from "./Menu";
import { Znak } from "./Znak";
import { aktivenHref, type ObvGrupa, type ObvLink } from "./pomosht";

/** Долната лента на телефона: четирите най-ползвани места, петият бутон отваря менюто. */
const DOLU: ObvLink[] = [
  { href: "/admin", label: "Табло", icon: LayoutDashboard },
  { href: "/admin/clients", label: "Клиенти", icon: Users },
  { href: "/admin/zvanene", label: "Звънене", icon: PhoneCall },
  { href: "/admin/bookings", label: "Срещи", icon: Calendar },
];

/** Търсачката (CommandPalette) се отваря само с клавишите си; бутонът ги натиска вместо човека. */
function otvoriTarsachkata() {
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
}

/**
 * Новата обвивка на /admin („Реката“, 24.12.2026), само за собственика. Гледащият „Демо“
 * остава на старата (StaraObvivka в AdminShell.tsx). Изгледът идва от admin-vizia*.css
 * под клас .adm3; режимът е data-tema на корена и на платното.
 */
export function Obvivka({ children, email, tema, grupi }: { children: React.ReactNode; email: string; tema: Tema; grupi: ObvGrupa[] }) {
  const path = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [novKontakt, setNovKontakt] = useState(false);
  const otkade = useRef<HTMLElement | null>(null);

  const aktiven = useMemo(() => aktivenHref(path, grupi.flatMap((g) => g.items.map((l) => l.href))), [path, grupi]);
  const aktivenDolu = aktivenHref(path, DOLU.map((l) => l.href));

  const otvoriMenu = () => {
    otkade.current = document.activeElement as HTMLElement | null;
    setMenu(true);
  };
  const zatvoriMenu = useCallback(() => setMenu(false), []);
  const zatvoriKontakt = useCallback(() => setNovKontakt(false), []);

  const izhod = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.push("/admin/login");
    router.refresh();
  };

  // ⌘⇧K отваря „Нов контакт“, както досега. Хваща се преди търсачката, иначе се отварят и двете.
  useEffect(() => {
    const klavish = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        e.stopImmediatePropagation();
        setNovKontakt(true);
      }
    };
    window.addEventListener("keydown", klavish, true);
    return () => window.removeEventListener("keydown", klavish, true);
  }, []);

  // Отвореното чекмедже: страницата отзад не се движи, Esc го затваря, широкият екран също.
  useEffect(() => {
    if (!menu) return;
    const predi = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    const shirok = window.matchMedia("(min-width: 900px)");
    const naShirok = () => {
      if (shirok.matches) setMenu(false);
    };
    window.addEventListener("keydown", esc);
    shirok.addEventListener("change", naShirok);
    return () => {
      document.body.style.overflow = predi;
      window.removeEventListener("keydown", esc);
      shirok.removeEventListener("change", naShirok);
      otkade.current?.focus?.();
    };
  }, [menu]);

  return (
    <div className={cn("admin-v2 adm3 min-h-screen", ADM_SHRIFT_KLASOVE)} data-tema={tema}>
      <Menu grupi={grupi} aktiven={aktiven} email={email} tema={tema} otvoreno={menu} onZatvori={zatvoriMenu} onIzhod={izhod} />
      <div className="obv-pokriv" data-otvoren={menu} onClick={zatvoriMenu} aria-hidden />

      <div className="obv-glavno" inert={menu}>
        <div className="obv-mgore">
          <Link href="/admin" aria-label="Pro Marketing, към таблото">
            <Znak id="obv-znak-gore" />
          </Link>
          <button type="button" className="obv-ikona" onClick={otvoriTarsachkata} aria-label="Търси страница">
            <Search className="obv-i" strokeWidth={1.75} aria-hidden />
          </button>
          <button type="button" className="obv-nov" onClick={() => setNovKontakt(true)} aria-label="Нов контакт">
            <UserPlus className="obv-i" strokeWidth={1.75} aria-hidden />
          </button>
        </div>

        <header className="obv-lenta">
          <DataChas />
          <button type="button" className="obv-tarsi" onClick={otvoriTarsachkata} aria-keyshortcuts="Meta+K Control+K">
            <Search className="obv-i" strokeWidth={1.75} aria-hidden />
            <span>Търси страница</span>
            <kbd>⌘K</kbd>
          </button>
          <button type="button" className="obv-nov" onClick={() => setNovKontakt(true)} title="Нов контакт (⌘⇧K)">
            <UserPlus className="obv-i" strokeWidth={1.75} aria-hidden />
            Нов контакт
          </button>
        </header>

        <main>
          {/* admin-ghl остава на светлото платно: по него старите страници се преобръщат за светъл фон */}
          <div data-tema={tema} className={cn("cc-bg obv-platno", tema === "svetla" && "admin-ghl")}>
            {/* тези два слоя се виждат само на тъмните острови (.cc-stage) */}
            <div className="cc-scan" aria-hidden />
            <div className="cc-grain" aria-hidden />
            {children}
          </div>
        </main>

        <nav className="obv-mdolu" aria-label="Бърза навигация">
          {DOLU.map((l) => {
            const Ikona = l.icon;
            return (
              <Link key={l.href} href={l.href} aria-current={l.href === aktivenDolu ? "page" : undefined}>
                <Ikona className="obv-i" strokeWidth={1.75} aria-hidden />
                <span>{l.label}</span>
              </Link>
            );
          })}
          <button type="button" onClick={otvoriMenu} aria-expanded={menu} aria-controls="obv-menu">
            <MenuIkona className="obv-i" strokeWidth={1.75} aria-hidden />
            <span>Меню</span>
          </button>
        </nav>
      </div>

      <QuickAddContact open={novKontakt} onClose={zatvoriKontakt} />
      <div className="obv-pomoshtnik">
        <CopilotWidget />
      </div>
      <CommandPalette />
    </div>
  );
}
