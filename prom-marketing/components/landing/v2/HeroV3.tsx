"use client";
/* ---------------------------------------------------------------------------
   HeroV3 — първият екран на началната страница.

   20.12.2026 — редизайн в гамата на ivailopetev.com (app/v2/zeleno.css):
   - Едно обещание, един главен бутон (червен, единственото червено).
     Под него гласовият агент от браузъра и два верни реда.
   - Веднага под обещанието: ВИДЕО ОТЗИВИТЕ на истинските клиенти
     (lib/site/otzivi-videa.ts, същите като на /otzivi). Доказателството е
     в първия екран. Лицата са открити; строителят е скрит по негово желание.
     Плакат, preload="none", тръгват с натискане, звукът го пуска човекът.
     На телефон и таблет се плъзгат с палец (хоризонтален скрол със спиране).
   - Клипът на Ивайло „Прав, в лобито“ е в галерията по-долу (VideoGalleryV2).
   (20.12.2026 — свалена „30 дни гаранция или не плащаш“: нямаме такова условие.)
--------------------------------------------------------------------------- */

import { useRef, useState } from "react";
import { Check, Phone, Play } from "lucide-react";
import { openBookingPopup } from "@/lib/cal/embed";
import { track } from "@/lib/analytics/track";
import { CLIENT_BRANCHES, CLIENT_CASES, SHOW_CLIENT_NAMES } from "@/lib/site/clients";
import { IVO, KATI, NELI_FIRMI, STROITEL, type Karta } from "@/lib/site/otzivi-videa";
import { VoiceReceptionButton } from "./VoiceReceptionButton";
import { HeroYadro } from "./zhivo/HeroYadro";
import { CRM } from "@/lib/site/rezultati";
import { SAIT_KONTAKT } from "@/lib/site/kontakt";
import { nb } from "@/lib/site/tipografia";

const PROOF = [
  `${CRM.klienti} клиента досега`,
  "На български, денонощно",
];

/* Редът: двама собственици с открито лице, строителят, после Кати. */
const OTZIVI_VIDEO: Karta[] = [IVO, NELI_FIRMI, STROITEL, KATI];

function VideoOtziv({ k }: { k: Karta }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const play = () => {
    const v = ref.current;
    if (!v) return;
    track("video_play", { location: "hero_otzivi", clip: k.id });
    setPlaying(true);
    void v.play().catch(() => setPlaying(false));
  };

  return (
    <figure className="pm-otz m-0" data-zh-tilt="4">
      <span aria-hidden className="pm-zh-blyasak" />
      <div className="pm-otz-media">
        <video
          ref={ref}
          poster={k.poster}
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

export function HeroV3() {
  return (
    <section id="top" className="relative overflow-hidden">
      {/* На телефон редът е: обещание и бутон → видео отзивите → гласовият агент и
          верните редове. Така отзивите излизат още при първото плъзгане. */}
      <div className="v2-wrap pm-hero-wrap flex flex-col pb-12 pt-28 sm:pt-32 lg:pb-16">
        {/* 20.12.2026 — ядрото се върна: вдясно от заглавието на десктоп, бледо зад
            него на телефон (components/landing/v2/zhivo/HeroYadro.tsx). */}
        <div className="pm-hero-grid order-1">
        <HeroYadro />
        <div className="pm-hero-tekst max-w-[1100px]">
          <span className="pm-pill">AI автоматизация · Пловдив · цяла България</span>

          <h1 className="pm-hero-h1 mt-5" lang="bg">
            {/* Двете изречения на отделни редове от таблет нагоре. */}
            <span className="sm:block">{nb("Телефонът ти вдига сам.")} </span>
            {nb("Клиентите ")}
            <mark>{nb("се записват сами.")}</mark>
          </h1>

          <p className="pm-hero-sub max-w-[680px]">
            {nb("Гласов и чат агент на български поема обажданията, записва часове и праща оферти. Денонощно.")}{" "}
            <strong className="font-semibold text-[var(--pm-ink)]">Ти виждаш само резултата.</strong>
          </p>

          {/* Главният път (среща) и тихият втори (обаждане). Еднаква височина. */}
          <div className="pm-cta-row mt-8">
            <button
              type="button"
              onClick={() => {
                track("cta_clicked", { location: "hero_v3", target: "booking" });
                void openBookingPopup();
              }}
              className="pm-btn"
            >
              Безплатен разговор с Ивайло
              <span aria-hidden className="pm-strelka">→</span>
            </button>
            <a
              href={SAIT_KONTAKT.href}
              onClick={() => track("cta_clicked", { location: "hero_v3", target: "phone" })}
              className="pm-btn-sec pm-btn-tel"
              aria-label={`Обади се: ${SAIT_KONTAKT.display}`}
            >
              <Phone aria-hidden className="h-[18px] w-[18px]" />
              <span className="pm-tab-num">{SAIT_KONTAKT.display}</span>
            </a>
          </div>
        </div>
        </div>

        {/* Гласовият агент и верните редове. Един-единствен бутон (иначе ?glas=1
            би отворил два прозореца) — на телефон слиза под видео отзивите. */}
        <div className="order-3 mt-8 flex flex-col items-start gap-5 sm:order-2 sm:mt-5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-7">
          <VoiceReceptionButton variant="inline" />
          <ul className="m-0 flex flex-col gap-2 p-0 text-[16px] text-[var(--pm-mut)] sm:flex-row sm:flex-wrap sm:gap-x-6">
            {PROOF.map((t) => (
              <li key={t} className="inline-flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0 text-[var(--pm-g)]" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </div>

        {/* Видео отзивите — веднага под обещанието */}
        <div id="video-otzivi" className="order-2 mt-10 scroll-mt-24 sm:order-3 lg:mt-12">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
            <h2 className="pm-h3 m-0">
              Клиентите ни, с техните думи
            </h2>
            <a
              href="/otzivi"
              className="inline-flex min-h-[44px] items-center text-[16px] font-semibold text-[var(--pm-g)] underline decoration-[var(--pm-line)] decoration-2 underline-offset-4 hover:decoration-[var(--pm-g)]"
            >
              Всички видео отзиви →
            </a>
          </div>
          <div className="pm-otz-row" role="list">
            {OTZIVI_VIDEO.map((k) => (
              <div key={k.id} role="listitem">
                <VideoOtziv k={k} />
              </div>
            ))}
          </div>
          <p className="mt-3 text-[14px] text-[var(--pm-faint)]">
            Реални кадри от клиентите ни.
          </p>
        </div>

        {/* Браншовете на клиентите — имена след съгласие (lib/site/clients.ts) */}
        <div className="order-4 mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--pm-line)] pt-6">
          <span className="text-[13px] font-extrabold uppercase tracking-[0.14em] text-[var(--pm-g)]">Работим с</span>
          {(SHOW_CLIENT_NAMES ? CLIENT_CASES.map((c) => c.name) : CLIENT_BRANCHES).map((t) => (
            <span key={t} className="text-[16px] font-semibold text-[var(--pm-mut)]">
              {t}
            </span>
          ))}
          <a
            href="#klienti"
            className="inline-flex min-h-[44px] items-center text-[16px] font-semibold text-[var(--pm-g)] underline decoration-[var(--pm-line)] decoration-2 underline-offset-4"
          >
            виж какво е направено →
          </a>
        </div>
      </div>
    </section>
  );
}
