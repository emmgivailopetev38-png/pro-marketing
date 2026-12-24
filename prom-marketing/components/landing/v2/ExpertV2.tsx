/* =====================================================================
   ExpertV2 — "2050" redesign of components/landing/Expert.tsx.
   ALL content preserved 1:1: the four CREDENTIALS stats, the five
   EXPERTISE bullets, the three bio paragraphs, the founder photo +
   name tag, and every contact link (booking, mailto, tel, location)
   with its lucide icon. Only the skin changes — "Luminescent Depth":
   depth-glass surfaces, a holographic section title, a rotating neon
   conic edge on the photo frame, Sora/JetBrains type via v2 tokens, and
   a NeuralCore breathing behind the founder portrait as the signature
   centerpiece.
   No "лв/лева" in the source → no currency conversion needed.
   The original is a pure server component (no hooks/state) → this stays
   a server component too; entrance handled by SectionReveal, exactly
   like WhyUsV2 / IndustriesV2.
   ===================================================================== */
import Image from "next/image";
import { PrizivVrazka } from "./PrizivRed";
import { PRIZIV } from "@/lib/site/priziv";
import { SectionReveal } from "@/components/effects/SectionReveal";
import { Scena3D } from "@/components/scena3d/Scena3D";
import { ZhivoChislo } from "@/components/landing/v2/zhivo/ZhivoChislo";
import { Calendar, Mail, Phone, MapPin } from "lucide-react";
import { SAIT_TEL_HREF, SAIT_TEL_INTL } from "@/lib/site/kontakt";
import { AVTO_OBSHTO, CRM, REKLAMI, REZ_KAM, mln } from "@/lib/site/rezultati";

/* 20.12.2026: числата идват от lib/site/rezultati.ts (проверени, с източник на
   /portfolio). Старите „7+ / 30+ / 20+ / 5 държави“ нямаха източник и са махнати. */
const CREDENTIALS = [
  { label: "Клиенти досега", value: String(CRM.klienti) },
  { label: "Проведени срещи", value: String(CRM.sreshti) },
  { label: "Работещи автоматизации", value: String(AVTO_OBSHTO) },
  { label: "Гледания на рекламите", value: mln(REKLAMI.gledania3s) },
];

const EXPERTISE = [
  "AI агенти и автоматизация (n8n, Make, OpenAI, Claude)",
  "CRM системи и проектиране на лидов процес",
  "Реклами в Meta и Google · маркетинг с измерими резултати",
  "Изграждане на табла по поръчка и операционни системи",
  "Менторство · учиш се сам да правиш AI системи",
];

