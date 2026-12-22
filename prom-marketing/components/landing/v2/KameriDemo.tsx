"use client";

/* Демо клиповете на услугата „AI за камерите и касата“ (ServicesV2).
   Показват се само когато има клипове (KAMERI_DEMO в ServicesV2.tsx); без тях
   блокът не се рендва изобщо. Само НАШИ клипове (стоков кадър от Pexels + нашият
   AI анализ върху него) — никакви вградени чужди видеа от YouTube/Instagram/TikTok.
   Клиповете са без звук: muted, playsInline, preload="none", тръгват с натискане
   и се въртят в цикъл. Надписът „РЕАЛЕН КАДЪР“ и подписът са вътре в самите клипове. */

import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { track } from "@/lib/analytics/track";

export type KameriVideo = {
  src: string;
  poster: string;
  /** "9x16" (вертикално) или "16x9" (хоризонтално) */
  format: "9x16" | "16x9";
  /** какво се вижда — за екранните четци и бутона */
  opisanie: string;
  len?: string;
  /** "telefon" — само под 640 px, "kompyutar" — само от 640 px нагоре; празно — навсякъде */
  vidimo?: "telefon" | "kompyutar";
};

function Klip({ v }: { v: KameriVideo }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  /* Корицата (150–190 KB) се тегли чак когато клипът наближи екрана. Иначе трите корици
     тръгват с първото зареждане на началната, а блокът е далеч под първия екран.
     Скритият вариант (телефон/компютър) не се пресича никога и корицата му не се тегли. */
  const [blizo, setBlizo] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (zapisi) => {
        if (zapisi.some((z) => z.isIntersecting)) {
          setBlizo(true);
          io.disconnect();
        }
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const vertical = v.format === "9x16";
  const vidimo = v.vidimo === "telefon" ? "sm:hidden" : v.vidimo === "kompyutar" ? "hidden sm:block" : "";

  const play = () => {
    const el = ref.current;
    if (!el) return;
    track("video_play", { location: "services_kameri", clip: v.src });
    setPlaying(true);
    void el.play().catch(() => setPlaying(false));
  };

  return (
    <figure className={`m-0 ${vertical ? "mx-auto w-full max-w-[300px]" : "w-full"} ${vidimo}`}>
      <div
        className="pm-kam-media relative overflow-hidden bg-black"
        style={{ aspectRatio: vertical ? "9 / 16" : "16 / 9" }}
      >
        <video
          ref={ref}
          className="block h-full w-full object-cover"
          poster={blizo ? v.poster : undefined}
          preload="none"
          muted
          loop
          playsInline
          controls={playing}
          aria-label={v.opisanie}
        >
          <source src={v.src} type="video/mp4" />
        </video>
        {/* 20.12.2026 — 3D сканираща рамка: ъгли, лъч и „засечен" обект. Само
            докато клипът не е пуснат; не хваща кликове. */}
        {!playing && (
          <span aria-hidden className="pm-zh-skener">
            <span className="pm-zh-skener-ram" />
            <span className="pm-zh-skener-luch" />
            <span className="pm-zh-skener-obekt" />
          </span>
        )}
        {!playing && (
          <button type="button" onClick={play} className="pm-otz-play is-center" aria-label={`Пусни демото: ${v.opisanie}`}>
            <span className="pm-otz-btn">
              <span aria-hidden>
                <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
              </span>
              <span>Виж демото{v.len ? ` · ${v.len}` : ""}</span>
            </span>
          </button>
        )}
      </div>
      <figcaption className="pm-kam-cap">
        <span className="pm-kam-tag">Демо</span>
        <span>{v.opisanie.replace(/^Демо:\s*/, "")}</span>
      </figcaption>
    </figure>
  );
}

export function KameriDemo({ klipove }: { klipove: KameriVideo[] }) {
  if (klipove.length === 0) return null;
  return (
    <div className="pm-nova-demo">
      <div className="grid gap-5 sm:grid-cols-2">
        {klipove.map((v) => (
          <Klip key={v.src} v={v} />
        ))}
      </div>
      <p className="pm-nova-note mt-4">
        Реален кадър от магазин (стоково видео, Pexels). AI анализът е наш.
      </p>
    </div>
  );
}
