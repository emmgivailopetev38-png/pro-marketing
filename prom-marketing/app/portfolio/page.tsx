/* /portfolio — „Резултатите ни“ (v2, 18.12.2026, Ивайло: „направи портфолиото още
   по-яко с резултати на гледания на видеоклипове, автоматизации, системи, отзиви…
   на най-високо ниво, без да пропускаш нито един наш резултат и отзив“).

   Редът (световната практика за страница с доказателства): числата горе с източник
   и дата → клиентите на видео → гледанията → казусите „проблем → какво построихме →
   резултат“ (думите на клиента и нашите измервания отделно) → денонощието на
   автоматизациите → системите → стената с думите на хората → цялата работа
   (филтър) → как броим → призив + залепен бутон на телефона.

   Данните: lib/site/rezultati.ts (числата, казусите, задачите), lib/site/portfolio.ts
   (видеата и екраните), lib/site/otzivi-videa.ts (видео отзивите), lib/site/otzivi.ts
   (скрийншотите), lib/site/otzivi-sreshti.json (клиповете от срещите).
   ⛔ Без имена, телефони и лица на клиенти. Всяко число с източник и дата. */

import "../v2/v2-design.css";
import type { Metadata } from "next";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";

import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { Broyach } from "@/components/portfolio/Broyach";
import { LepkavButon } from "@/components/portfolio/LepkavButon";
import { PortfolioGrid } from "@/components/portfolio/PortfolioGrid";
import { VideoKarta } from "@/components/uspehi/VideoKarta";
import { OTZIVI } from "@/lib/site/otzivi";
import { patKlip, patKorica, SRESHTI_KLIPOVE, type SreshtiKlip } from "@/lib/site/otzivi-sreshti";
import { IVO, KATI, NELI_FIRMI, STROITEL, type Karta } from "@/lib/site/otzivi-videa";
import { DEMOTA_3D } from "@/lib/site/demota3d";
import { SISTEMI, VIDEA } from "@/lib/site/portfolio";
import {
  AVTO_OBSHTO,
  AVTOMATIZACII,
  bgChislo,
  CRM,
  DENONOSHTIE,
  glavniChisla,
  type Iztochnik,
  KAZUSI,
  mln,
  ORGANICHNI,
  REKLAMI,
  REZ_KAM,
  SISTEMI_RABOTQT,
} from "@/lib/site/rezultati";
import { VIDEA as SISTEMA_V_DEISTVIE } from "@/lib/site/uspehi";

const FooterV2 = dynamic(() => import("@/components/landing/v2/FooterV2").then((m) => ({ default: m.FooterV2 })));

const BOOKING = "/booking?utm_source=site&utm_medium=portfolio";

const OPISANIE = `${mln(REKLAMI.gledania3s)} гледания на рекламните ни видеа, ${bgChislo(REKLAMI.zapitvania)} запитвания, ${CRM.klienti} клиента и ${AVTO_OBSHTO} автоматизации, които работят всеки ден. Видео отзиви, казуси с числа и ${VIDEA.length} видеа от работата ни.`;

export const metadata: Metadata = {
  title: "Портфолио и резултати · гледания, запитвания, автоматизации, отзиви",
  description: OPISANIE,
  alternates: { canonical: "/portfolio" },
  openGraph: {
    title: "Резултатите ни · ProMarketing",
    description: OPISANIE,
    url: "/portfolio",
    images: [{ url: "/portfolio/og.jpg", width: 1200, height: 630 }],
  },
};

/* Сферите на клиентите (само дейността, без имена). */
const SFERI = [
  "Строителство на къщи",
  "Туристическа агенция",
  "Кредитни консултанти",
  "Земеделска техника",
  "Онлайн магазини",
  "Парфюми",
  "Хранителни добавки",
  "Супермаркети",
  "Натурална козметика",
  "Сладкарски подаръци",
  "B2B платформа",
  "Терапевти",
  "Производство и отпадъци",
  "Фотография",
  "Недвижими имоти",
  "Детска книга",
];

const VIDEO_OTZIVI: { k: Karta; chislo: string; pod: string }[] = [
  { k: STROITEL, chislo: "3–4 → 50–60", pod: "запитвания на месец" },
  { k: IVO, chislo: "< 2 мин", pod: "договор с клиент" },
  { k: KATI, chislo: "278 000", pod: "гледания на един клип" },
  { k: NELI_FIRMI, chislo: "3–4 дни", pod: "до работещ AI асистент" },
];

const NAVIGACIA = [
  ["#klientite", "Клиентите"],
  ["#gledania", "Гледания"],
  ["#kazusi", "Казуси"],
  ["#avtomatizacii", "Автоматизации"],
  ["#sistemi", "Системи"],
  ["#3d", "3D демота"],
  ["#dumi", "Отзиви"],
  ["#rabota", "Видеата"],
] as const;

/** Цитатът на клип от срещите: първото изречение, а ако е недовършено, и второто. */
function citat(k: SreshtiKlip): string {
  const [a = "", b = ""] = k.citati;
  const t = /[,…]$/.test(a.trim()) || a.length < 45 ? `${a} ${b}`.trim() : a;
  return t.length > 190 ? `${t.slice(0, 187).trimEnd()}…` : t;
}

