"use client";

/* Демо видеото на услугата „AI за камерите и касата“ (ServicesV2).
   Показва се само когато има клип (KAMERI_DEMO в ServicesV2.tsx); без него
   блокът не се рендва изобщо. Само НАШ клип — никакви чужди видеа от
   YouTube/Instagram/TikTok. Плакат, preload="none", тръгва с натискане,
   звукът го пуска човекът от контролите. */

import { useRef, useState } from "react";
import { Play } from "lucide-react";
import { track } from "@/lib/analytics/track";

export type KameriVideo = {
  src: string;
  poster: string;
  /** "9x16" (вертикално) или "16x9" (хоризонтално) */
  format: "9x16" | "16x9";
  /** какво се вижда, за екранните четци и надписа под клипа */
  opisanie: string;
  len?: string;
};

export function KameriDemo({ v }: { v: KameriVideo }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const vertical = v.format === "9x16";

  const play = () => {
    const el = ref.current;
    if (!el) return;
    track("video_play", { location: "services_kameri", clip: v.src });
    setPlaying(true);
    void el.play().catch(() => setPlaying(false));
  };

  return (
    <figure className={`m-0 ${vertical ? "mx-auto w-full max-w-[300px]" : "w-full"}`}>
      <div
        className="relative overflow-hidden rounded-xl border border-white/15 bg-black"
        style={{ aspectRatio: vertical ? "9 / 16" : "16 / 9" }}
      >
        <video
          ref={ref}
          className="block h-full w-full object-cover"
          poster={v.poster}
          preload="none"
          playsInline
          controls={playing}
          onEnded={() => setPlaying(false)}
          aria-label={v.opisanie}
        >
          <source src={v.src} type="video/mp4" />
        </video>
        {!playing && (
          <button type="button" onClick={play} className="pm-otz-play" aria-label={`Пусни демото: ${v.opisanie}`}>
            <span className="pm-otz-btn">
              <span aria-hidden>
                <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
              </span>
              <span>Виж демото{v.len ? ` · ${v.len}` : ""}</span>
            </span>
          </button>
        )}
      </div>
      <figcaption className="mt-2 text-[14px] text-[#b5d3bd]">{v.opisanie}</figcaption>
    </figure>
  );
}
