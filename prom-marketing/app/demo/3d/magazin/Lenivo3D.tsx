"use client";

import { createContext, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { mozhe3D } from "./tri";

/** Сцената го вика, ако WebGL не тръгне или контекстът падне: на нейно място идва резервата. */
export const Greshka3D = createContext<() => void>(() => {});

/** Зарежда 3D сцената чак когато стигнеш до нея. Без WebGL, на слабо устройство или при „Намали движението“ остава резервата. */
export function Lenivo3D({ rezerva, children, className }: { rezerva: ReactNode; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [rezhim, setRezhim] = useState<"chaka" | "3d" | "rezerva">("chaka");
  const greshka = useCallback(() => setRezhim("rezerva"), []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (e) => {
        if (e.some((x) => x.isIntersecting)) {
          setRezhim(mozhe3D() ? "3d" : "rezerva");
          io.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);
    // на телефон далечната сцена се маха, за да не стоят три сцени в паметта едновременно
    const dalech = new IntersectionObserver(
      (e) => {
        const telefon = window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches;
        if (!telefon || e[e.length - 1].isIntersecting) return;
        setRezhim((r) => {
          if (r !== "3d") return r;
          el.style.minHeight = `${el.offsetHeight}px`; // страницата не подскача
          io.observe(el);
          return "chaka";
        });
      },
      { rootMargin: "600px 0px" },
    );
    dalech.observe(el);
    return () => {
      io.disconnect();
      dalech.disconnect();
    };
  }, []);
  return (
    <div ref={ref} className={className}>
      {rezhim === "3d" ? <Greshka3D value={greshka}>{children}</Greshka3D> : rezerva}
    </div>
  );
}
