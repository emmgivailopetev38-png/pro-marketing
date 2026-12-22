"use client";
/* =====================================================================
   DemoDiorama — 3D макетът на едно демо (22.12.2026).

   <DemoDiorama tema="barber" ton="tamno" kade="telefon" />
   - tema  коя диорама (./spisak.ts);
   - ton   фонът на рамката: svetlo | tamno;
   - kade  telefon (под 960 px), desktop (от 960 px), vinagi.

   Първо се вижда готов кадър (public/demo-3d/<tema>.webp). Щом рамката
   влезе в кадър, отгоре тръгва живият WebGL макет. Няма ли WebGL, кадърът
   просто остава. Жив е само един макет наведнъж.
   ===================================================================== */
import { useEffect, useRef, useState } from "react";
import type { Dvigatel, Izgled } from "./osnova/dvigatel";
import { TEMI, type ImeTema } from "./spisak";
import st from "./diorama.module.css";

let aktiven: { spri(): void } | null = null;

/** Първо страницата: 3D-то чака пълното зареждане и свободен миг. */
function pokoy() {
  return new Promise<void>((ok) => {
    const posle = () => { if (typeof requestIdleCallback === "function") requestIdleCallback(() => ok(), { timeout: 1200 }); else setTimeout(ok, 250); };
    if (document.readyState === "complete") posle(); else addEventListener("load", posle, { once: true });
  });
}

const IZGLEDI: [Izgled, string][] = [["obsht", "Общ изглед"], ["otgore", "Отгоре"], ["otblizo", "Отблизо"]];

export function DemoDiorama({ tema, ton = "svetlo", kade = "vinagi", className }: {
  tema: ImeTema;
  ton?: "svetlo" | "tamno";
  kade?: "telefon" | "desktop" | "vinagi";
  className?: string;
}) {
  const o = TEMI[tema];
  const scena = useRef<HTMLDivElement>(null);
  const platno = useRef<HTMLDivElement>(null);
  const nadpisi = useRef<HTMLDivElement>(null);
  const dv = useRef<Dvigatel | null>(null);
  const golemina = useRef<HTMLButtonElement>(null);
  const [sast, setSast] = useState<"kadar" | "zhivo" | "rezerven">("kadar");
  const [golyam, setGolyam] = useState(false);
  const [izgled, setIzgled] = useState<Izgled>("obsht");

  useEffect(() => {
    const el = scena.current, pl = platno.current, nad = nadpisi.current;
    if (!el || !pl || !nad || typeof IntersectionObserver === "undefined") return;
    let otkazan = false, tragnal = false;
    const spri = () => {
      dv.current?.osvobodi();
      dv.current = null;
      tragnal = false;
      nad.replaceChildren();
      // бутоните изчезват заедно с 3D-то: целият екран се затваря, за да не остане страницата заключена
      if (!otkazan) { setGolyam(false); setSast("kadar"); }
    };
    const az = { spri };
    const tragni = async () => {
      if (tragnal) return;
      tragnal = true;
      try {
        await pokoy();
        if (otkazan) return;
        const [{ pusni }, m] = await Promise.all([import("./osnova/dvigatel"), TEMI[tema].zaredi()]);
        if (otkazan) return;
        if (aktiven && aktiven !== az) aktiven.spri();
        aktiven = az;
        dv.current = pusni(pl, m.default, (ets) => ets.map((e) => {
          const s = document.createElement("span");
          s.className = st.etiket;
          s.textContent = e.t;
          nad.appendChild(s);
          return s;
        }), {
          spokoyno: matchMedia("(prefers-reduced-motion: reduce)").matches,
          gotovo: () => { if (!otkazan) setSast("zhivo"); },
          zaguben: () => { spri(); if (!otkazan) setSast("rezerven"); },
        });
      } catch {
        // няма WebGL или е отказан: остава готовият кадър
        pl.replaceChildren();
        nad.replaceChildren();
        if (!otkazan) setSast("rezerven");
      }
    };
    const io = new IntersectionObserver(([z]) => {
      if (z.isIntersecting) { if (dv.current) dv.current.vKadar(true); else void tragni(); }
      else dv.current?.vKadar(false);
    }, { rootMargin: "60px 0px" });
    io.observe(el);
    return () => {
      otkazan = true;
      io.disconnect();
      spri();
      if (aktiven === az) aktiven = null;
    };
  }, [tema]);

  // уголемяване: същото платно отива в най-горния слой, без второ зареждане
  useEffect(() => {
    const el = scena.current;
    if (!golyam || !el) return;
    try { el.showPopover?.(); } catch { /* стар браузър: остава на място */ }
    dv.current?.svoboden(true);
    const pred = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const kl = (e: KeyboardEvent) => { if (e.key === "Escape") setGolyam(false); };
    addEventListener("keydown", kl);
    const kopche = golemina.current; // един и същ бутон: „Затвори“, после пак „Разгледай“
    kopche?.focus({ preventScroll: true });
    return () => {
      removeEventListener("keydown", kl);
      document.documentElement.style.overflow = pred;
      try { el.hidePopover?.(); } catch { /* вече е затворен */ }
      dv.current?.svoboden(false);
      dv.current?.izgled("obsht");
      setIzgled("obsht");
      kopche?.focus({ preventScroll: true });
    };
  }, [golyam]);

  return (
    <figure className={`${st.ramka} ${st[kade]} ${st[ton]}${className ? ` ${className}` : ""}`} data-diorama={tema} data-sastoyanie={sast}>
      <div ref={scena} popover="manual" className={`${st.scena}${golyam ? ` ${st.golyam}` : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- готов кадър с прозрачен фон, вече оптимизиран */}
        <img className={st.kadar} src={`/demo-3d/${tema}.webp`} alt={o.alt} width={1200} height={900} loading="eager" fetchPriority="high" decoding="async" />
        <div ref={platno} className={st.platno} />
        <div ref={nadpisi} className={st.nadpisi} aria-hidden="true" />
        {sast === "zhivo" ? (
          <div className={st.kopcheta}>
            {golyam ? IZGLEDI.map(([i, ime]) => (
              <button key={i} type="button" className={st.kopche} aria-pressed={izgled === i} onClick={() => { setIzgled(i); dv.current?.izgled(i); }}>
                {ime}
              </button>
            )) : null}
            <button ref={golemina} type="button" className={`${st.kopche} ${st.golemina}`} aria-expanded={golyam} onClick={() => setGolyam((v) => !v)}>
              <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                <path d={golyam ? "M3 3l10 10M13 3L3 13" : "M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5L9 7M2.5 13.5L7 9"} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {golyam ? "Затвори" : "Разгледай"}
            </button>
          </div>
        ) : null}
      </div>
    </figure>
  );
}
