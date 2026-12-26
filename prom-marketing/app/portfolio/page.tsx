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

import { Glava3D } from "@/components/scena3d/Glava3D";
import type { Ton3D, Vid3D } from "@/components/scena3d/Scena3D";
import { PM_KLAS } from "@/app/v2/pm";
import type { Metadata } from "next";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";

import { JsonLd } from "@/components/seo/JsonLd";
import { graph, webPageSchema } from "@/lib/seo/schema";
import { videaOtOtzivi, videaOtPortfolio, videaOtSistemata } from "@/lib/seo/videa";
import { withSocial } from "@/lib/seo/social";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { Broyach } from "@/components/portfolio/Broyach";
import { LepkavButon } from "@/components/portfolio/LepkavButon";
import { PortfolioGrid } from "@/components/portfolio/PortfolioGrid";
import { VideoKarta } from "@/components/uspehi/VideoKarta";
import { VideoSPlakat } from "@/components/media/VideoSPlakat";
import { OTZIVI } from "@/lib/site/otzivi";
import { IZVAN_PORTFOLIO, kuka, patKlip, patKorica, SRESHTI_KLIPOVE, type SreshtiKlip } from "@/lib/site/otzivi-sreshti";
import { IVO, KATI, NELI_FIRMI, STROITEL, type Karta } from "@/lib/site/otzivi-videa";
import { DEMOTA_3D } from "@/lib/site/demota3d";
import { SISTEMI, VIDEA } from "@/lib/site/portfolio";
import { PRIZIV } from "@/lib/site/priziv";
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

const OPISANIE = `${mln(REKLAMI.gledania3s)} гледания на рекламните ни видеа, ${bgChislo(REKLAMI.zapitvania)} запитвания, ${CRM.klienti} клиента и ${AVTO_OBSHTO} автоматизации. Видео отзиви, казуси с числа и ${VIDEA.length} видеа от работата ни.`;

const TITLE = "Портфолио: AI видеа, видео отзиви и казуси";

export const metadata: Metadata = withSocial({
  title: TITLE,
  description: OPISANIE,
  alternates: { canonical: "/portfolio" },
  openGraph: {
    title: "Резултатите ни · ProMarketing",
    description: OPISANIE,
    url: "/portfolio",
    images: [{ url: "/portfolio/og.jpg", width: 1200, height: 630 }],
  },
});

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

/** Цитатът на клип от срещите: куката, а ако е недовършена, и следващото изречение (когато и то е на човека). */
function citat(k: SreshtiKlip): string {
  const a = kuka(k);
  const b = k.citati[1] ?? "";
  const t = k.kuka ? a : /[,…]$/.test(a.trim()) || a.length < 45 ? `${a} ${b}`.trim() : a;
  return t.length > 190 ? `${t.slice(0, 187).trimEnd()}…` : t;
}

const CSS = `
.pf-marquee{overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent);mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)}
.pf-marquee-track{display:flex;width:max-content;gap:12px;animation:pf-skrol 48s linear infinite}
.pf-marquee:hover .pf-marquee-track{animation-play-state:paused}
@keyframes pf-skrol{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media (prefers-reduced-motion: reduce){.pf-marquee-track{animation:none;flex-wrap:wrap;width:auto}.pf-marquee-track .pf-marquee-dubl{display:none!important}}
.pf-dumi{columns:1;column-gap:16px}
@media (min-width:640px){.pf-dumi{columns:2}.pf-dumi>*{break-inside:avoid;margin-bottom:16px}}
@media (min-width:1024px){.pf-dumi{columns:3}}
@media (max-width:639.98px){.pf-dumi{columns:auto;display:grid;grid-auto-flow:column;grid-template-rows:repeat(3,auto);grid-auto-columns:88%;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:14px;scrollbar-width:thin;scrollbar-color:var(--pm-line) transparent}.pf-dumi>*{scroll-snap-align:start}}
@media (min-width:768px){.pf-3d{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))}.pf-3d>a:last-child:nth-child(odd){grid-column:1/-1}}
.pf-bar{height:10px;border-radius:999px;background:var(--pm-g)}
`;

