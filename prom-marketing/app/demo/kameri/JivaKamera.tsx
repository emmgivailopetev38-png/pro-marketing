"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { CHASOVE, PARVI_CHAS, type Chas, type Kamera, type Obekt } from "./danni";
import { LINIA_MAX, LINIA_MIN, SHIR, VIS, naOpashka, novStan, smeniLinia, stapka, uskorenie, zagrei, type Linia, type Potok, type Stan } from "./dvijenie";
import { risuvaiFon } from "./fonove";
import { risuvai } from "./risuvai";
import st from "./ekrani.module.css";

/* Живата сцена. Броенето е в dvijenie.ts; тук само въртим часовника, рисуваме
   и казваме нагоре какво се е сменило. Спира, когато не се вижда. */

export interface Otchitane {
  presichania: number;
  belejki: number;
  chakat: number;
  vKadara: number;
  vreme: number;
}

export const potok = (k: Kamera, c: Chas): Potok => {
  if (k.vid === "kasa") return { tragvat: c.belejki, spirat: c.belejki, maxOpashka: c.opashka };
  if (k.vid === "zala") return { tragvat: c.spreli, spirat: c.spreli, maxOpashka: 9 };
  return { tragvat: c.minali, spirat: c.spreli, maxOpashka: c.opashka };
};

export interface ZaKamera {
  obekt: Obekt;
  kamera: Kamera;
  nachalo: number;
  kraj: boolean;
  varvi: boolean;
  linia: Linia;
  liniaX: number;
  popraven: boolean;
  /** Расте при „Следващ кадър“ (когато движението е намалено). */
  kadri: number;
  otchet: (o: Otchitane) => void;
  premesti: (x: number) => void;
}

export function JivaKamera(p: ZaKamera) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stan = useRef<Stan | null>(null);
  const zhivo = useRef(p);
  const narisuvai = useRef<() => void>(() => {});
  const varti = useRef<(dt: number) => void>(() => {});
  const vlachi = useRef(false);

  useEffect(() => {
    zhivo.current = p;
  });

  /* Нов обект, камера, час или вид линия = ново броене от този момент (компонентът се пуска наново с key). */
  useEffect(() => {
    const el = ref.current;
    const c = el?.getContext("2d");
    if (!el || !c) return;
    const { obekt, kamera, linia, liniaX, nachalo } = zhivo.current;
    const chasNa = (v: number) => obekt.chasove[Math.min(CHASOVE.length - 1, Math.max(0, Math.floor(v - PARVI_CHAS)))];
    const s = zagrei(novStan(kamera.vid, linia, liniaX, Math.floor(nachalo * 7)), potok(kamera, chasNa(nachalo)));
    stan.current = s;
    let vreme = nachalo;
    let posledno = "";
    let fon: HTMLCanvasElement | null = null;
    let mashtab = 1;

    const kazhi = () => {
      const o: Otchitane = { presichania: s.presichania, belejki: s.belejki, chakat: naOpashka(s).length, vKadara: s.figuri.length, vreme };
      const klyuch = `${o.presichania}|${o.belejki}|${o.chakat}|${o.vKadara}|${Math.floor(vreme * 60)}`;
      if (klyuch === posledno) return;
      posledno = klyuch;
      zhivo.current.otchet(o);
    };
    const opis = () => ({ obekt: obekt.id, maneken: zhivo.current.popraven ? ("popraven" as const) : ("sgreshen" as const), shrift: getComputedStyle(el).fontFamily });
    const nachertai = () => {
      c.setTransform(mashtab, 0, 0, mashtab, 0, 0);
      risuvai(c, zhivo.current.kraj ? { ...s, figuri: [], linia: s.linia } : s, { ...opis(), prazno: zhivo.current.kraj }, fon ?? undefined);
    };
    const razmer = () => {
      mashtab = Math.min(3.5, ((el.clientWidth || SHIR) / SHIR) * Math.min(2, window.devicePixelRatio || 1));
      el.width = Math.round(SHIR * mashtab);
      el.height = Math.round(VIS * mashtab);
      fon = document.createElement("canvas");
      fon.width = el.width;
      fon.height = el.height;
      const f = fon.getContext("2d");
      f?.setTransform(mashtab, 0, 0, mashtab, 0, 0);
      if (f) risuvaiFon(f, { obekt: obekt.id, vid: kamera.vid, raft: "pulen" });
      nachertai();
    };
    const napred = (dt: number) => {
      const pt = potok(kamera, chasNa(vreme));
      stapka(s, pt, dt);
      vreme = Math.min(20, vreme + (dt * uskorenie(kamera.vid, pt)) / 3600);
    };
    narisuvai.current = () => {
      nachertai();
      kazhi();
    };
    varti.current = (sek) => {
      for (let i = 0; i < sek * 30; i++) napred(1 / 30);
      nachertai();
      kazhi();
    };

    let kadar = 0;
    let predi = 0;
    let vizhda = true;
    const tik = (sega: number) => {
      kadar = requestAnimationFrame(tik);
      const dt = Math.min(0.05, (sega - predi) / 1000 || 0);
      predi = sega;
      if (!vizhda || !zhivo.current.varvi || zhivo.current.kraj) return;
      napred(dt);
      nachertai();
      kazhi();
    };
    razmer();
    kazhi();
    const ro = new ResizeObserver(razmer);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      vizhda = e.isIntersecting;
    });
    io.observe(el);
    void document.fonts?.ready.then(nachertai);
    kadar = requestAnimationFrame(tik);
    return () => {
      cancelAnimationFrame(kadar);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (stan.current) smeniLinia(stan.current, p.linia, p.liniaX);
    narisuvai.current();
  }, [p.linia, p.liniaX, p.popraven, p.kraj]);

  const parvi = useRef(p.kadri);
  useEffect(() => {
    if (p.kadri === parvi.current) return;
    parvi.current = p.kadri;
    varti.current(4);
  }, [p.kadri]);

  const mozhe = p.linia === "prohod" && (p.kamera.vid === "prohod" || p.kamera.vid === "vhod") && !p.kraj;
  const kadeX = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return ((e.clientX - r.left) / r.width) * SHIR;
  };

  return (
    <canvas
      ref={ref}
      width={SHIR}
      height={VIS}
      className={`${st.kadar} ${mozhe ? st.kadarVlachi : ""}`}
      role={mozhe ? "slider" : "img"}
      tabIndex={mozhe ? 0 : undefined}
      aria-valuemin={mozhe ? LINIA_MIN : undefined}
      aria-valuemax={mozhe ? LINIA_MAX : undefined}
      aria-valuenow={mozhe ? p.liniaX : undefined}
      onKeyDown={(e) => {
        const posoka = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
        if (!mozhe || !posoka) return;
        e.preventDefault();
        p.premesti(Math.min(LINIA_MAX, Math.max(LINIA_MIN, p.liniaX + posoka * 10)));
      }}
      aria-label={`${mozhe ? "Линия на броене, мести се със стрелките. " : ""}Рисувана симулация: ${p.obekt.ime}, камера „${p.kamera.ime}“. AI огражда хората и ги брои.`}
      onPointerDown={(e) => {
        if (!mozhe || Math.abs(kadeX(e) - p.liniaX) > 30) return;
        vlachi.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (vlachi.current) p.premesti(Math.round(Math.min(LINIA_MAX, Math.max(LINIA_MIN, kadeX(e)))));
      }}
      onPointerUp={() => {
        vlachi.current = false;
      }}
      onPointerCancel={() => {
        vlachi.current = false;
      }}
    />
  );
}
