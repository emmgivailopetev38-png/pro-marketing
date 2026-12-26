"use client";
import { useRef, useState } from "react";

/**
 * Обложка → натискане → видео. До натискането не се тегли нищо от видеото
 * (preload="none", без poster), обложката е lazy картинка. Звукът тръгва само
 * от натискането на човека. Пуснатото видео спира другите на страницата.
 * Има ли srcLeko, на телефон се пуска лекият файл (избира се при натискането).
 */
export function KlipVideo({ src, srcLeko, korica, opis, eager = false }: { src: string; srcLeko?: string; korica: string; opis: string; eager?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [pusnato, setPusnato] = useState(false);

  function pusni() {
    const v = ref.current;
    if (!v) return;
    if (srcLeko && !pusnato && window.matchMedia("(max-width: 767px)").matches) v.src = srcLeko;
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
          {/* 22.12.2026: долу, под надписа на обложката. В средата кръгът закриваше текста и лицето. */}
          <span
            aria-hidden
            className="absolute bottom-[2.5%] left-1/2 flex aspect-square w-[clamp(40px,16%,68px)] -translate-x-1/2 items-center justify-center rounded-full bg-white shadow-[0_6px_18px_-6px_rgba(0,0,0,0.6)]"
          >
            <svg viewBox="0 0 24 24" className="ml-[6%] w-[46%]" fill="#17693a">
              <path d="M7 4.5v15a1 1 0 0 0 1.53.85l12-7.5a1 1 0 0 0 0-1.7l-12-7.5A1 1 0 0 0 7 4.5Z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