const Glava = ({ vid, ton, eyebrow, title, sub }: { vid: Vid3D; ton?: Ton3D; eyebrow: string; title: React.ReactNode; sub?: React.ReactNode }) => (
  <Glava3D vid={vid} ton={ton}>
    <div className="v2-head">
      <p className="v2-eyebrow">{eyebrow}</p>
      <h2 className="v2-title-plain">{title}</h2>
      {sub && <p className="v2-sub">{sub}</p>}
    </div>
  </Glava3D>
);

const ZNACHKI: Record<Iztochnik, string> = {
  nashi: "📊 измерено от нас",
  klient: "💬 по думите на клиента",
  skriinshot: "📸 скрийншот на клиента",
};

const Znachka = ({ ot, hap = false }: { ot: Iztochnik; hap?: boolean }) => (
  <span className={`pb-znachka ${hap ? "e-hap" : ""}`}>{ZNACHKI[ot]}</span>
);

/** Число + какво е + (по желание) уточнение. */
const Pokazatel = ({ etiket, chislo, pod, tekst }: { etiket?: string; chislo: React.ReactNode; pod: string; tekst: string }) => (
  <div className="v2-card flex flex-col gap-2.5">
    {etiket && <span className="pb-etiket">{etiket}</span>}
    {chislo}
    <span className="pb-pod">{pod}</span>
    <span className="pb-tekst">{tekst}</span>
  </div>
);

