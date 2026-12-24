"use client";
/* =====================================================================
   FAQV2 — "2050" redesign of components/landing/FAQ.tsx.
   Въпросите са native <details>/<summary>, а не Radix акордеон: той не
   слагаше затворените отговори в HTML-а и ботовете без JavaScript (AI
   търсачките) не ги виждаха, макар че са в FAQPage схемата (24.12.2026).
   Поведението е същото: един клик отваря, втори затваря, отворен е най-много
   един (общото `name` на <details>).

   "use client" заради IntersectionObserver-а за `.is-in` на .v2-reveal
   възлите (като в PainPointsV2) и `data-state`, по който zhivo.css
   оцветява отворената карта.

   No currency strings present → nothing to convert.
   ===================================================================== */
import { type ReactNode, type SyntheticEvent, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { HOME_FAQ } from "@/lib/seo/home-content";
import { nb } from "@/lib/site/tipografia";

/* Въпросите живеят в lib/seo/home-content.ts, защото същият текст се
   подава и като FAQPage структурирани данни на началната страница.
   Две копия биха се разминали при първата редакция, а разминаване
   между маркиране и видим текст е нарушение, не дребна грешка. */
const QA = HOME_FAQ;

/* Картата чете състоянието си от data-state (zhivo.css), както при акордеона. */
const sverSastoyanieto = (d: HTMLDetailsElement) => {
  d.dataset.state = d.open ? "open" : "closed";
};
const priPrevklyuchvane = (e: SyntheticEvent<HTMLDetailsElement>) => sverSastoyanieto(e.currentTarget);

export function FAQV2({ scena }: { scena?: ReactNode }) {
  // Lightweight reveal: toggle .is-in on .v2-reveal nodes as they enter.
  useEffect(() => {
    // Отворено преди да се зареди JavaScript-ът: догонваме.
    document.querySelectorAll<HTMLDetailsElement>(".v2-faq details").forEach(sverSastoyanieto);
    if (typeof IntersectionObserver === "undefined") return;
    const nodes = document.querySelectorAll<HTMLElement>(".v2-faq .v2-reveal");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.12 },
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  return (
    <section id="faq" className="v2-faq v2-section relative overflow-hidden">
      <div className="v2-grid pointer-events-none absolute inset-0" aria-hidden />

      <div className="v2-wrap">
        <div className="mx-auto max-w-4xl">
          {/* Header + signature neural core */}
          <div className="pm-faq-glava relative grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
            <div className="v2-head v2-reveal mb-0 max-w-2xl">
              <span className="v2-eyebrow">Въпроси</span>
              <h2
                className="v2-title"
                style={{ overflowWrap: "break-word", hyphens: "auto", wordBreak: "break-word" }}
                lang="bg"
              >
                {nb("Често задавани въпроси")}
              </h2>
            </div>

            {/* 20.12.2026 — „агентът пише": три точки в балонче, после отметка.
                Въпросите тук са същите, на които AI агентът отговаря денонощно. */}
            <div className="pm-faq-3d">
              {/* 20.12.2026 — 3D: картата с въпроса се вдига и отдолу излиза отговорът */}
              {scena}
              <div aria-hidden className="pm-zh-pishe">
                <span className="pm-zh-pishe-balon pm-zh-pishe-1"><i /><i /><i /></span>
                <span className="pm-zh-pishe-balon pm-zh-pishe-2"><b /></span>
              </div>
            </div>
          </div>

          <div className="mt-10 space-y-3">
            {QA.map((item, i) => {
              // alternate the conic-edge hue: cyan / violet
              const hue = i % 2 === 0 ? "var(--v2-cyan)" : "var(--v2-violet)";
              return (
                <div
                  key={i}
                  className="v2-reveal"
                  style={{ ["--d" as string]: `${i * 0.05}s` }}
                >
                  {/* Плавното отваряне е само където браузърът го може
                      (::details-content); другаде се отваря веднага. */}
                  <details
                    name="vaprosi-nachalo"
                    data-state="closed"
                    onToggle={priPrevklyuchvane}
                    className="group v2-card v2-glow border-0 px-5 py-0 [interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:overflow-hidden [&::details-content]:[transition:height_0.2s_ease-out,content-visibility_0.2s_allow-discrete] [&[open]::details-content]:h-auto motion-reduce:[&::details-content]:[transition:none]"
                    style={{ ["--v2-c" as string]: hue }}
                  >
                    <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 rounded-md py-5 text-left outline-none [&::-webkit-details-marker]:hidden">
                      <h3 className="m-0 flex-1">
                        <span
                          className="block text-lg font-semibold"
                          style={{ fontFamily: "var(--v2-font-display)", color: "var(--v2-ink)" }}
                        >
                          {nb(item.q)}
                        </span>
                      </h3>
                      <ChevronDown
                        aria-hidden
                        className="pointer-events-none size-5 shrink-0 translate-y-0.5 text-[var(--pm-g)] transition-transform duration-200 group-open:rotate-180"
                      />
                    </summary>
                    <div className="pb-5 text-[0.95rem] leading-relaxed" style={{ color: "var(--v2-muted)" }}>
                      {nb(item.a)}
                    </div>
                  </details>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
