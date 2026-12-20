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
   • жива е само избраната сцена: при смяна старата се демонтира и контекстът ѝ се освобождава;
   • докато сцената не е нарисувала първия кадър, стои корицата в същата кутия (без скок). */

const nishto = () => null;
const SCENI: Record<string, ComponentType<ScenaVitrinaProps>> = {
  hotel: dynamic(() => import("./sceni/HotelScena"), { ssr: false, loading: nishto }),
  kashta: dynamic(() => import("./sceni/KashtaScena"), { ssr: false, loading: nishto }),
  apartament: dynamic(() => import("./sceni/ApartamentScena"), { ssr: false, loading: nishto }),
  magazin: dynamic(() => import("./sceni/MagazinScena"), { ssr: false, loading: nishto }),
};

type Sastoyanie = "chaka" | "zarezhda" | "gotovo" | "greshka";

function trybvaDopir() {
  return window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
}

/** Освобождава WebGL контекстите на платната (ако сцената не го е направила сама). */
function osvobodi(platna: HTMLCanvasElement[]) {
  for (const c of platna) {
    const gl = (c.getContext("webgl2") ?? c.getContext("webgl")) as WebGLRenderingContext | null;
    if (gl && !gl.isContextLost()) gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

export function Pokaz3D({ demota }: { demota: Pokaz3DDemo[] }) {
  const [izbran, setIzbran] = useState(demota[0]?.slug ?? "");
  const [pusnato, setPusnato] = useState(false);
  const [sast, setSast] = useState<Sastoyanie>("chaka");
  const [dopir, setDopir] = useState(false);
  const scena = useRef<HTMLDivElement>(null);
  const platna = useRef<HTMLCanvasElement[]>([]);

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
      { rootMargin: "200px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Пазим платната на живата сцена, за да освободим контекста ѝ при смяна или при излизане.
  useEffect(() => {
    if (sast !== "gotovo") return;
    platna.current = Array.from(scena.current?.querySelectorAll("canvas") ?? []);
  }, [sast, izbran]);
  useEffect(() => () => osvobodi(platna.current), []);

  const izberi = (slug: string) => {
    if (slug === izbran) return;
    // всички платна в кутията, и на сцена, която още зарежда
    const stari = Array.from(new Set([...platna.current, ...Array.from(scena.current?.querySelectorAll("canvas") ?? [])]));
    platna.current = [];
    osvobodi(stari);
    setIzbran(slug);
    setSast(pusnato ? "zarezhda" : "chaka");
  };

  const pusni = () => {
    setPusnato(true);
    setSast("zarezhda");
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
          sizes="(max-width: 1240px) 100vw, 1180px"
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
