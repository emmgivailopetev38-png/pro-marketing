"use client";
import { useEffect, useRef, useState } from "react";
import { NeuralCoreGL } from "@/components/landing/v2/NeuralCoreGL";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { GlRezerv } from "./GlRezerv";

/**
 * Голямото тяло в героя на /pitch (само настолен браузър).
 *
 * До 22.12.2026 беше гладка лъскава сфера без нито един детайл. Сега е
 * същото ядро като на началната: възли, пръти, плътен център, една светлина.
 * DPR таван 1.5; render loop-ът спи, когато героят е скролнат.
 */
export function ShaderOrb() {
  const reduced = useReducedMotion();
  const wrap = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (reduced) return null;
  return (
    <div ref={wrap} className="absolute inset-0">
      <GlRezerv>
        <NeuralCoreGL
          nodeCount={240}
          radius={1.3}
          colorA="#06b6d4"
          colorB="#6d3be0"
          lineColor="#2563b8"
          pulseColor="#8ff0ff"
          spin={0.7}
          svetlo={false}
          animate={inView}
        />
      </GlRezerv>
    </div>
  );
}
