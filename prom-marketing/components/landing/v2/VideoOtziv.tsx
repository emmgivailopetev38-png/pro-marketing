"use client";
/* ---------------------------------------------------------------------------
   VideoOtziv — един видео отзив на клиент: плакат, бутон „Пусни“, цитат, кой е.

   24.12.2026 — изваден от HeroV3.tsx, за да стои и до календара на /booking
   (доказателство точно там, където човек дава телефона си). Данните са от
   lib/site/otzivi-videa.ts. Видеото се тегли чак при натискане (preload="none"),
   звукът го пуска човекът. Стиловете са .pm-otz* в app/v2/zeleno.css.
--------------------------------------------------------------------------- */

import { useRef, useState, type CSSProperties } from "react";
import { Play } from "lucide-react";
import { track } from "@/lib/analytics/track";
import type { Karta } from "@/lib/site/otzivi-videa";
import { nb } from "@/lib/site/tipografia";
import { useBlizo } from "@/lib/ui/use-blizo";

export function VideoOtziv({ k, location = "hero_otzivi" }: { k: Karta; location?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const blizo = useBlizo(ref);

  const play = () => {
    const v = ref.current;
    if (!v) return;
    track("video_play", { location, clip: k.id });
    setPlaying(true);
    void v.play().catch(() => setPlaying(false));
  };

  return (
    <figure className="pm-otz m-0" data-zh-tilt="4">
      <span aria-hidden className="pm-zh-blyasak" />
      <div className="pm-otz-media">
        <video
          ref={ref}
          poster={blizo ? k.poster : undefined}
          // на компютър отзивите са в първия екран: там плакатът идва с HTML-а (ritam.css)
          style={{ "--pm-plakat": `url("${k.poster}")` } as CSSProperties}
          preload="none"
          playsInline
          controls={playing}
          onEnded={() => setPlaying(false)}
          aria-label={`Видео отзив: ${k.who}, ${k.role}`}
        >
          <source src={k.video} type="video/mp4" />
        </video>
        {!playing && (
          <button type="button" className="pm-otz-play" onClick={play} aria-label={`Пусни отзива на ${k.who}`}>
            <span className="pm-otz-btn">
              <span aria-hidden>
                <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
              </span>
              <span>Пусни · {k.len}</span>
            </span>
          </button>
        )}
      </div>
      <figcaption className="pm-otz-body">
        <p className="pm-otz-quote">„{nb(k.quote)}“</p>
        <p className="pm-otz-who">
          <strong>{k.who}</strong>, {k.role}
        </p>
      </figcaption>
    </figure>
  );
}