const CSS = `
.pf-marquee{overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent);mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)}
.pf-marquee-track{display:flex;width:max-content;gap:12px;animation:pf-skrol 48s linear infinite}
.pf-marquee:hover .pf-marquee-track{animation-play-state:paused}
@keyframes pf-skrol{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media (prefers-reduced-motion: reduce){.pf-marquee-track{animation:none;flex-wrap:wrap;width:auto}}
.pf-big{font-family:var(--v2-font-title);font-weight:800;letter-spacing:-0.03em;line-height:0.95}
.pf-snap{scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch}
.pf-snap>*{scroll-snap-align:start}
.pf-bar{height:10px;border-radius:999px;background:var(--v2-grad-accent)}
.pf-line{position:relative}
.pf-line::before{content:"";position:absolute;left:83px;top:6px;bottom:6px;width:1px;background:linear-gradient(180deg,var(--v2-cyan),var(--v2-violet) 70%,transparent)}
@media (max-width:520px){.pf-line::before{left:71px}}
.pf-dot{position:absolute;left:79px;top:9px;width:9px;height:9px;border-radius:999px;background:var(--v2-cyan);box-shadow:0 0 12px var(--v2-glow-cyan)}
@media (max-width:520px){.pf-dot{left:67px}}
.pf-dot.crm{background:var(--v2-violet-2);box-shadow:0 0 12px var(--v2-glow-violet)}
.pf-dot.agent{background:var(--v2-mint);box-shadow:0 0 12px rgba(52,211,153,.55)}
.pf-masonry{columns:1;column-gap:16px}
@media (min-width:640px){.pf-masonry{columns:2}}
@media (min-width:1024px){.pf-masonry{columns:3}}
.pf-masonry>*{break-inside:avoid;margin-bottom:16px}
`;

