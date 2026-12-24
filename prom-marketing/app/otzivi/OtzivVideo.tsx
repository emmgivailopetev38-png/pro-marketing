"use client";
/* Видеото на отзива със същото копче за пускане като на /uspehi (стилът идва
   от `.pb figure button.group` във vatreshni.css). Без JavaScript остават
   вградените контроли на браузъра. */
import { useRef, useState, useSyncExternalStore } from "react";
import { Play } from "lucide-react";
import { track } from "@/lib/analytics/track";
import type { Karta } from "@/lib/site/otzivi-videa";

const bezAbonament = () => () => {};

export function OtzivVideo({ k }: { k: Karta }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const sJs = useSyncExternalStore(bezAbonament, () => true, () => false);

  const play = () => {
    setOn(true);
    track("video_play", { location: "otzivi", clip: k.id });
    void ref.current?.play().catch(() => {});
  };

  return (
    <figure className="relative m-0 mx-auto w-full max-w-[340px] overflow-hidden rounded-xl md:max-w-none" style={{ aspectRatio: "9 / 16", background: "#000" }}>
      <video
        ref={ref}
        controls={!sJs || on}
        playsInline
        preload="none"
        poster={k.poster}
        className="h-full w-full object-cover"
        aria-label={`Видео отзив: ${k.who}, ${k.role}`}
      >
        <source src={k.video} type="video/mp4" />
      </video>
      {sJs && !on && (
        <button type="button" onClick={play} aria-label={`Пусни отзива на ${k.who}`} className="group absolute inset-0 flex items-end justify-center pb-6 transition">
          <span className="flex h-16 w-16 items-center justify-center rounded-full transition group-hover:scale-105">
            <Play className="h-6 w-6 translate-x-[2px]" fill="currentColor" aria-hidden />
          </span>
        </button>
      )}
    </figure>
  );
}
