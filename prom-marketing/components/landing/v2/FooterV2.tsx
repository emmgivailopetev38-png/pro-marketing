import Link from "next/link";
import { Logo } from "@/components/landing/Logo";
import { NeuralCoreLazy } from "@/components/landing/v2/NeuralCoreLazy";
import { SocialLinks } from "@/components/landing/SocialLinks";
import { CookieSettingsItem } from "@/components/effects/CookieSettingsItem";
import { FooterGrupa } from "@/components/landing/v2/FooterGrupa";
import { PrizivVrazka } from "@/components/landing/v2/PrizivRed";
import { SAIT_KONTAKT, type TelKontakt } from "@/lib/site/kontakt";
import { FUTAR } from "./futar-nadpisi";

/* =====================================================================
   FooterV2 — the original Footer, redrawn in the "2050" "Luminescent
   Depth" language. ALL content is preserved 1:1: brand line, both
   status pills, the booking CTA, the four columns (Контакт / Сайт /
   Услуги / Правни) with every link, the phone/email/address, working
   hours, copyright, and the EOOD · ЕИК · ДДС line. Only the skin
   changes — depth-glass shell, neon conic edges, holographic accents,
   Sora/JetBrains type via the v2 tokens — plus a faint NeuralCore
   breathing behind the brand + CTA block. No "лв/лева" present to
   convert. Stays a server component (only new Date(), no hooks/state).

   24.12.2026: на телефон футърът беше 1 649 px (почти два екрана). Сега
   групите с връзки се сгъват (FooterGrupa), а въздухът е по-малко. От
   768 px нагоре видът е същият. Надписите и връзките са в futar-nadpisi.ts.
   ===================================================================== */

const VRAZKA = "text-[var(--v2-muted)] transition-colors hover:text-[var(--v2-ink)]";

/** `light` — началната страница в зелената гама (app/v2/zeleno.css, 20.12.2026):
 *  без неоновото ядро и без емоджитата. Другите страници са без промяна.
 *  `tel` — телефонът в колоната „Контакт“ (SAIT_KONTAKT по подразбиране).
 *  `lang="en"` — надписите на английската страница. */
