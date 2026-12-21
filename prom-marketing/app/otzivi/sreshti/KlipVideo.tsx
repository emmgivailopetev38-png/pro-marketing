"use client";
import { useRef, useState } from "react";

/**
 * Обложка → натискане → видео. До натискането не се тегли нищо от видеото
 * (preload="none", без poster), обложката е lazy картинка. Звукът тръгва само
 * от натискането на човека. Пуснатото видео спира другите на страницата.
 */
export function KlipVideo({ src, korica, opis, eager = false }: { src: string; korica: string; opis: string; eager?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [pusnato, setPusnato] = useState(false);

  function pusni() {
    const v = ref.current;
    if (!v) return;
    setPusnato(true);
    void v.play().catch(() => {});
  }

  return (
    <div className="relative w-full overflow-hidden rounded-xl" style={{ aspectRatio: "9 / 16", background: "#000" }}>
      <video
        ref={ref}
        src={src}
        preload="none"
        playsInline
        controls={pusnato}
        onPlay={(e) => {
          document.querySelectorAll("video").forEach((d) => {
            if (d !== e.currentTarget) d.pause();
          });
        }}
        className="absolute inset-0 h-full w-full object-cover"
        aria-label={opis}
      />
      {!pusnato && (
        <button type="button" onClick={pusni} className="absolute inset-0 block h-full w-full" aria-label={`Пусни: ${opis}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={korica}
            alt=""
            width={540}
            height={960}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <span
            aria-hidden
            className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-2xl"
            style={{ background: "rgba(0,0,0,0.55)", color: "#fff", border: "2px solid rgba(255,255,255,0.85)" }}
          >
            ▶
          </span>
        </button>
      )}
    </div>
  );
}
