"use client";

import { track } from "@/lib/analytics/track";

/** Истинският плейър: клиентски е само заради броенето на пусканията. */
export function PleyarGlas({ src, poster, ime }: { src: string; poster: string; ime: string }) {
  return (
    <video
      controls
      preload="none"
      playsInline
      poster={poster}
      width={720}
      height={900}
      aria-label={ime}
      onPlay={(e) => {
        if (e.currentTarget.currentTime < 0.5) track("uspehi_video_play", { clip: "eli-zvani", kade: "glasov-ai-agent" });
      }}
    >
      <source src={src} type="video/mp4" />
    </video>
  );
}