const Glava = ({ eyebrow, title, sub }: { eyebrow: string; title: React.ReactNode; sub?: React.ReactNode }) => (
  <div className="v2-head" style={{ marginBottom: "clamp(22px, 3.5vw, 36px)" }}>
    <p className="v2-eyebrow">{eyebrow}</p>
    <h2 className="v2-title-plain" style={{ fontSize: "clamp(1.65rem, 4.2vw, 2.7rem)", lineHeight: 1.08 }}>{title}</h2>
    {sub && <p className="max-w-[64ch] text-[15.5px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>{sub}</p>}
  </div>
);

const ZNACHKI: Record<Iztochnik, { t: string; c: string; b: string }> = {
  nashi: { t: "📊 измерено от нас", c: "var(--v2-mint)", b: "rgba(52,211,153,.45)" },
  klient: { t: "💬 по думите на клиента", c: "var(--v2-violet-2)", b: "rgba(167,139,250,.45)" },
  skriinshot: { t: "📸 скрийншот на клиента", c: "var(--v2-cyan-2)", b: "rgba(103,232,249,.45)" },
};

const Znachka = ({ ot }: { ot: Iztochnik }) => (
  <span
    className="v2-mono inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] uppercase tracking-[0.12em]"
    style={{ border: `1px solid ${ZNACHKI[ot].b}`, color: ZNACHKI[ot].c }}
  >
    {ZNACHKI[ot].t}
  </span>
);

export default function PortfolioPage() {
  const chisla = glavniChisla();
  const vDeistvie = SISTEMA_V_DEISTVIE.filter((v) => ["eli-zvani", "komanden-centar", "palen-otchet"].includes(v.slug));
  const dumi = SRESHTI_KLIPOVE.filter((k) => k.vid === "otziv" || k.vid === "reakcia");
  const maxMreja = Math.max(1, ...ORGANICHNI.po.map((p) => p.gledania));

  return (
    <div data-v2 className="v2-scope" style={{ background: "var(--v2-void)", minHeight: "100vh" }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <NavbarV2 />
      <main data-v2 style={{ paddingTop: 90 }}>
        {/* ── 1. Числата ─────────────────────────────────────────────────── */}
        <section className="v2-section" style={{ paddingBlock: "clamp(36px, 5.5vw, 72px) clamp(20px, 3vw, 36px)" }}>
          <div className="v2-wrap">
            <p className="v2-eyebrow">Портфолио · резултати · към {REZ_KAM}</p>
            <h1 className="v2-title mt-4" style={{ fontSize: "clamp(2.1rem, 6.2vw, 4.4rem)", lineHeight: 1.02 }}>
              <span className="v2-grad">{bgChislo(REKLAMI.gledania3s)}</span> гледания на видеата ни в рекламите.
            </h1>
            <p className="mt-5 max-w-[60ch] text-[17px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>
              Отгоре {bgChislo(REKLAMI.zapitvania)} запитвания, {CRM.klienti} клиента и {AVTO_OBSHTO} автоматизации, които работят и докато спим.
              До всяко число пише откъде е и към коя дата. Клиентите разказват сами, на видео.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href={BOOKING} className="v2-btn v2-btn-primary is-lg">
                Избери час · 45 минути <span className="v2-arrow">→</span>
              </Link>
              <a href="#klientite" className="v2-btn is-lg">
                ▶ Чуй клиентите
              </a>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {chisla.map((c) => (
                <div key={c.tekst} className="v2-card flex flex-col gap-1.5 p-4 sm:p-5">
                  <Broyach do={c.do} pokaz={c.pokaz} className="v2-grad pf-big whitespace-nowrap text-[clamp(1.2rem,2.7vw,2.05rem)]" />
                  <span className="text-[13.5px] font-semibold leading-snug sm:text-[14px]" style={{ color: "var(--v2-ink)" }}>{c.tekst}</span>
                  <span className="v2-mono mt-auto pt-1 text-[10px] uppercase tracking-[0.13em]" style={{ color: "var(--v2-faint)" }}>{c.iztochnik}</span>
                </div>
              ))}
            </div>
            <p className="v2-mono mt-4 text-[11px] leading-relaxed" style={{ color: "var(--v2-faint)" }}>
              Meta Ads, нашият CRM и статистиката на профилите · проверено на {REZ_KAM} · доларите по курса на ЕЦБ · в клиентските акаунти броим само времето, откакто ги водим · как броим е най-долу
            </p>

            <nav className="-mx-4 mt-8 overflow-x-auto px-4" aria-label="На тази страница">
              <div className="flex w-max gap-2">
                {NAVIGACIA.map(([href, t]) => (
                  <a key={href} href={href} className="v2-btn" style={{ minHeight: 0, padding: "8px 15px", fontSize: 13.5 }}>
                    {t}
                  </a>
                ))}
              </div>
            </nav>
          </div>
        </section>

        {/* Сферите */}
        <section aria-label="Сферите на клиентите ни" className="pb-4">
          <div className="pf-marquee">
            <div className="pf-marquee-track py-2">
              {[...SFERI, ...SFERI].map((s, i) => (
                <span
                  key={`${s}-${i}`}
                  aria-hidden={i >= SFERI.length}
                  className="v2-mono whitespace-nowrap rounded-full px-4 py-2 text-[12.5px]"
                  style={{ border: "1px solid var(--v2-line)", color: "var(--v2-muted)", background: "var(--v2-glass)" }}
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ── 2. Клиентите на видео ──────────────────────────────────────── */}
        <section id="klientite" className="v2-section" style={{ paddingBlock: "clamp(44px, 6vw, 88px)", scrollMarginTop: 80 }}>
          <div className="v2-wrap">
            <Glava
              eyebrow="📍 Реални кадри · със звук"
              title={<>Клиентите разказват <span className="v2-grad">с техните думи</span></>}
              sub="Натисни ▶ и чуй. Числото над всяко видео е това, което клиентът казва в него. Където сме мерили ние, пише го в казусите по-долу."
            />
            <div className="pf-snap -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
              {VIDEO_OTZIVI.map(({ k, chislo, pod }) => (
                <article key={k.id} className="v2-card flex w-[78vw] max-w-[320px] shrink-0 flex-col gap-3 p-3 sm:p-4 lg:w-auto lg:max-w-none" style={{ transform: "none" }}>
                  <div>
                    <p className="v2-grad pf-big text-[clamp(1.7rem,3.4vw,2.3rem)]">{chislo}</p>
                    <p className="mt-1 text-[13.5px] font-semibold" style={{ color: "var(--v2-ink)" }}>{pod}</p>
                  </div>
                  <div className="relative w-full overflow-hidden rounded-xl" style={{ aspectRatio: "9 / 16", background: "#000" }}>
                    <video controls playsInline preload="none" poster={k.poster} className="h-full w-full object-cover" aria-label={`Видео отзив: ${k.who}, ${k.role}`}>
                      <source src={k.video} type="video/mp4" />
                    </video>
                  </div>
                  <p className="text-[14.5px] font-semibold leading-snug" style={{ color: "var(--v2-ink)" }}>„{k.quote}“</p>
                  <p className="mt-auto text-[12.5px] leading-snug" style={{ color: "var(--v2-muted)" }}>
                    {k.who} · {k.role} · {k.len}
                  </p>
                </article>
              ))}
            </div>
            <p className="mt-6 text-[14px]" style={{ color: "var(--v2-muted)" }}>
              Пълните истории и какво направихме за всеки:{" "}
              <Link href="/otzivi" className="text-[var(--v2-cyan)] underline decoration-[var(--v2-cyan)]/40 underline-offset-4">
                видео отзивите
              </Link>
              .
            </p>
          </div>
        </section>

        {/* ── 3. Гледанията ──────────────────────────────────────────────── */}
        <section id="gledania" className="v2-section" style={{ paddingBlock: "clamp(44px, 6vw, 88px)", scrollMarginTop: 80 }}>
          <div className="v2-wrap">
            <Glava
              eyebrow="Гледания"
              title={<>Видеата, които правим, <span className="v2-grad">се гледат</span></>}
              sub="Рекламите са платени, профилите не са. Показваме и двете отделно, за да е ясно кое откъде идва."
            />

            <div className="grid gap-4 lg:grid-cols-3">
              <div className="v2-card flex flex-col gap-2 p-5 sm:p-6">
                <span className="v2-mono text-[11px] uppercase tracking-[0.16em]" style={{ color: "var(--v2-cyan)" }}>Рекламите в Meta</span>
                <Broyach do={REKLAMI.pokazvania} pokaz={mln(REKLAMI.pokazvania)} className="v2-grad pf-big whitespace-nowrap text-[clamp(1.7rem,3.6vw,2.9rem)]" />
                <span className="text-[14px] font-semibold" style={{ color: "var(--v2-ink)" }}>показвания на рекламите</span>
                <span className="text-[13px]" style={{ color: "var(--v2-muted)" }}>Колко пъти рекламата е излязла на нечий екран.</span>
              </div>
              <div className="v2-card flex flex-col gap-2 p-5 sm:p-6">
                <span className="v2-mono text-[11px] uppercase tracking-[0.16em]" style={{ color: "var(--v2-cyan)" }}>Рекламите в Meta</span>
                <Broyach do={REKLAMI.gledania3s} pokaz={mln(REKLAMI.gledania3s)} className="v2-grad pf-big whitespace-nowrap text-[clamp(1.7rem,3.6vw,2.9rem)]" />
                <span className="text-[14px] font-semibold" style={{ color: "var(--v2-ink)" }}>гледания на видеата над 3 секунди</span>
                <span className="text-[13px]" style={{ color: "var(--v2-muted)" }}>Човекът е спрял да скролва и е гледал.</span>
              </div>
              <div className="v2-card flex flex-col gap-2 p-5 sm:p-6">
                <span className="v2-mono text-[11px] uppercase tracking-[0.16em]" style={{ color: "var(--v2-cyan)" }}>Рекламите в Meta</span>
                <Broyach do={REKLAMI.thruplay} className="v2-grad pf-big whitespace-nowrap text-[clamp(1.7rem,3.6vw,2.9rem)]" />
                <span className="text-[14px] font-semibold" style={{ color: "var(--v2-ink)" }}>гледания докрай или поне 15 секунди</span>
                <span className="text-[13px]" style={{ color: "var(--v2-muted)" }}>Това са хората, които са чули цялото послание.</span>
              </div>
            </div>

            {ORGANICHNI.obshto > 0 && (
              <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.35fr]">
                <div className="v2-card flex flex-col gap-4 p-5 sm:p-6">
                  <div>
                    <span className="v2-mono text-[11px] uppercase tracking-[0.16em]" style={{ color: "var(--v2-mint)" }}>Профилите ни · без платена реклама</span>
                    <div className="mt-2">
                      <Broyach
                        do={ORGANICHNI.obshto}
                        pokaz={ORGANICHNI.obshto >= 1_000_000 ? mln(ORGANICHNI.obshto) : undefined}
                        className="v2-grad pf-big whitespace-nowrap text-[clamp(1.7rem,3.6vw,2.9rem)]"
                      />
                    </div>
                    <p className="mt-1 text-[14px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                      гледания на {bgChislo(ORGANICHNI.posta)} публикации в 4 профила
                    </p>
                  </div>
                  <div className="flex flex-col gap-3">
                    {ORGANICHNI.po.map((p) => (
                      <div key={p.mreja}>
                        <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
                          <span style={{ color: "var(--v2-ink)" }}>{p.mreja}</span>
                          <span className="v2-mono" style={{ color: "var(--v2-muted)" }}>{bgChislo(p.gledania)}</span>
                        </div>
                        <div className="mt-1.5 h-[10px] w-full rounded-full" style={{ background: "var(--v2-glass-2)" }}>
                          <div className="pf-bar" style={{ width: `${Math.max(2, (p.gledania / maxMreja) * 100)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-auto text-[12.5px] leading-relaxed" style={{ color: "var(--v2-faint)" }}>
                    Пускаме ги по график, до 4 на ден. Повечето са AI уроци и истински моменти от срещи, където събеседникът е скрит.
                  </p>
                </div>
                <div className="v2-card flex flex-col gap-3 p-5 sm:p-6">
                  <span className="v2-mono text-[11px] uppercase tracking-[0.16em]" style={{ color: "var(--v2-mint)" }}>Най-гледаните ни видеа</span>
                  <ol className="flex flex-col gap-2.5">
                    {ORGANICHNI.top.map((t, i) => (
                      <li key={t.url}>
                        <a href={t.url} target="_blank" rel="noopener noreferrer" className="group flex items-start gap-3 rounded-xl p-2 transition hover:bg-[var(--v2-glass-2)]">
                          <span className="v2-mono w-6 shrink-0 pt-0.5 text-[12px]" style={{ color: "var(--v2-faint)" }}>{String(i + 1).padStart(2, "0")}</span>
                          <span className="min-w-0 flex-1">
                            <span className="line-clamp-2 text-[14px] leading-snug" style={{ color: "var(--v2-ink)" }}>{t.tekst}</span>
                            <span className="v2-mono mt-0.5 block text-[11px]" style={{ color: "var(--v2-faint)" }}>{t.mreja} · {t.data} ↗</span>
                          </span>
                          <span className="v2-grad pf-big shrink-0 text-[clamp(1.05rem,2.4vw,1.35rem)]">{bgChislo(t.gledania)}</span>
                        </a>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="v2-card flex flex-col gap-2 p-5 sm:p-6">
                <span className="v2-mono text-[11px] uppercase tracking-[0.16em]" style={{ color: "var(--v2-violet-2)" }}>Клиент · строител на къщи</span>
                <p className="pf-big text-[clamp(1.8rem,4.2vw,2.7rem)]" style={{ color: "var(--v2-ink)" }}>
                  20 хил. <span style={{ color: "var(--v2-faint)" }}>→</span> <span className="v2-grad">≈ 700 хил.</span>
                </p>
                <span className="text-[14px] font-semibold" style={{ color: "var(--v2-ink)" }}>гледания: преди за няколко месеца, сега за един месец</span>
                <span className="mt-1"><Znachka ot="klient" /></span>
              </div>
              <div className="v2-card flex flex-col gap-2 p-5 sm:p-6">
                <span className="v2-mono text-[11px] uppercase tracking-[0.16em]" style={{ color: "var(--v2-violet-2)" }}>Клиент · терапевт, менторската програма</span>
                <p className="v2-grad pf-big text-[clamp(1.8rem,4.2vw,2.7rem)]">278 000</p>
                <span className="text-[14px] font-semibold" style={{ color: "var(--v2-ink)" }}>гледания на един клип във Facebook, направен с AI, без платена реклама</span>
                <span className="mt-1"><Znachka ot="skriinshot" /></span>
              </div>
            </div>
          </div>
        </section>

        {/* ── 4. Казусите ────────────────────────────────────────────────── */}
        <section id="kazusi" className="v2-section" style={{ paddingBlock: "clamp(44px, 6vw, 88px)", scrollMarginTop: 80 }}>
          <div className="v2-wrap">
            <Glava
              eyebrow="Казуси"
              title={<>Какво имаше, какво построихме, <span className="v2-grad">какво стана</span></>}
              sub={<>Всяко число има значка: <Znachka ot="nashi" /> е от нашите данни, <Znachka ot="klient" /> е казано от клиента на видео, <Znachka ot="skriinshot" /> е от негов скрийншот. Където не сме мерили, го пише.</>}
            />
            <div className="grid gap-5 lg:grid-cols-2">
              {KAZUSI.map((z, i) => (
                <article key={z.id} id={`kazus-${z.id}`} className={`v2-card flex flex-col gap-4 p-5 sm:p-7 ${KAZUSI.length % 2 === 1 && i === KAZUSI.length - 1 ? "lg:col-span-2" : ""}`} style={{ transform: "none", scrollMarginTop: 80 }}>
                  <p className="v2-mono text-[11px] uppercase tracking-[0.16em]" style={{ color: "var(--v2-cyan)" }}>{z.koi}</p>
                  <dl className="grid gap-3 text-[14.5px] leading-relaxed">
                    <div>
                      <dt className="v2-mono text-[10.5px] uppercase tracking-[0.16em]" style={{ color: "var(--v2-faint)" }}>Преди</dt>
                      <dd style={{ color: "var(--v2-muted)" }}>{z.problem}</dd>
                    </div>
                    <div>
                      <dt className="v2-mono text-[10.5px] uppercase tracking-[0.16em]" style={{ color: "var(--v2-faint)" }}>Какво построихме</dt>
                      <dd style={{ color: "var(--v2-ink)" }}>{z.napravihme}</dd>
                    </div>
                  </dl>
                  <div className={`grid grid-cols-2 gap-3 ${KAZUSI.length % 2 === 1 && i === KAZUSI.length - 1 ? "lg:grid-cols-4" : ""}`}>
                    {z.rezultati.map((r) => (
                      <div key={r.tekst} className="flex flex-col gap-1 rounded-xl p-3" style={{ background: "var(--v2-glass-2)", border: "1px solid var(--v2-line)" }}>
                        <span className={`v2-grad pf-big ${r.chislo.length > 9 ? "text-[clamp(1.05rem,2.2vw,1.3rem)]" : "text-[clamp(1.3rem,3vw,1.75rem)]"}`}>{r.chislo}</span>
                        <span className="text-[12.5px] leading-snug" style={{ color: "var(--v2-ink)" }}>{r.tekst}</span>
                        <span className="mt-auto pt-1"><Znachka ot={r.ot} /></span>
                      </div>
                    ))}
                  </div>
                  {(z.chesten || z.otziv) && (
                    <p className="mt-auto text-[12.5px] leading-relaxed" style={{ color: "var(--v2-faint)" }}>
                      {z.chesten}
                      {z.otziv && (
                        <>
                          {z.chesten ? " " : ""}
                          <Link href={`/otzivi#${z.otziv}`} className="text-[var(--v2-cyan)] underline decoration-[var(--v2-cyan)]/40 underline-offset-4">
                            Видео отзивът ↗
                          </Link>
                        </>
                      )}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── 5. Автоматизациите ─────────────────────────────────────────── */}
        <section id="avtomatizacii" className="v2-section" style={{ paddingBlock: "clamp(44px, 6vw, 88px)", scrollMarginTop: 80 }}>
          <div className="v2-wrap">
            <Glava
              eyebrow="Автоматизации · на живо"
              title={<>{AVTO_OBSHTO} автоматизации работят всеки ден. <span className="v2-grad">Ето едно тяхно денонощие.</span></>}
              sub={`${AVTOMATIZACII.zadachi} AI задачи по график, ${AVTOMATIZACII.procesi} автоматични процеса в CRM-а и ${AVTOMATIZACII.agenti} AI асистента в Telegram. Това са истинските часове от нашата фирма, само без имената на клиентите.`}
            />
            <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
              <ol className="pf-line v2-card flex flex-col gap-4 p-5 sm:p-7">
                {DENONOSHTIE.map((s, i) => (
                  <li key={`${s.chas}-${i}`} className="relative grid grid-cols-[64px_1fr] items-start gap-6 sm:grid-cols-[76px_1fr]">
                    <span className="v2-mono pt-0.5 text-right text-[12.5px] font-semibold" style={{ color: s.tip === "agent" ? "var(--v2-mint)" : s.tip === "crm" ? "var(--v2-violet-2)" : "var(--v2-cyan)" }}>
                      {s.chas}
                    </span>
                    <span className={`pf-dot ${s.tip === "zadacha" ? "" : s.tip}`} aria-hidden />
                    <span className="text-[14.5px] leading-relaxed" style={{ color: "var(--v2-ink)" }}>{s.kakvo}</span>
                  </li>
                ))}
              </ol>
              <div className="flex flex-col gap-4">
                <div className="v2-card flex flex-col gap-1.5 p-5 sm:p-6">
                  <Broyach do={CRM.avtoSabitia} className="v2-grad pf-big text-[clamp(2rem,4.6vw,3rem)]" />
                  <span className="text-[14px] font-semibold" style={{ color: "var(--v2-ink)" }}>автоматични действия в CRM-а от 20 август</span>
                  <span className="text-[13px]" style={{ color: "var(--v2-muted)" }}>Напомняния, обаждания, оферти, имейли и отчети, без човек да натиска.</span>
                </div>
                <div className="v2-card flex flex-col gap-1.5 p-5 sm:p-6">
                  <Broyach do={CRM.zapisiOtAI} className="v2-grad pf-big text-[clamp(2rem,4.6vw,3rem)]" />
                  <span className="text-[14px] font-semibold" style={{ color: "var(--v2-ink)" }}>записа в картоните на клиентите, направени от AI</span>
                  <span className="text-[13px]" style={{ color: "var(--v2-muted)" }}>Кой какво е казал, какво сме обещали и кога е следващата стъпка.</span>
                </div>
                <div className="v2-card flex flex-col gap-1.5 p-5 sm:p-6">
                  <Broyach do={CRM.videaZaOdobrenie} className="v2-grad pf-big text-[clamp(2rem,4.6vw,3rem)]" />
                  <span className="text-[14px] font-semibold" style={{ color: "var(--v2-ink)" }}>видеа пратени на клиенти за одобрение с един клик</span>
                  <span className="text-[13px]" style={{ color: "var(--v2-muted)" }}>Клиентът гледа от телефона, одобрява, видеото излиза само по график.</span>
                </div>
                <p className="v2-mono text-[11px] leading-relaxed" style={{ color: "var(--v2-faint)" }}>
                  🟦 AI задача · 🟪 процес в CRM-а · 🟩 AI асистент · данни от CRM-а и графика на задачите, {REZ_KAM}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── 6. Системите ───────────────────────────────────────────────── */}
        <section id="sistemi" className="v2-section" style={{ paddingBlock: "clamp(44px, 6vw, 88px)", scrollMarginTop: 80 }}>
          <div className="v2-wrap">
            <Glava
              eyebrow="Системите"
              title={<>Системите, които строим, <span className="v2-grad">вече работят при нас</span></>}
              sub="Първо ги пускаме в нашата фирма, после при клиентите. Числото под всяка е колко е свършила досега."
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SISTEMI_RABOTQT.map((s) => (
                <div key={s.ime} className="v2-card flex flex-col gap-2 p-5 sm:p-6">
                  <span className="text-[17px] font-bold" style={{ color: "var(--v2-ink)" }}>{s.ime}</span>
                  <span className="text-[14px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>{s.kakvo}</span>
                  {s.chislo && (
                    <span className="v2-mono mt-auto pt-2 text-[12px] font-semibold" style={{ color: "var(--v2-cyan)" }}>{s.chislo}</span>
                  )}
                </div>
              ))}
            </div>

            <h3 className="mt-12 text-[clamp(1.2rem,2.6vw,1.55rem)] font-bold" style={{ color: "var(--v2-ink)" }}>Как изглеждат в действие, със звук</h3>
            <p className="mt-1 max-w-[62ch] text-[14.5px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>
              AI звъни на ново запитване, командният център на фирмата и пълен отчет с глас. Гласовете с AI са обозначени в самото видео.
            </p>
            <div className="mt-5 grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {vDeistvie.map((v) => <VideoKarta key={v.slug} v={v} kade="portfolio" />)}
            </div>
            <p className="mt-6 text-[14px]" style={{ color: "var(--v2-muted)" }}>
              Пробвай сам:{" "}
              <Link href="/demo" className="text-[var(--v2-cyan)] underline decoration-[var(--v2-cyan)]/40 underline-offset-4">
                живите демота
              </Link>{" "}
              · още кадри зад кадър в{" "}
              <Link href="/uspehi" className="text-[var(--v2-cyan)] underline decoration-[var(--v2-cyan)]/40 underline-offset-4">
                Успехи
              </Link>
              .
            </p>
          </div>
        </section>

        {/* ── 6б. 3D демотата (анонимни, lib/site/demota3d.ts) ───────────── */}
        <section id="3d" className="v2-section" style={{ paddingBlock: "clamp(44px, 6vw, 88px)", scrollMarginTop: 80 }}>
          <div className="v2-wrap">
            <Glava
              eyebrow="3D демота · пробвай сам"
              title={<>Влез вътре и разгледай. <span className="v2-grad">Демотата ни в 3D.</span></>}
              sub="Правим ги за конкретни фирми. Тук са анонимни копия с примерни данни, без имената на клиентите. Работят от телефона."
            />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {DEMOTA_3D.map((d) => (
                <Link
                  key={d.slug}
                  href={d.href}
                  className="pf-3d v2-card group flex flex-col overflow-hidden !p-0 transition-transform duration-300 hover:-translate-y-1 focus-visible:-translate-y-1"
                >
                  <div className="relative aspect-[8/5] w-full overflow-hidden" style={{ background: "var(--v2-bg-2)" }}>
                    <Image
                      src={d.korica}
                      alt={`${d.ime}: кадър от демото`}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <span className="v2-mono absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
                      3D · примерни данни
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-5 sm:p-6">
                    <span className="v2-mono text-[11.5px] uppercase tracking-wider" style={{ color: "var(--v2-faint)" }}>
                      За {d.zaKogo}
                    </span>
                    <span className="text-[18px] font-bold" style={{ color: "var(--v2-ink)" }}>{d.ime}</span>
                    <span className="text-[14.5px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>{d.kakvo}</span>
                    {d.ai && (
                      <span className="text-[12.5px]" style={{ color: "var(--v2-faint)" }}>🤖 {d.ai}</span>
                    )}
                    <span className="mt-auto inline-flex min-h-[44px] items-center gap-1.5 pt-2 text-[15px] font-semibold" style={{ color: "var(--v2-cyan)" }}>
                      Влез в демото <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
                    </span>
                  </div>
                </Link>
              ))}
            </div>
            <p className="mt-6 text-[14px]" style={{ color: "var(--v2-muted)" }}>
              Искаш такова за твоята фирма?{" "}
              <Link href={BOOKING} className="inline-flex min-h-[44px] items-center text-[var(--v2-cyan)] underline decoration-[var(--v2-cyan)]/40 underline-offset-4">
                Запази безплатен разговор
              </Link>
              . Показваме го с твоите продукти.
            </p>
          </div>
        </section>

        {/* ── 7. Думите на хората ────────────────────────────────────────── */}
        <section id="dumi" className="v2-section" style={{ paddingBlock: "clamp(44px, 6vw, 88px)", scrollMarginTop: 80 }}>
          <div className="v2-wrap">
            <Glava
              eyebrow={`Отзиви · ${OTZIVI.length} съобщения + ${dumi.length} момента от срещи`}
              title={<>Какво ни пишат и казват, <span className="v2-grad">дума по дума</span></>}
              sub="Съобщенията са истински скрийншоти, без имената. Цитатите са от записи на срещи: на видеото е Ивайло, човекът е без име и лице, гласът му е променен."
            />
            <div className="pf-masonry">
              {OTZIVI.map((o) => (
                <figure key={o.id} className="v2-card overflow-hidden p-3" style={{ transform: "none" }}>
                  <Image
                    src={o.snimka.src}
                    width={o.snimka.width}
                    height={o.snimka.height}
                    alt={o.text}
                    loading="lazy"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
                    className="h-auto w-full rounded-lg"
                  />
                  <figcaption className="v2-mono mt-2 text-[11px]" style={{ color: "var(--v2-faint)" }}>
                    {o.etiket} · {o.kanal} · {o.data}
                  </figcaption>
                </figure>
              ))}
              {dumi.map((k) => (
                <Link key={k.id} href={patKlip(k.id)} className="v2-card group flex gap-3 p-4 transition" style={{ transform: "none" }}>
                  <span className="relative block h-[96px] w-[54px] shrink-0 overflow-hidden rounded-lg" style={{ background: "#000" }}>
                    <Image src={patKorica(k.id)} alt="" fill loading="lazy" sizes="54px" className="object-cover" />
                    <span className="absolute inset-0 flex items-center justify-center text-[16px] text-white/90">▶</span>
                  </span>
                  <span className="flex min-w-0 flex-col gap-1.5">
                    <span className="text-[14.5px] font-semibold leading-snug" style={{ color: "var(--v2-ink)" }}>„{citat(k)}“</span>
                    <span className="v2-mono text-[10.5px] uppercase tracking-[0.12em]" style={{ color: k.vid === "otziv" ? "var(--v2-mint)" : "var(--v2-violet-2)" }}>
                      {k.vid === "otziv" ? "⭐ клиент" : "😮 на среща"} · {k.etiket}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
            <p className="mt-4 text-[14px]" style={{ color: "var(--v2-muted)" }}>
              Всички {SRESHTI_KLIPOVE.length} клипа от срещите, по групи:{" "}
              <Link href="/otzivi/sreshti" className="text-[var(--v2-cyan)] underline decoration-[var(--v2-cyan)]/40 underline-offset-4">
                отзиви от срещите
              </Link>
              .
            </p>
          </div>
        </section>

        {/* ── 8. Цялата работа ───────────────────────────────────────────── */}
        <section id="rabota" className="v2-section" style={{ paddingBlock: "clamp(44px, 6vw, 88px)", scrollMarginTop: 80 }}>
          <div className="v2-wrap">
            <Glava
              eyebrow={`Работата · ${VIDEA.length} видеа · ${SISTEMI.length} екрана`}
              title={<>Видеата и екраните, <span className="v2-grad">които направихме</span></>}
              sub="Без имената на клиентите, без телефони и лица. Клиповете са съкратени и без звук. AI съдържанието е обозначено в самото видео (EU AI Act, чл. 50), а екраните на системите са с демо данни."
            />
            <PortfolioGrid videa={VIDEA} sistemi={SISTEMI} />
          </div>
        </section>

        {/* ── 9. Как броим ───────────────────────────────────────────────── */}
        <section id="kak-broim" className="v2-section" style={{ paddingBlock: "clamp(36px, 5vw, 64px)", scrollMarginTop: 80 }}>
          <div className="v2-wrap">
            <div className="v2-card p-5 sm:p-7" style={{ transform: "none" }}>
              <p className="v2-eyebrow">Как броим</p>
              <ul className="mt-4 grid gap-2.5 text-[13.5px] leading-relaxed sm:grid-cols-2" style={{ color: "var(--v2-muted)" }}>
                <li>• Рекламите: Meta Ads Manager, сбор от {REKLAMI.akaunti} рекламни акаунта, нашите и на клиенти. В клиентските броим само времето, откакто ги водим. Бюджетът е долна граница.</li>
                <li>• Доларите са в евро по курса на ЕЦБ от 17.12.2026. Нищо не е закръглено нагоре: при 30 367 € пише „30 000+ €“.</li>
                <li>• Гледания над 3 секунди и „докрай или поне 15 секунди“ (ThruPlay) са метриките на Meta. Показване е всяко излизане на рекламата на екран.</li>
                <li>• Профилите: статистиката на всяка публикация във Facebook, Instagram, TikTok и YouTube, през Post For Me. Във Facebook броим само гледанията без платена реклама. Чуждите и клиентските страници не влизат.</li>
                <li>• Клиентите, срещите и автоматичните действия са от нашия CRM. Срещите се броят от 21.08.2026, когато започнахме да ги записваме.</li>
                <li>• Числата, които казва клиентът, носят значка „по думите на клиента“. Не ги смесваме с нашите. Продажби и печалба на клиентите не показваме, защото не ги мерим ние.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* ── 10. Призивът ───────────────────────────────────────────────── */}
        <section id="krai" className="v2-section" style={{ paddingBlock: "clamp(48px, 7vw, 96px)" }}>
          <div className="v2-wrap">
            <div className="v2-card flex flex-col items-start gap-5 p-7 sm:p-10" style={{ transform: "none" }}>
              <p className="v2-eyebrow">Следващата стъпка</p>
              <h2 className="v2-title-plain" style={{ fontSize: "clamp(1.6rem, 3.8vw, 2.5rem)" }}>Искаш същите числа в твоята фирма?</h2>
              <p className="max-w-[58ch] text-[15.5px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>
                45 минути, безплатно. Показваме ти на живо какво от работата във фирмата ти могат да поемат AI агентите, видеата и рекламите, и какво пробно видео можем да направим от материала, който вече имаш.
              </p>
              <Link href={BOOKING} className="v2-btn v2-btn-primary is-lg">
                Избери час <span className="v2-arrow">→</span>
              </Link>
              <p className="text-[13px]" style={{ color: "var(--v2-faint)" }}>
                Резултатите зависят от фирмата и от работата с нас. Не обещаваме числа, показваме какво вече сме направили.
              </p>
            </div>
          </div>
        </section>
      </main>
      <LepkavButon href={BOOKING} skriiNad="krai" />
      <FooterV2 />
    </div>
  );
}