export function ExpertV2() {
  return (
    <section id="ekspert" className="v2-section overflow-hidden">
      {/* Signature depth glow backdrop (mirrors the original violet wash) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-[1]"
        style={{
          background:
            "radial-gradient(ellipse at 20% 50%, var(--v2-glow-violet) 0%, transparent 55%)",
          opacity: 0.16,
        }}
      />

      <div className="v2-wrap">
        <SectionReveal>
          <div className="v2-head">
            <span className="v2-eyebrow">Зад фирмата</span>
            <h2
              className="v2-title"
              style={{ overflowWrap: "break-word", hyphens: "auto", wordBreak: "break-word" }}
              lang="bg"
            >
              Запознай се с експерта.
            </h2>
          </div>
        </SectionReveal>

        <div className="grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-16">
          {/* PHOTO */}
          <SectionReveal className="md:col-span-5">
            <div className="relative">

              {/* Photo container — depth glass + rotating neon conic edge (violet) */}
              <div
                className="v2-glass v2-glow is-always pm-zh-foto relative overflow-hidden"
                data-zh-tilt="5"
                style={{ ["--v2-c" as never]: "var(--v2-violet)" }}
              >
                <Image
                  src="/images/ivailo/IMG_7318.jpeg"
                  alt="Ивайло Петев · основател и AI експерт на ProMarketing"
                  width={960}
                  height={1200}
                  sizes="(min-width: 768px) 40vw, 100vw"
                  className="block h-full w-full object-cover"
                  style={{ aspectRatio: "4/5" }}
                />
                {/* Subtle overlay for tone */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, transparent 60%, rgba(4, 6, 13, 0.7) 100%)",
                  }}
                />
                {/* Name tag */}
                <span aria-hidden className="pm-zh-blyasak" />
                <div className="pm-zh-paralaks absolute bottom-5 left-5 right-5 z-[1]">
                  <p className="pm-expert-rolya v2-mono text-[11px] uppercase tracking-[0.2em] text-[var(--v2-cyan)]">
                    Основател · AI Експерт
                  </p>
                  <p
                    className="mt-1 text-2xl font-bold text-white"
                    style={{ fontFamily: "var(--v2-font-display)" }}
                  >
                    Ивайло Петев
                  </p>
                </div>
              </div>
            </div>
          </SectionReveal>

          {/* CONTENT */}
          <div className="md:col-span-7">
            <SectionReveal delay={150}>
              <p className="text-lg leading-relaxed text-[var(--v2-muted)]">
                Аз съм{" "}
                <span
                  className="font-bold text-[var(--v2-ink)]"
                  style={{ fontFamily: "var(--v2-font-display)" }}
                >
                  Ивайло Петев
                </span>
                , основател на ProMarketing ЕООД. Изграждам AI системи и автоматизации за български бизнеси, които искат да правят повече с по-малко хора.
              </p>
              {/* 20.12.2026 — пътят (маркетинг → реклами → имейли → CRM → AI агенти) е 3D кула
                  слой по слой; на екрана остава същината, целият абзац е за екранните четци. */}
              <Scena3D vid="ekspert" razmer="karta" className="pm-ekspert-scena" />
              <p aria-hidden className="mt-5 text-base leading-relaxed text-[var(--v2-muted)]">
                Започнах в маркетинга. Днес правя AI агенти, които поемат цели процеси.
              </p>
              <p className="sr-only">
                Започнах в маркетинга и минах през платените реклами, имейл кампаниите и CRM системите. Оттогава правя AI агенти за бизнеси: системи, които поемат цели процеси и рутината.
              </p>
              <p className="mt-5 text-base leading-relaxed text-[var(--v2-muted)]">
                На безплатната консултация говориш с консултант от екипа ми. Системата после я строим аз и екипът.
              </p>
            </SectionReveal>
          </div>
        </div>

        {/* 22.12.2026 — числата и експертизата са на цяла ширина под снимката: думите не се
            режат („автоматизации“), а под портрета не остава празна колона. */}
        <SectionReveal delay={250}>
          <div className="pm-ekspert-chisla grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {CREDENTIALS.map((c) => (
              <div key={c.label} className="v2-card pm-zh-chislo-karta !p-4">
                <p
                  className="text-3xl font-bold text-[var(--v2-cyan)]"
                  style={{ fontFamily: "var(--v2-font-display)" }}
                >
                  <ZhivoChislo v={c.value} />
                </p>
                <p className="mt-1 text-[15px] leading-snug text-[var(--v2-muted)]" lang="bg">
                  {c.label}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-[var(--v2-faint)]">
            Проверено на {REZ_KAM}.{" "}
            <a href="/portfolio" className="underline underline-offset-2">
              Виж откъде са числата
            </a>
          </p>
        </SectionReveal>

        <div className="pm-ekspert-dolu">
          {/* Expertise list */}
          <SectionReveal delay={350}>
            <div>
              <p className="v2-eyebrow mb-4">Експертиза</p>
              <ul className="space-y-2.5">
                {EXPERTISE.map((e) => (
                  <li
                    key={e}
                    className="flex items-start gap-3 text-[16px] leading-relaxed text-[var(--v2-muted)]"
                  >
                    <span
                      aria-hidden
                      className="mt-2 inline-block h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[var(--v2-cyan)]"
                    />
                    <span>{e}</span>
                  </li>
                ))}
              </ul>
            </div>
          </SectionReveal>

          {/* Contact + CTA */}
          <SectionReveal delay={450}>
            <div className="pm-ekspert-kontakt">
              <PrizivVrazka
                location="expert"
                className="v2-btn v2-btn-primary justify-center text-center min-[360px]:whitespace-nowrap max-sm:!px-2 max-sm:!text-[15px]"
              >
                <Calendar className="h-4 w-4 max-sm:hidden" aria-hidden />
                {PRIZIV.buton}
              </PrizivVrazka>
              <a
                href="mailto:emmgivailopetev38@gmail.com"
                className="inline-flex min-h-[44px] items-center gap-2 text-[var(--v2-muted)] transition-colors hover:text-[var(--v2-cyan)]"
              >
                <Mail className="h-4 w-4" />
                emmgivailopetev38@gmail.com
              </a>
              <a
                href={SAIT_TEL_HREF}
                className="inline-flex min-h-[44px] items-center gap-2 text-[var(--v2-muted)] transition-colors hover:text-[var(--v2-cyan)]"
              >
                <Phone className="h-4 w-4" />
                {SAIT_TEL_INTL}
              </a>
              <span className="inline-flex items-center gap-2 text-[var(--v2-faint)]">
                <MapPin className="h-4 w-4" />
                Пловдив, България
              </span>
            </div>
          </SectionReveal>
        </div>
      </div>
    </section>
  );
}
