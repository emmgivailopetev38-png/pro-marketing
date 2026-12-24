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
   24.12.2026 — бутонът и редът под него идват от lib/site/priziv.ts (същото
   предложение като във видеата), връзка към демото с името на фирмата, а
   пътят на едно обаждане светва стъпка по стъпка: чипове около ядрото на
   десктоп, един тесен ред на телефон. Спира, когато героят е извън екрана.
   (20.12.2026 — свалена „30 дни гаранция или не плащаш“: нямаме такова условие.)
--------------------------------------------------------------------------- */

import { useEffect, useRef } from "react";
import { Check, Phone } from "lucide-react";
import { openBookingPopup } from "@/lib/cal/embed";
import { track } from "@/lib/analytics/track";
import { CLIENT_BRANCHES, CLIENT_CASES, SHOW_CLIENT_NAMES } from "@/lib/site/clients";
import { IVO, KATI, NELI_FIRMI, STROITEL, type Karta } from "@/lib/site/otzivi-videa";
import { VideoOtziv } from "./VideoOtziv";
import { VoiceReceptionButton } from "./VoiceReceptionButton";
import { HeroLenta, HeroYadro } from "./zhivo/HeroYadro";
import { CRM } from "@/lib/site/rezultati";
import { SAIT_KONTAKT } from "@/lib/site/kontakt";
import { PRIZIV } from "@/lib/site/priziv";
import { nb } from "@/lib/site/tipografia";

const PROOF = [
  `${CRM.klienti} клиента досега`,
  `${CRM.sreshti} проведени срещи`,
];

/* Редът: двама собственици с открито лице, строителят, после Кати. */
const OTZIVI_VIDEO: Karta[] = [IVO, NELI_FIRMI, STROITEL, KATI];

export function HeroV3() {
  const sekciya = useRef<HTMLElement>(null);

  // Извън екрана анимациите на героя спират (app/v2/zhivo.css, data-izvan).
  useEffect(() => {
    const el = sekciya.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([z]) => {
      if (z.isIntersecting) delete el.dataset.izvan;
      else el.dataset.izvan = "1";
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section id="top" ref={sekciya} className="relative overflow-hidden">
      {/* На телефон редът е: обещание и бутон → видео отзивите → гласовият агент и
          верните редове. Така отзивите излизат още при първото плъзгане. */}
      <div className="v2-wrap pm-hero-wrap flex flex-col pb-12 pt-28 sm:pt-32 lg:pb-16">
        {/* 20.12.2026 — ядрото се върна: вдясно от заглавието на десктоп, бледо зад
            него на телефон (components/landing/v2/zhivo/HeroYadro.tsx). */}
        <div className="pm-hero-grid order-1">
        <HeroYadro />
        <div className="pm-hero-tekst max-w-[1100px]">
          <h1 className="pm-hero-h1 mt-5" lang="bg">
            {/* Надредът с търсените думи е част от h1; изглежда като отделен ред над слогана.
                Отстъпите и дребният размер на телефон повтарят тези, които zhivo.css даваше,
                докато пилюлата стоеше преди заглавието. */}
            <span className="mb-[18px] block text-base leading-[1.65] tracking-normal max-[479px]:mb-3">
              <span className="pm-pill max-[479px]:text-[11px]! max-[479px]:tracking-[0.045em]!">
                AI автоматизация за бизнеса · Пловдив<span className="max-[479px]:hidden"> · цяла България</span>
              </span>
            </span>{" "}
            {/* Двете изречения на отделни редове от таблет нагоре. */}
            <span className="sm:block">{nb("Телефонът ти вдига сам.")} </span>
            {nb("Клиентите ")}
            <mark>{nb("се записват сами.")}</mark>
          </h1>

          <p className="pm-hero-sub max-w-[680px]">
            {nb("Гласов и чат агент на български поема обажданията, записва часове и праща оферти. Денонощно.")}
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
              {PRIZIV.buton}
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

          {/* Какво получаваш, връзката към демото и (под 1024 px) пътят на обаждането. */}
          <p className="pm-ger-ob">
            <Check aria-hidden strokeWidth={3} />
            {nb(PRIZIV.obeshtanie)}
          </p>
          <a
            href="#demo-firma"
            onClick={() => track("cta_clicked", { location: "hero_v3", target: "demo_firma" })}
            className="pm-ger-demo"
          >
            <span>Виж го с името на твоята фирма</span>
            <span aria-hidden className="pm-ger-dolu">↓</span>
          </a>
          <HeroLenta />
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
