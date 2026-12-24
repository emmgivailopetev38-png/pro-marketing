"use client";
/* Разгъване само за телефон (24.12.2026): целият текст стои в HTML-а от сървъра,
   а CSS (ServicesV2.module.css) крие продължението под 640 px, докато data-otvoreno
   не стане "1". На компютър бутонът и скриването ги няма.

   Страницата не скача: при отваряне редовете се появяват под мястото, на което гледаш;
   при затваряне бутонът остава точно под пръста. Котва (#usluga-…) към скрито нещо го отваря. */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ChevronDown } from "lucide-react";
import s from "./ServicesV2.module.css";

const Sastoyanie = createContext<{ otvoreno: boolean; obarni: (buton: HTMLElement) => void } | null>(null);

function kamKotva(hash: string): HTMLElement | null {
  if (hash.length < 2) return null;
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
}

export function Razgarni({
  kato: Tag = "div",
  className = "",
  children,
  ...ostanalo
}: {
  kato?: "div" | "article";
  className?: string;
  children: ReactNode;
  id?: string;
  "aria-labelledby"?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [otvoreno, setOtvoreno] = useState(false);
  const predi = useRef<{ el: HTMLElement; top: number } | null>(null);

  const obarni = useCallback(
    (buton: HTMLElement) => {
      // Браузърът сам „закотвя“ скрола към видим елемент: спираме го за момента на смяната.
      document.documentElement.style.setProperty("overflow-anchor", "none");
      const el = otvoreno ? buton : ref.current;
      if (el) predi.current = { el, top: el.getBoundingClientRect().top };
      setOtvoreno(!otvoreno);
    },
    [otvoreno],
  );

  useLayoutEffect(() => {
    const p = predi.current;
    if (!p) return;
    predi.current = null;
    const razlika = p.el.getBoundingClientRect().top - p.top;
    if (Math.abs(razlika) > 1) window.scrollBy({ top: razlika, behavior: "instant" });
    const t = window.setTimeout(() => document.documentElement.style.removeProperty("overflow-anchor"), 120);
    return () => {
      window.clearTimeout(t);
      document.documentElement.style.removeProperty("overflow-anchor");
    };
  }, [otvoreno]);

  useEffect(() => {
    let raf = 0;
    const proveri = (hash: string) => {
      const el = kamKotva(hash);
      if (!el || !ref.current?.contains(el) || !el.closest("[data-skrito]")) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setOtvoreno(true);
        raf = requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
      });
    };
    const priHash = () => proveri(window.location.hash);
    // <Link> на Next сменя адреса без събитие hashchange, затова гледаме и самия клик.
    const priKlik = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a");
      if (a?.hash && a.pathname === window.location.pathname) proveri(a.hash);
    };
    priHash();
    window.addEventListener("hashchange", priHash);
    document.addEventListener("click", priKlik);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("hashchange", priHash);
      document.removeEventListener("click", priKlik);
    };
  }, []);

  return (
    <Sastoyanie.Provider value={{ otvoreno, obarni }}>
      <Tag
        {...ostanalo}
        ref={(el: HTMLElement | null) => {
          ref.current = el;
        }}
        className={`${s.razgarni} ${className}`}
        data-otvoreno={otvoreno ? "1" : "0"}
      >
        {children}
      </Tag>
    </Sastoyanie.Provider>
  );
}

export function RazgarniButon({
  pokazhi,
  skriy,
  oshte,
  upravlyava,
  ton = "svetlo",
}: {
  pokazhi: string;
  skriy: string;
  /** колко неща са скрити (от данните) */
  oshte: number;
  /** id на списъка, който се отваря */
  upravlyava: string;
  ton?: "svetlo" | "tamno";
}) {
  const st = useContext(Sastoyanie);
  if (!st || oshte < 1) return null;
  return (
    <button
      type="button"
      className={`${s.buton} ${ton === "tamno" ? s.butonTamno : ""}`}
      aria-expanded={st.otvoreno}
      aria-controls={upravlyava}
      onClick={(e) => st.obarni(e.currentTarget)}
    >
      <span>{st.otvoreno ? skriy : `${pokazhi} (още ${oshte})`}</span>
      <ChevronDown aria-hidden className={s.strelka} />
    </button>
  );
}
