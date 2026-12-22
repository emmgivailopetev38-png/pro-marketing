"use client";
/* =====================================================================
   NeuralCore — the "2050" signature centerpiece.
   A slowly rotating sphere of glowing nodes (Fibonacci distribution)
   wired by faint synaptic lines, breathing, with a soft cursor parallax.

   Как се появява (преработено на 05.09.2026, защото „ядрото се бъгваше
   в началото"):

   1. ЛЕКАТА РЕШЕТКА (SVG) се рисува ВИНАГИ и се рендира и на сървъра —
      тоест е в първия HTML, преди какъвто и да е JavaScript. Без three.js:
      двете сметки на цвят са десет реда собствен код. Дотук телефонът
      сваляше 233 KB three, за да нарисува SVG, а ядрото се появяваше чак
      след хидратацията и изтеглянето на чънка — виждаше се как „изскача".

   2. На настолен браузър (fine pointer, > 820px), когато ядрото е в кадър,
      се тегли `NeuralCoreGL` (three + fiber) и след ПЪРВИЯ му нарисуван
      кадър canvas-ът се появява с кросфейд върху SVG-то, което после спира
      да се анимира. Дотук `lite` тръгваше от `true`, ефектът сменяше SVG →
      празно → WebGL в две резки стъпки, а render loop-ът стоеше на `never`,
      докато IntersectionObserver не се обади — сферата стоеше замръзнала.

   3. Дали сме на телефон се чете синхронно (`useSyncExternalStore` върху
      matchMedia), не с ефект след първото рендиране — така няма междинно
      състояние, което да се вижда.

   Респектира prefers-reduced-motion: статична решетка, без rAF, без WebGL.
   ===================================================================== */
import dynamic from "next/dynamic";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { GlRezerv } from "@/components/effects/GlRezerv";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { buildLiteGeometry, LiteLattice } from "./NeuralCoreLite";

export interface NeuralCoreProps {
  /** Node count on the sphere. More = denser brain. Default 220. */
  nodeCount?: number;
  /** Sphere radius in world units. Default 1.3. */
  radius?: number;
  /** Inner accent (poles lerp from this). Default electric cyan. */
  colorA?: string;
  /** Outer accent (poles lerp toward this). Default violet. */
  colorB?: string;
  /** Synapse line color. Default a cyan-blue. */
  lineColor?: string;
  /** Base auto-rotation speed (rad/frame-ish). Default 1. */
  spin?: number;
  /** Extra className on the wrapping <div>. */
  className?: string;
  /** Светъл фон (20.12.2026, зелената начална): нормално смесване вместо
   *  „светлинно" (adding), иначе цветовете избледняват до бяло. */
  svetlo?: boolean;
  /** Импулси по синапсите (цвят). Без него — без импулси. */
  pulseColor?: string;
  /** Под тази ширина (px) — само SVG, без three. По подразбиране 820. */
  glOt?: number;
  /** Само леката решетка, никога WebGL (напр. във футъра). */
  samoLeko?: boolean;
}

const NeuralCoreGL = dynamic(() => import("./NeuralCoreGL").then((m) => m.NeuralCoreGL), {
  ssr: false,
  loading: () => null,
});

/* ---- Телефон/тъч → само леката решетка. Чете се синхронно. -------------- */
function useLite(glOt: number): boolean {
  const query = `(max-width: ${glOt - 0.02}px), (pointer: coarse)`;
  const subscribe = useCallback(
    (cb: () => void) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    [query]
  );
  const get = useCallback(() => window.matchMedia(query).matches, [query]);
  // Сървърът не знае устройството: рисува леката решетка. Тя е и подложката,
  // върху която настолният браузър после кросфейдва WebGL-а — нищо не мига.
  return useSyncExternalStore(subscribe, get, () => true);
}

export function NeuralCore({
  nodeCount = 220,
  radius = 1.3,
  colorA = "#22d3ee",
  colorB = "#7c3aed",
  lineColor = "#3b82f6",
  spin = 1,
  className,
  svetlo = false,
  pulseColor,
  glOt = 820,
  samoLeko = false,
}: NeuralCoreProps) {
  const lite = useLite(glOt);
  const reduced = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/:/g, "");

  // В кадър ли е — за WebGL loop-а и за CSS анимациите на решетката.
  const [inView, setInView] = useState(true);
  // WebGL се монтира чак когато ядрото е било в кадър поне веднъж.
  const [everInView, setEverInView] = useState(
    () => typeof window !== "undefined" && typeof IntersectionObserver === "undefined"
  );
  const [glReady, setGlReady] = useState(false);

  const liteGeo = useMemo(() => buildLiteGeometry(nodeCount, colorA, colorB), [nodeCount, colorA, colorB]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([e]) => {
        setInView(e.isIntersecting);
        if (e.isIntersecting) setEverInView(true);
      },
      { rootMargin: "120px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const wantGL = !samoLeko && !lite && !reduced;
  const onReady = useCallback(() => setGlReady(true), []);
  // Свие ли се прозорецът под десктоп (или reduced motion) след като WebGL е рисувал,
  // canvas-ът се маха — тогава решетката трябва да се върне.
  const gl = wantGL && glReady;
  // При връщане на десктоп новият canvas пак чака първия си кадър.
  const onGone = useCallback(() => setGlReady(false), []);

  return (
    <div
      ref={wrapRef}
      className={`absolute inset-0 ${className ?? ""}`}
      aria-hidden
      data-yadro={gl ? "gl" : "svg"}
      style={{ contain: "layout paint" }}
    >
      {/* Леката решетка: винаги в HTML-а. Щом WebGL нарисува кадър — избледнява
          и спира да се анимира (visibility: hidden спира CSS анимациите). */}
      <div
        className="absolute inset-0"
        style={{
          opacity: gl ? 0 : 1,
          visibility: gl ? "hidden" : "visible",
          transition: "opacity 700ms ease, visibility 0s linear 700ms",
        }}
      >
        <LiteLattice
          uid={uid}
          geo={liteGeo}
          colorA={colorA}
          colorB={colorB}
          lineColor={lineColor}
          pulseColor={pulseColor}
          lineBoost={svetlo ? 2.2 : 1}
          animate={!reduced && !gl && inView}
        />
      </div>

      {wantGL && everInView && (
        <div
          className="absolute inset-0"
          style={{ opacity: gl ? 1 : 0, transition: "opacity 700ms ease" }}
        >
          <GlRezerv onGreshka={onGone}>
            <NeuralCoreGL
              nodeCount={nodeCount}
              radius={radius}
              colorA={colorA}
              colorB={colorB}
              lineColor={lineColor}
              spin={spin}
              svetlo={svetlo}
              pulseColor={pulseColor ?? colorA}
              animate={inView}
              onReady={onReady}
              onGone={onGone}
            />
          </GlRezerv>
        </div>
      )}
    </div>
  );
}
