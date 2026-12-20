"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { mozhe3D } from "./tri";

/** Зарежда 3D сцената чак когато стигнеш до нея. Без WebGL, на слабо устройство или при „Намали движението“ остава резервата. */
export function Lenivo3D({ rezerva, children, className }: { rezerva: ReactNode; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [rezhim, setRezhim] = useState<"chaka" | "3d" | "rezerva">("chaka");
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
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={className}>
      {rezhim === "3d" ? children : rezerva}
    </div>
  );
}
