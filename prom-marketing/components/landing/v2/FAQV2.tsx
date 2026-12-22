"use client";
/* =====================================================================
   FAQV2 — "2050" redesign of components/landing/FAQ.tsx.
   Same seven Q&A pairs (texts preserved 1:1), the same Radix accordion
   interactivity (type="single" collapsible) — only reskinned to the
   "Luminescent Depth" language via v2-* classes.

   "use client" because the Radix Accordion is interactive (open/close
   state). Each item is a depth-glass card with a rotating conic neon
   edge (alternating cyan / violet); the header carries a holographic
   title and a NeuralCore as the signature centerpiece. A lightweight
   IntersectionObserver toggles `.is-in` on the .v2-reveal nodes
   (matches the PainPointsV2 pattern).

   No currency strings present → nothing to convert.
   ===================================================================== */
import { useEffect } from "react";
import { Scena3D } from "@/components/scena3d/Scena3D";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { HOME_FAQ } from "@/lib/seo/home-content";
import { nb } from "@/lib/site/tipografia";

/* Въпросите живеят в lib/seo/home-content.ts, защото същият текст се
   подава и като FAQPage структурирани данни на началната страница.
   Две копия биха се разминали при първата редакция, а разминаване
   между маркиране и видим текст е нарушение, не дребна грешка. */
const QA = HOME_FAQ;

export function FAQV2() {
  // Lightweight reveal: toggle .is-in on .v2-reveal nodes as they enter.
  useEffect(() => {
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
              <Scena3D vid="vapros" razmer="malka" />
              <div aria-hidden className="pm-zh-pishe">
                <span className="pm-zh-pishe-balon pm-zh-pishe-1"><i /><i /><i /></span>
                <span className="pm-zh-pishe-balon pm-zh-pishe-2"><b /></span>
              </div>
            </div>
          </div>

          <Accordion type="single" collapsible className="mt-10 space-y-3">
            {QA.map((item, i) => {
              // alternate the conic-edge hue: cyan / violet
              const hue = i % 2 === 0 ? "var(--v2-cyan)" : "var(--v2-violet)";
              return (
                <div
                  key={i}
                  className="v2-reveal"
                  style={{ ["--d" as string]: `${i * 0.05}s` }}
                >
                  <AccordionItem
                    value={`item-${i}`}
                    className="v2-card v2-glow border-0 px-5 py-0"
                    style={{ ["--v2-c" as string]: hue }}
                  >
                    <AccordionTrigger
                      className="py-5 text-left text-lg font-semibold hover:no-underline"
                      style={{ fontFamily: "var(--v2-font-display)", color: "var(--v2-ink)" }}
                    >
                      {nb(item.q)}
                    </AccordionTrigger>
                    <AccordionContent
                      className="pb-5 text-[0.95rem] leading-relaxed"
                      style={{ color: "var(--v2-muted)" }}
                    >
                      {nb(item.a)}
                    </AccordionContent>
                  </AccordionItem>
                </div>
              );
            })}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
