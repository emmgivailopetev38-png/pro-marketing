"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, LogOut, Moon, Sun, X } from "lucide-react";
import { ADMIN_TEMA3_COOKIE, drugataTema, type Tema } from "@/lib/admin/tema";
import { Znak } from "./Znak";
import { chistoIme, type ObvGrupa } from "./pomosht";

interface Props {
  grupi: ObvGrupa[];
  /** href-ът на линка, който свети */
  aktiven: string | null;
  email: string;
  tema: Tema;
  otvoreno: boolean;
  onZatvori: () => void;
  onIzhod: () => void;
}

/**
 * Менюто на собственика: едно и също на компютър (вляво) и на телефон (чекмедже).
 * Отворени са „Табла“ и групата с текущата страница; останалите се сгъват сами (<details>).
 */
export function Menu({ grupi, aktiven, email, tema, otvoreno, onZatvori, onIzhod }: Props) {
  const router = useRouter();
  const nav = useRef<HTMLElement>(null);
  const zatvori = useRef<HTMLButtonElement>(null);
  const druga = drugataTema(tema);

  // Линкът на страницата да се вижда, дори групата му да е най-долу в менюто.
  useEffect(() => {
    const lista = nav.current;
    const link = lista?.querySelector<HTMLElement>("[aria-current]");
    if (!lista || !link) return;
    const l = lista.getBoundingClientRect();
    const a = link.getBoundingClientRect();
    if (a.top < l.top || a.bottom > l.bottom - 40) lista.scrollTop += a.top - l.top - l.height / 2;
  }, [aktiven]);

  useEffect(() => {
    if (otvoreno) zatvori.current?.focus();
  }, [otvoreno]);

  function smeniIzgleda() {
    document.cookie = `${ADMIN_TEMA3_COOKIE}=${druga}; path=/admin; max-age=31536000; samesite=lax`;
    router.refresh();
  }

  return (
    <aside
      id="obv-menu"
      className="obv-menu"
      data-otvoren={otvoreno}
      aria-label="Меню"
      {...(otvoreno ? { role: "dialog", "aria-modal": true } : {})}
    >
      <div className="obv-menu-gore">
        <Link href="/admin" onClick={onZatvori} aria-label="Pro Marketing, към таблото">
          <Znak id="obv-znak-menu" />
        </Link>
        <button ref={zatvori} type="button" className="obv-zatvori" onClick={onZatvori} aria-label="Затвори менюто">
          <X className="obv-i" strokeWidth={1.75} aria-hidden />
        </button>
      </div>

      <nav ref={nav} className="obv-nav" aria-label="Страници">
        {grupi.map((g, i) => (
          <details key={g.label} className="obv-grupa" open={i === 0 || g.items.some((l) => l.href === aktiven)}>
            <summary>
              <span>{g.label}</span>
              <ChevronRight className="obv-i" strokeWidth={2} aria-hidden />
            </summary>
            <ul>
              {g.items.map((l) => {
                const Ikona = l.icon;
                return (
                  <li key={l.href}>
                    <Link href={l.href} onClick={onZatvori} aria-current={l.href === aktiven ? "page" : undefined}>
                      <Ikona className="obv-i" strokeWidth={1.75} aria-hidden />
                      <span>{chistoIme(l.label)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </details>
        ))}
      </nav>

      <div className="obv-dolu">
        <p title={email}>{email}</p>
        <button type="button" onClick={smeniIzgleda}>
          {druga === "svetla" ? <Sun className="obv-i" strokeWidth={1.75} aria-hidden /> : <Moon className="obv-i" strokeWidth={1.75} aria-hidden />}
          {druga === "svetla" ? "Дневен изглед" : "Нощен изглед"}
        </button>
        <button type="button" onClick={onIzhod}>
          <LogOut className="obv-i" strokeWidth={1.75} aria-hidden />
          Изход
        </button>
      </div>
    </aside>
  );
}
