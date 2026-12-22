"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import type { ScenaVitrinaProps } from "./sceni/tipove";
import st from "./demota3d.module.css";

export type Pokaz3DDemo = { slug: string; tab: string; zaKogo: string; kakvo: string; href: string; korica: string };

/* Голямата сцена с превключвателя. Правилата:
   • сцената (three.js + моделът) се тегли чак когато секцията влезе в кадър; на телефон
     чак след „Пусни 3D-то“, за да не харчи данни на човек, който само скролва;
   • кодът ѝ се тегли около два екрана по-рано, а на другите: щом мишката мине през таба;
   • жива е само избраната сцена: при смяна старата се демонтира и сама освобождава контекста си;
   • колелцето скролва страницата (иначе сцената го хваща); приближаването е с +/−, щипка или ⌘;
   • докато сцената не е нарисувала първия кадър, стои корицата в същата кутия (без скок). */

const nishto = () => null;
const TEGLI = {
  hotel: () => import("./sceni/HotelScena"),
  kashta: () => import("./sceni/KashtaScena"),
  apartament: () => import("./sceni/ApartamentScena"),
  magazin: () => import("./sceni/MagazinScena"),
};
const SCENI: Record<string, ComponentType<ScenaVitrinaProps>> = {
  hotel: dynamic(TEGLI.hotel, { ssr: false, loading: nishto }),
  kashta: dynamic(TEGLI.kashta, { ssr: false, loading: nishto }),
  apartament: dynamic(TEGLI.apartament, { ssr: false, loading: nishto }),
  magazin: dynamic(TEGLI.magazin, { ssr: false, loading: nishto }),
};
/** Тегли кода на сцената предварително; при слаба мрежа грешката се вижда чак при показването. */
const podgotvi = (slug: string) => void TEGLI[slug as keyof typeof TEGLI]?.().catch(nishto);

type Sastoyanie = "chaka" | "zarezhda" | "gotovo" | "greshka";

function trybvaDopir() {
  return window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
}

export function Pokaz3D({ demota }: { demota: Pokaz3DDemo[] }) {
  const [izbran, setIzbran] = useState(demota[0]?.slug ?? "");
  const [pusnato, setPusnato] = useState(false);
  const [sast, setSast] = useState<Sastoyanie>("chaka");
  const [dopir, setDopir] = useState(false);
  const scena = useRef<HTMLDivElement>(null);

  // На десктоп сцената тръгва сама, когато секцията дойде в кадър. На телефон чака допир.
  useEffect(() => {
    const el = scena.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (z) => {
        if (!z.some((x) => x.isIntersecting)) return;
        io.disconnect();
        if (trybvaDopir()) setDopir(true);
        else setPusnato(true);
      },
      { rootMargin: "500px 0px" },
    );
    const rano = new IntersectionObserver(
      (z) => {
        if (!z.some((x) => x.isIntersecting)) return;
        rano.disconnect();
        if (!trybvaDopir()) podgotvi("hotel");
      },
      { rootMargin: "1800px 0px" },
    );
    io.observe(el);
    rano.observe(el);
    const kolelo = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) e.stopPropagation();
    };
    el.addEventListener("wheel", kolelo, { capture: true, passive: true });
    return () => {
      io.disconnect();
      rano.disconnect();
      el.removeEventListener("wheel", kolelo, { capture: true });
    };
  }, []);

  const izberi = (slug: string) => {
    if (slug === izbran) return;
    setIzbran(slug);
    setSast(pusnato ? "zarezhda" : "chaka");
  };

  const pusni = () => {
    setPusnato(true);
    setSast("zarezhda");
  };

  // Сцените приближават с колелце; бутоните им подават същото събитие.
  const priblizhi = (posoka: 1 | -1) => {
    const c = scena.current?.querySelector("canvas");
    c?.dispatchEvent(new WheelEvent("wheel", { deltaY: posoka * -120, ctrlKey: true, bubbles: true, cancelable: true }));
  };

  const gotovo = useCallback(() => setSast("gotovo"), []);
  const greshka = useCallback(() => setSast("greshka"), []);

  const d = demota.find((x) => x.slug === izbran) ?? demota[0];
  if (!d) return null;
  const Scena = SCENI[d.slug];
  const zhiva = pusnato && sast !== "greshka" && !!Scena;
  const sastoyanie = pusnato && sast === "chaka" ? "zarezhda" : sast;

  return (
    <div className={st.pokaz}>
      <div className={st.tabove} role="tablist" aria-label="3D демотата">
        {demota.map((x) => (
          <button
            key={x.slug}
            type="button"
            role="tab"
            id={`d3-tab-${x.slug}`}
            aria-selected={x.slug === izbran}
            aria-controls="d3-scena"
            className={st.tab}
            onPointerEnter={(e) => e.pointerType === "mouse" && podgotvi(x.slug)}
            onFocus={() => pusnato && podgotvi(x.slug)}
            onClick={() => izberi(x.slug)}
          >
            {x.tab}
          </button>
        ))}
      </div>

      <div
        ref={scena}
        id="d3-scena"
        role="tabpanel"
        aria-labelledby={`d3-tab-${d.slug}`}
        className={st.scena}
        data-slug={d.slug}
        data-sast={sastoyanie}
      >
        {zhiva ? (
          <div className={st.zhiva}>
            <Scena key={d.slug} onGotovo={gotovo} onGreshka={greshka} />
          </div>
        ) : null}

        <Image
          key={d.korica}
          src={d.korica}
          alt={`${d.tab} в 3D: кадър от демото`}
          fill
          sizes="(max-width: 1160px) 100vw, 1060px"
          className={st.korica}
        />

        {!pusnato && dopir ? (
          <button type="button" className={st.pusni} onClick={pusni}>
            <span aria-hidden="true">▶︎</span> Пусни 3D-то
          </button>
        ) : null}
        {sastoyanie === "zarezhda" ? (
          <span className={st.status} role="status">
            Зарежда 3D…
          </span>
        ) : null}
        {sast === "greshka" ? (
          <span className={st.status} role="status">
            3D не тръгна на това устройство. Пълното демо е на бутона отдолу.
          </span>
        ) : null}
        {sastoyanie === "gotovo" && d.slug !== "magazin" ? (
          <div className={st.zum} role="group" aria-label="Приближаване">
            <button type="button" aria-label="Приближи" onClick={() => priblizhi(1)}>
              +
            </button>
            <button type="button" aria-label="Отдалечи" onClick={() => priblizhi(-1)}>
              −
            </button>
          </div>
        ) : null}
        {sastoyanie === "gotovo" ? <span className={st.podskazka}>Плъзни, за да огледаш</span> : null}
        <span className={st.etiket}>Анонимно демо · примерни данни</span>
      </div>

      <div className={st.opis}>
        <div>
          <p className={st.zaKogo}>За {d.zaKogo}</p>
          <p className={st.kakvo}>{d.kakvo}</p>
        </div>
        <a href={d.href} className={st.vlez}>
          Влез в демото <span aria-hidden="true">→</span>
        </a>
      </div>
    </div>
  );
}