export default function PortfolioPage() {
  const chisla = glavniChisla();
  const vDeistvie = SISTEMA_V_DEISTVIE.filter((v) => ["eli-zvani", "komanden-centar", "palen-otchet"].includes(v.slug));
  const dumi = SRESHTI_KLIPOVE.filter((k) => (k.vid === "otziv" || k.vid === "reakcia") && !IZVAN_PORTFOLIO.has(k.id));
  const maxMreja = Math.max(1, ...ORGANICHNI.po.map((p) => p.gledania));

  return (
    <div data-v2 className={`${PM_KLAS} pb`}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <JsonLd
        json={graph(
          webPageSchema({ path: "/portfolio", name: TITLE, description: OPISANIE, breadcrumbs: [{ name: "Портфолио", path: "/portfolio" }] }),
          videaOtPortfolio(VIDEA),
          videaOtSistemata(vDeistvie),
          videaOtOtzivi(VIDEO_OTZIVI.map((v) => v.k)),
        )}
      />
      <NavbarV2 light />
      <main data-v2>
        {/* ── 1. Числата ─────────────────────────────────────────────────── */}
        <section className="v2-section pm-meko pb-geroy">
          <div className="v2-wrap">
            <Glava3D vid="marketing" className="is-geroy is-samo-pk">
              <p className="v2-eyebrow">Портфолио · резултати · към {REZ_KAM}</p>
              <h1 className="pm-hero-h1">
                <span className="v2-grad">{bgChislo(REKLAMI.gledania3s)}</span> гледания на видеата ни в рекламите.
              </h1>
              <p className="pm-hero-sub">
                Отгоре {bgChislo(REKLAMI.zapitvania)} запитвания, {CRM.klienti} клиента и {AVTO_OBSHTO} автоматизации, които работят и докато спим.
                До всяко число пише откъде е и към коя дата. Клиентите разказват сами, на видео.
              </p>
              <div className="pm-cta-row mt-8">
                <Link href={BOOKING} className="v2-btn v2-btn-primary is-lg">
                  {PRIZIV.buton} <span className="v2-arrow max-sm:hidden" aria-hidden>→</span>
                </Link>
                <a href="#klientite" className="v2-btn is-lg">
                  ▶ Чуй клиентите
                </a>
              </div>
            </Glava3D>

            <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {chisla.map((c) => (
                <div key={c.tekst} className="v2-card flex flex-col gap-2">
                  <Broyach do={c.do} pokaz={c.pokaz} className="pb-chislo e-l whitespace-nowrap" />
                  <span className="pb-pod">{c.tekst}</span>
                  <span className="pb-izt mt-auto pt-1">{c.iztochnik}</span>
                </div>
              ))}
            </div>
            <p className="pb-izt mt-5 max-w-[90ch]">
              Meta Ads, нашият CRM и статистиката на профилите · проверено на {REZ_KAM} · доларите по курса на ЕЦБ · в клиентските акаунти броим само времето, откакто ги водим · как броим е най-долу
            </p>

            <nav className="pb-hapove mt-8" aria-label="На тази страница">
              {NAVIGACIA.map(([href, tekst]) => (
                <a key={href} href={href} className="pb-hap">
                  {tekst}
                </a>
              ))}
            </nav>
          </div>

          {/* Сферите */}
          <div role="group" aria-label="Сферите на клиентите ни" className="pf-marquee mt-10">
            <div className="pf-marquee-track py-2">
              {[...SFERI, ...SFERI].map((s, i) => (
                <span
                  key={`${s}-${i}`}
                  aria-hidden={i >= SFERI.length}
                  className={`pb-hap e-stat whitespace-nowrap${i >= SFERI.length ? " pf-marquee-dubl" : ""}`}
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ── 2. Клиентите на видео ──────────────────────────────────────── */}
        <section id="klientite" className="v2-section">
          <div className="v2-wrap">
            <Glava
              vid="video"
              eyebrow="📍 Реални кадри · със звук"
              title={<>Клиентите разказват <span className="v2-grad">с техните думи</span></>}
              sub="Натисни ▶ и чуй. Числото над всяко видео е това, което клиентът казва в него. Където сме мерили ние, пише го в казусите по-долу."
            />
            <div className="pb-red e-4 e-ednakvi">
              {VIDEO_OTZIVI.map(({ k, chislo, pod }) => (
                <article key={k.id} className="v2-card flex flex-col gap-3.5" style={{ padding: 16 }}>
                  <div>
                    <p className="pb-chislo e-m whitespace-nowrap">{chislo}</p>
                    <p className="pb-pod mt-1.5">{pod}</p>
                  </div>
                  <div className="relative w-full overflow-hidden rounded-xl" style={{ aspectRatio: "9 / 16", background: "#000" }}>
                    <VideoSPlakat controls playsInline preload="none" poster={k.poster} className="h-full w-full object-cover" aria-label={`Видео отзив: ${k.who}, ${k.role}`}>
                      <source src={k.video} type="video/mp4" />
                    </VideoSPlakat>
                  </div>
                  <p className="text-[16.5px] font-semibold leading-snug" style={{ color: "var(--v2-ink)" }}>„{k.quote}“</p>
                  <p className="mt-auto text-[14.5px] leading-snug" style={{ color: "var(--v2-muted)" }}>
                    {k.who} · {k.role} · {k.len}
                  </p>
                </article>
              ))}
            </div>
            <p className="mt-6 text-[16.5px]" style={{ color: "var(--v2-muted)" }}>
              Пълните истории и какво направихме за всеки:{" "}
              <Link href="/otzivi" className="text-[var(--v2-cyan)] underline decoration-[var(--v2-cyan)]/40 underline-offset-4">
                видео отзивите
              </Link>
              .
            </p>
          </div>
        </section>

        {/* ── 3. Гледанията ──────────────────────────────────────────────── */}
        <section id="gledania" className="v2-section pm-meko">
          <div className="v2-wrap">
            <Glava
              vid="mrezhi"
              eyebrow="Гледания"
              title={<>Видеата, които правим, <span className="v2-grad">се гледат</span></>}
              sub="Рекламите са платени, профилите не са. Показваме и двете отделно, за да е ясно кое откъде идва."
            />

            <div className="grid gap-5 md:grid-cols-3">
              <Pokazatel
                etiket="Рекламите в Meta"
                chislo={<Broyach do={REKLAMI.pokazvania} pokaz={mln(REKLAMI.pokazvania)} className="pb-chislo e-xl whitespace-nowrap" />}
                pod="показвания на рекламите"
                tekst="Колко пъти рекламата е излязла на нечий екран."
              />
              <Pokazatel
                etiket="Рекламите в Meta"
                chislo={<Broyach do={REKLAMI.gledania3s} pokaz={mln(REKLAMI.gledania3s)} className="pb-chislo e-xl whitespace-nowrap" />}
                pod="гледания на видеата над 3 секунди"
                tekst="Човекът е спрял да скролва и е гледал."
              />
              <Pokazatel
                etiket="Рекламите в Meta"
                chislo={<Broyach do={REKLAMI.thruplay} className="pb-chislo e-xl whitespace-nowrap" />}
                pod="гледания докрай или поне 15 секунди"
                tekst="Това са хората, които са чули цялото послание."
              />
            </div>

            {ORGANICHNI.obshto > 0 && (
              <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.35fr]">
                <div className="v2-card flex min-w-0 flex-col gap-6">
                  <div>
                    <span className="pb-etiket">Профилите ни · без платена реклама</span>
                    <div className="mt-2">
                      <Broyach
                        do={ORGANICHNI.obshto}
                        pokaz={ORGANICHNI.obshto >= 1_000_000 ? mln(ORGANICHNI.obshto) : undefined}
                        className="pb-chislo e-xl whitespace-nowrap"
                      />
                    </div>
                    <p className="pb-pod mt-2">
                      гледания на {bgChislo(ORGANICHNI.posta)} публикации в 4 профила
                    </p>
                  </div>
                  <div className="flex flex-1 flex-col justify-around gap-4">
                    {ORGANICHNI.po.map((p) => (
                      <div key={p.mreja}>
                        <div className="flex items-baseline justify-between gap-3 text-[16px]">
                          <span style={{ color: "var(--v2-ink)" }}>{p.mreja}</span>
                          <span className="font-semibold tabular-nums" style={{ color: "var(--v2-ink)" }}>{bgChislo(p.gledania)}</span>
                        </div>
                        <div className="mt-1.5 h-[10px] w-full rounded-full" style={{ background: "var(--v2-glass-2)" }}>
                          <div className="pf-bar" style={{ width: `${Math.max(2, (p.gledania / maxMreja) * 100)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="pb-izt">
                    Пускаме ги по график, до 4 на ден. Повечето са AI уроци и истински моменти от срещи, където събеседникът е скрит.
                  </p>
                </div>
                <div className="v2-card flex min-w-0 flex-col gap-3">
                  <span className="pb-etiket">Най-гледаните ни видеа</span>
                  <ol className="flex flex-1 flex-col justify-between gap-1">
                    {ORGANICHNI.top.map((t, i) => (
                      <li key={t.url}>
                        <a href={t.url} target="_blank" rel="noopener noreferrer" className="group -mx-2 flex items-start gap-3 rounded-xl p-2 transition hover:bg-[var(--v2-glass-2)]">
                          <span className="w-6 shrink-0 pt-0.5 text-[13.5px] tabular-nums" style={{ color: "var(--v2-faint)" }}>{String(i + 1).padStart(2, "0")}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[16px] leading-snug" style={{ color: "var(--v2-ink)" }}>{t.tekst}</span>
                            <span className="pb-izt mt-0.5 block">{t.mreja} · {t.data} ↗</span>
                          </span>
                          <span className="pb-chislo e-s shrink-0">{bgChislo(t.gledania)}</span>
                        </a>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            )}

            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <div className="v2-card flex flex-col gap-2.5">
                <span className="pb-etiket">Клиент · строител на къщи</span>
                <p className="pb-chislo e-l">
                  20 хил. <span aria-hidden style={{ color: "var(--v2-faint)" }}>→</span> ≈ 700 хил.
                </p>
                <span className="pb-pod">гледания: преди за няколко месеца, сега за един месец</span>
                <span className="mt-1"><Znachka ot="klient" /></span>
              </div>
              <div className="v2-card flex flex-col gap-2.5">
                <span className="pb-etiket">Клиент · терапевт, менторската програма</span>
                <p className="pb-chislo e-l">278 000</p>
                <span className="pb-pod">гледания на един клип във Facebook, направен с AI, без платена реклама</span>
                <span className="mt-1"><Znachka ot="skriinshot" /></span>
              </div>
            </div>
          </div>
        </section>

        {/* ── 4. Казусите ────────────────────────────────────────────────── */}
        <section id="kazusi" className="v2-section">
          <div className="v2-wrap">
            <Glava
              vid="uspeh"
              eyebrow="Казуси"
              title={<>Какво имаше, какво построихме, <span className="v2-grad">какво стана</span></>}
              sub={<>Всяко число има значка: <Znachka ot="nashi" hap /> е от нашите данни, <Znachka ot="klient" hap /> е казано от клиента на видео, <Znachka ot="skriinshot" hap /> е от негов скрийншот. Където не сме мерили, го пише.</>}
            />
            <div className="pb-dve">
              {KAZUSI.map((z, i) => (
                <article key={z.id} id={`kazus-${z.id}`} className="v2-card flex flex-col gap-5" style={{ scrollMarginTop: 96 }}>
                  <h3 className="text-[clamp(20px,1vw+14px,25px)] leading-tight" style={{ color: "var(--v2-ink)" }}>{z.koi}</h3>
                  <dl className="grid gap-4 text-[16.5px] leading-relaxed">
                    <div>
                      <dt className="pb-etiket e-tih">Преди</dt>
                      <dd className="mt-1" style={{ color: "var(--v2-muted)" }}>{z.problem}</dd>
                    </div>
                    <div>
                      <dt className="pb-etiket e-tih">Какво построихме</dt>
                      <dd className="mt-1" style={{ color: "var(--v2-ink)" }}>{z.napravihme}</dd>
                    </div>
                  </dl>
                  <div className={`mt-auto grid grid-cols-2 gap-3 ${KAZUSI.length % 2 === 1 && i === KAZUSI.length - 1 ? "lg:grid-cols-4" : ""}`}>
                    {z.rezultati.map((r) => (
                      <div key={r.tekst} className="pb-vutre flex min-w-0 flex-col gap-1.5">
                        <span className={`pb-chislo ${r.chislo.length > 9 ? "e-s" : "e-m"}`}>{r.chislo}</span>
                        <span className="text-[15px] leading-snug" style={{ color: "var(--v2-ink)" }}>{r.tekst}</span>
                        <span className="mt-auto pt-1 leading-snug"><Znachka ot={r.ot} /></span>
                      </div>
                    ))}
                  </div>
                  {(z.chesten || z.otziv) && (
                    <p className="text-[14.5px] leading-relaxed" style={{ color: "var(--v2-faint)" }}>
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
        <section id="avtomatizacii" className="v2-section pm-tamno">
          <div className="v2-wrap">
            <Glava
              vid="integracii"
              ton="noshtno"
              eyebrow="Автоматизации · на живо"
              title={<>{AVTO_OBSHTO} автоматизации работят всеки ден. <span className="v2-grad">Ето едно тяхно денонощие.</span></>}
              sub={`${AVTOMATIZACII.zadachi} AI задачи по график, ${AVTOMATIZACII.procesi} автоматични процеса в CRM-а и ${AVTOMATIZACII.agenti} AI асистента в Telegram. Това са истинските часове от нашата фирма, само без имената на клиентите.`}
            />
            <div className="grid gap-5 md:grid-cols-3">
              <Pokazatel
                chislo={<Broyach do={CRM.avtoSabitia} className="pb-chislo e-xl" />}
                pod="автоматични действия в CRM-а от 20 август"
                tekst="Напомняния, обаждания, оферти, имейли и отчети, без човек да натиска."
              />
              <Pokazatel
                chislo={<Broyach do={CRM.zapisiOtAI} className="pb-chislo e-xl" />}
                pod="записа в картоните на клиентите, направени от AI"
                tekst="Кой какво е казал, какво сме обещали и кога е следващата стъпка."
              />
              <Pokazatel
                chislo={<Broyach do={CRM.videaZaOdobrenie} className="pb-chislo e-xl" />}
                pod="видеа пратени на клиенти за одобрение с един клик"
                tekst="Клиентът гледа от телефона, одобрява, видеото излиза само по график."
              />
            </div>
            {/* 22.12.2026: списъкът е в две колони на цял ред; до три карти оставаше половин празна колона. */}
            <ol className="pb-den v2-card mt-5">
              {DENONOSHTIE.map((s, i) => (
                <li key={`${s.chas}-${i}`}>
                  <span className="pb-chas">{s.chas}</span>
                  <span className={`pb-tochka ${s.tip === "zadacha" ? "" : s.tip}`} aria-hidden />
                  <span>{s.kakvo.replaceAll("CRM-а", "CRM\u2011а")}</span>
                </li>
              ))}
            </ol>
            <p className="pb-legenda">
              <span><i className="pb-tochka" aria-hidden /> AI задача</span>
              <span><i className="pb-tochka crm" aria-hidden /> процес в CRM-а</span>
              <span><i className="pb-tochka agent" aria-hidden /> AI асистент</span>
              <span>данни от CRM-а и графика на задачите, {REZ_KAM}</span>
            </p>
          </div>
        </section>

        {/* ── 6. Системите ───────────────────────────────────────────────── */}
        <section id="sistemi" className="v2-section">
          <div className="v2-wrap">
            <Glava
              vid="softuer"
              eyebrow="Системите"
              title={<>Системите, които строим, <span className="v2-grad">вече работят при нас</span></>}
              sub="Първо ги пускаме в нашата фирма, после при клиентите. Числото под всяка е колко е свършила досега."
            />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {SISTEMI_RABOTQT.map((s) => (
                <div key={s.ime} className="v2-card flex flex-col gap-2.5">
                  <h3 className="text-[20px]" style={{ color: "var(--v2-ink)" }}>{s.ime}</h3>
                  <span className="pb-tekst">{s.kakvo}</span>
                  {s.chislo && (
                    <span className="mt-auto pt-2 text-[15px] font-semibold" style={{ color: "var(--v2-cyan)" }}>{s.chislo}</span>
                  )}
                </div>
              ))}
            </div>

            <h3 className="pm-h3 mt-16">Как изглеждат в действие, със звук</h3>
            <p className="pb-tekst mt-2 max-w-[62ch]">
              AI звъни на ново запитване, командният център на фирмата и пълен отчет с глас. Гласовете с AI са обозначени в самото видео.
            </p>
            <div className="pb-red e-ravni mt-7">
              {vDeistvie.map((v) => <VideoKarta key={v.slug} v={v} kade="portfolio" />)}
            </div>
            <p className="mt-6 text-[16.5px]" style={{ color: "var(--v2-muted)" }}>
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
        <section id="3d" className="v2-section pm-meko">
          <div className="v2-wrap">
            <Glava
              vid="sait"
              eyebrow="3D демота · пробвай сам"
              title={<>Влез вътре и разгледай. <span className="v2-grad">Демотата ни в 3D.</span></>}
              sub="Правим ги за конкретни фирми. Тук са анонимни копия с примерни данни, без имената на клиентите. Работят от телефона."
            />
            <div className="pf-3d grid gap-5">
              {DEMOTA_3D.map((d) => (
                <Link
                  key={d.slug}
                  href={d.href}
                  className="v2-card group flex flex-col" style={{ padding: 0 }}
                >
                  <div className="relative aspect-[8/5] w-full overflow-hidden" style={{ background: "var(--pm-soft)" }}>
                    <Image
                      src={d.korica}
                      alt={`${d.ime}: кадър от демото`}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 570px"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-2.5 p-5 sm:p-7">
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <span className="pm-h3">{d.ime}</span>
                      <span className="pb-znachka e-hap">3D · примерни данни</span>
                    </span>
                    <span className="text-[15px] font-semibold leading-snug" style={{ color: "var(--v2-cyan)" }}>За {d.zaKogo}</span>
                    <span className="pb-tekst">{d.kakvo}</span>
                    {d.ai && <span className="pb-izt">🤖 {d.ai}</span>}
                    <span className="mt-auto pt-2"><span className="pm-link">Влез в демото <span aria-hidden className="ml-1.5 transition-transform group-hover:translate-x-1">→</span></span></span>
                  </div>
                </Link>
              ))}
            </div>
            <p className="mt-6 text-[16.5px]" style={{ color: "var(--v2-muted)" }}>
              Искаш такова за твоята фирма?{" "}
              <Link href={BOOKING} className="inline-flex min-h-[44px] items-center text-[var(--v2-cyan)] underline decoration-[var(--v2-cyan)]/40 underline-offset-4">
                {PRIZIV.buton}
              </Link>
              . Показваме го с твоите продукти.
            </p>
          </div>
        </section>

        {/* ── 7. Думите на хората ────────────────────────────────────────── */}
        <section id="dumi" className="v2-section">
          <div className="v2-wrap">
            <Glava
              vid="otziv"
              eyebrow={`Отзиви · ${OTZIVI.length} съобщения + ${dumi.length} момента от срещи`}
              title={<>Какво ни пишат и казват, <span className="v2-grad">дума по дума</span></>}
              sub="Съобщенията са истински скрийншоти, без имената. Цитатите са от записи на срещи: на видеото е Ивайло, човекът е без име и лице, гласът му е променен."
            />
            {/* 22.12.2026: думите се четат като текст; снимката на съобщението е доказателството под тях. */}
            <div className="pm-otzs-grid">
              {OTZIVI.map((o) => (
                <figure key={o.id} className="pm-otzs">
                  <blockquote className="pm-otzs-q">„{o.text}“</blockquote>
                  <Image
                    src={o.snimka.src}
                    width={o.snimka.width}
                    height={o.snimka.height}
                    alt={`Оригиналното съобщение от клиента (${o.kanal})`}
                    loading="lazy"
                    sizes="(max-width: 899px) 92vw, 540px"
                    className="pm-otzs-img"
                  />
                  <figcaption className="pm-otzs-who">
                    <span>{o.etiket}</span>
                    <span className="pm-otzs-kanal">{o.kanal} · {o.data}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
            <div className="pf-dumi mt-5">
              {dumi.map((k) => (
                <Link key={k.id} href={patKlip(k.id)} className="v2-card flex items-center gap-4" style={{ padding: 16 }}>
                  <span className="relative block h-[128px] w-[72px] shrink-0 overflow-hidden rounded-lg" style={{ background: "var(--pm-dark)" }}>
                    <Image src={patKorica(k.id)} alt="" fill loading="lazy" sizes="72px" className="object-cover" />
                    <span aria-hidden className="pb-play absolute bottom-1.5 left-1.5 flex h-7 w-7 items-center justify-center rounded-full pl-0.5 text-[11px]">▶</span>
                  </span>
                  <span className="flex min-w-0 flex-col gap-2">
                    <span className="text-[16px] font-semibold leading-snug" style={{ color: "var(--v2-ink)" }}>„{citat(k)}“</span>
                    <span className="pb-izt">
                      {k.vid === "otziv" ? "⭐ клиент" : "😮 на среща"} · {k.etiket}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
            <p className="mt-6 text-[16.5px]" style={{ color: "var(--v2-muted)" }}>
              Всички {SRESHTI_KLIPOVE.length} клипа от срещите, по групи:{" "}
              <Link href="/otzivi/sreshti" className="text-[var(--v2-cyan)] underline decoration-[var(--v2-cyan)]/40 underline-offset-4">
                отзиви от срещите
              </Link>
              .
            </p>
          </div>
        </section>

        {/* ── 8. Цялата работа ───────────────────────────────────────────── */}
        <section id="rabota" className="v2-section pm-meko">
          <div className="v2-wrap">
            <Glava
              vid="sadarjanie"
              eyebrow={`Работата · ${VIDEA.length} видеа · ${SISTEMI.length} екрана`}
              title={<>Видеата и екраните, <span className="v2-grad">които направихме</span></>}
              sub="Без имената на клиентите, без телефони и лица. Клиповете са съкратени и без звук. AI съдържанието е обозначено в самото видео (EU AI Act, чл. 50), а екраните на системите са с демо данни."
            />
            <PortfolioGrid videa={VIDEA} sistemi={SISTEMI} />
          </div>
        </section>

        {/* ── 9. Как броим ───────────────────────────────────────────────── */}
        <section id="kak-broim" className="v2-section" style={{ paddingBottom: 0 }}>
          <div className="v2-wrap">
            <div className="v2-card">
              <Glava3D vid="smetka" className="is-tesen">
                <h2 className="pm-h3">Как броим</h2>
              </Glava3D>
              <ul className="mt-5 grid gap-x-10 gap-y-4 text-[15px] leading-relaxed md:grid-cols-2" style={{ color: "var(--v2-muted)" }}>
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
        <section id="krai" className="v2-section">
          <div className="v2-wrap">
            <div className="pm-tamno pb-panel">
              <Glava3D vid="sreshta" ton="noshtno" className="is-krai">
                <p className="v2-eyebrow">Следващата стъпка</p>
                <h2 className="v2-title-plain">Искаш същите числа в твоята фирма?</h2>
                <p className="v2-sub">
                  60 минути, безплатно. Показваме ти на живо какво от работата във фирмата ти могат да поемат AI агентите, видеата и рекламите, и какво пробно видео можем да направим от материала, който вече имаш.
                </p>
                <Link href={BOOKING} className="v2-btn v2-btn-primary is-lg">
                  {PRIZIV.buton} <span className="v2-arrow max-sm:hidden" aria-hidden>→</span>
                </Link>
                <p className="text-[16px]" style={{ color: "var(--v2-muted)" }}>{PRIZIV.obeshtanie}</p>
                <p className="text-[14.5px]" style={{ color: "var(--v2-faint)" }}>
                  Резултатите зависят от фирмата и от работата с нас. Не обещаваме числа, показваме какво вече сме направили.
                </p>
              </Glava3D>
            </div>
          </div>
        </section>
      </main>
      <LepkavButon href={BOOKING} skriiNad="krai" />
      <FooterV2 light />
    </div>
  );
}