export function FooterV2({ tel = SAIT_KONTAKT, light = false, lang = "bg" }: { tel?: TelKontakt; light?: boolean; lang?: "bg" | "en" } = {}) {
  const t = FUTAR[lang];
  const year = new Date().getFullYear();
  return (
    <footer lang={lang === "en" ? "en" : undefined} className="v2-scope relative overflow-hidden border-t border-[var(--v2-line)] bg-[var(--v2-void)]/60 pb-5 pt-6 md:pb-12 md:pt-24">
      {/* Engineered grid + signature aurora-style top glow */}
      <div aria-hidden className="v2-grid pointer-events-none absolute inset-0 -z-[1]" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-[1] h-72"
        style={{
          background:
            "radial-gradient(ellipse at 50% 0%, var(--v2-glow-cyan) 0%, transparent 60%)",
          opacity: 0.16,
        }}
      />

      <div className="v2-wrap">
        {/* Top row — brand + CTA, on a depth-glass panel with a living core */}
        <div
          className="v2-glass v2-glow is-always relative mb-5 grid gap-4 overflow-hidden px-4 py-5 md:mb-12 md:gap-10 md:p-9 lg:grid-cols-[1fr_auto] lg:items-center"
          style={{ ["--v2-c" as string]: "var(--v2-cyan)" }}
        >
          {/* Living neural core breathing behind the brand block */}
          {!light && (
            <div
              aria-hidden
              className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 opacity-30"
            >
              <NeuralCoreLazy radius={1.2} nodeCount={160} spin={0.6} />
            </div>
          )}
          {/* 20.12.2026 — зелената начална: ядрото се връща и тук, само като лека
              SVG решетка (без втори WebGL). */}
          {light && (
            <div
              aria-hidden
              className="pm-zh-futar-yadro pointer-events-none absolute -right-16 -top-20 h-72 w-72"
            >
              <NeuralCoreLazy samoLeko radius={1.2} nodeCount={160} colorA="#cdeccf" colorB="#2e9e5b" lineColor="#cdeccf" pulseColor="#cdeccf" />
            </div>
          )}

          <div className="relative z-[1]">
            <Logo markId="pm-footer" />
            <p className="v2-sub mt-3 max-w-md md:mt-5">
              {t.opisanie}
            </p>
            <div className="mt-6 hidden flex-wrap gap-2 md:flex">
              {/* Беше „12-15ч/седмица спестено" — число без източник, свалено 04.10.2026. */}
              <span className="v2-mono rounded-full border border-[rgba(52,211,153,0.3)] bg-[rgba(52,211,153,0.1)] px-3 py-1 text-[11px] text-[var(--v2-mint)]">
                {light ? t.znachki[0] : `🇧🇬 ${t.znachki[0]}`}
              </span>
              <span className="v2-mono rounded-full border border-[var(--v2-line-bright)] bg-[color-mix(in_srgb,var(--v2-cyan)_10%,transparent)] px-3 py-1 text-[11px] text-[var(--v2-cyan)]">
                {light ? t.znachki[1] : `🤖 ${t.znachki[1]}`}
              </span>
            </div>
          </div>

          <div className="relative z-[1] flex flex-col items-start gap-3 md:gap-4 lg:items-end lg:justify-center">
            <p className="v2-mono hidden text-[13px] uppercase tracking-[0.16em] text-[var(--v2-ink)] md:block">
              {t.pokana}
            </p>
            <PrizivVrazka location="footer" className="v2-btn v2-btn-primary is-lg pm-futar-buton">
              {t.buton}
              <span className="v2-arrow" aria-hidden>→</span>
            </PrizivVrazka>
          </div>
        </div>

        {/* Middle row — 4 columns. Втората колона „Услуги" (текст без връзки,
            повтаряше първата) е свалена на 04.10.2026. */}
        <div className="mb-5 grid grid-cols-1 border-y border-[var(--v2-line)] pt-5 md:mb-12 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:gap-10 md:py-12">
          <div className="pb-4 md:pb-0">
            <h3 className="v2-mono mb-3 text-xs uppercase tracking-[0.2em] text-[var(--v2-faint)]">
              {t.kontakt}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  className="v2-mono text-[var(--v2-cyan)] transition-colors hover:text-[var(--v2-ink)]"
                  href={tel.href}
                >
                  {tel.intl}
                </a>
              </li>
              <li>
                <a
                  className="text-[var(--v2-muted)] transition-colors hover:text-[var(--v2-ink)]"
                  href="mailto:emmgivailopetev38@gmail.com"
                >
                  emmgivailopetev38@gmail.com
                </a>
              </li>
              <li className="text-[var(--v2-muted)]">{t.adres}</li>
              <li className="text-xs text-[var(--v2-faint)] md:pt-2">
                {t.vreme}
              </li>
            </ul>
          </div>

          {/* Услугите в долния колонтитул стоят на всяка страница от сайта.
              Това е най-евтиният начин авторитетът от началната да стигне
              до страниците, които трябва да се класират — и единственият,
              който не зависи от това дали някой ще отвори менюто. */}
          <FooterGrupa ime={t.uslugi.ime}>
            <ul className="columns-2 gap-x-6 text-sm md:columns-1 md:space-y-2">
              {t.uslugi.vrazki.map(([href, label]) => (
                <li key={href} className="break-inside-avoid py-1.5 md:py-0">
                  <Link className={VRAZKA} href={href}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </FooterGrupa>

          <FooterGrupa ime={t.sait.ime}>
            <ul className="columns-2 gap-x-6 text-sm md:columns-1 md:space-y-2">
              {t.sait.vrazki.map(([href, label]) => (
                <li key={href} className="break-inside-avoid py-1.5 md:py-0">
                  <a className={VRAZKA} href={href}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </FooterGrupa>

          <FooterGrupa ime={t.pravni.ime}>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm md:block md:space-y-2">
              {t.pravni.vrazki.map(([href, label]) => (
                <li key={href}>
                  <a className={VRAZKA} href={href}>
                    {label}
                  </a>
                </li>
              ))}
              <CookieSettingsItem etiket={t.biskvitki} className={`cursor-pointer text-left ${VRAZKA}`} />
            </ul>
          </FooterGrupa>
        </div>

        {/* Социалните мрежи — профилите живеят в lib/seo/site.ts (SOCIAL_PROFILES). */}
        <div className="mb-5 md:mb-10">
          <SocialLinks skin="v2" etiket={t.mrezhi} />
        </div>

        {/* Bottom row */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--v2-faint)]">
          <p>© {year} ProMarketing LTD. {t.prava}</p>
          <p className="v2-mono">EOOD · ЕИК 207223552 · ДДС BG207223552</p>
        </div>
        {/* Тихият подпис на нашето съдържание (правило: в текст винаги „petevai.com“). */}
        <p className="mt-2 text-xs text-[var(--v2-faint)] md:mt-4">
          <a href="https://petevai.com" className="transition-colors hover:text-[var(--v2-ink)]">petevai.com</a>
          {" · "}
          <a href="https://promarketing.pw" className="transition-colors hover:text-[var(--v2-ink)]">promarketing.pw</a>
        </p>
      </div>
    </footer>
  );
}
