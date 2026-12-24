"use client";
/* Лек плейър за видео от YouTube: плакат + бутон. Самият плейър (~1 MB
   скриптове) се зарежда чак при натискане. Без JavaScript бутонът е обикновена
   връзка към видеото, затова нищо не се губи. */
import { useState } from "react";

/** Връзката изчезва при пускане: фокусът влиза в плейъра, за да не падне в началото на страницата. */
const fokusirai = (el: HTMLIFrameElement | null) => el?.focus({ preventScroll: true });

export function VideoYT({ youtubeId, zaglavie }: { youtubeId: string; zaglavie: string }) {
  const [pusnato, setPusnato] = useState(false);
  if (pusnato) {
    return (
      <div className="rk-video-kadar">
        <iframe
          ref={fokusirai}
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
          title={zaglavie}
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  return (
    <a
      className="rk-video-kadar"
      href={`https://www.youtube.com/watch?v=${youtubeId}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Пусни видеото: ${zaglavie}`}
      onClick={(e) => {
        // Нов раздел по желание на човека (Cmd/Ctrl/среден бутон) остава връзка.
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        setPusnato(true);
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- плакатът идва готов от YouTube */}
      <img src={`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`} alt="" width={480} height={360} loading="lazy" decoding="async" />
      <span className="rk-video-pusni" aria-hidden>
        <svg viewBox="0 0 24 24" width="30" height="30">
          <path d="M8 5.2v13.6a.8.8 0 0 0 1.22.68l11-6.8a.8.8 0 0 0 0-1.36l-11-6.8A.8.8 0 0 0 8 5.2Z" fill="currentColor" />
        </svg>
      </span>
    </a>
  );
}
