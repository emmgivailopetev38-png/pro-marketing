/* /targovci — за търговците на свободна практика (12.11.2026).
   Ивайло: „лендинг специално за търговци, които обикалят на живо и търгуват в
   Пловдив или по телефона… 10 % на нашите услуги… какво ще получи… общо, да го
   пращаме и на други“. Линкът се праща лично (Viber), затова страницата НЕ е в
   търсачките и в картата на сайта. Данните: lib/site/targovci.ts.
   17.12.2026: продаваме стартовия пакет (от 1 500 € без ДДС) и „след това“.
   20.12.2026: Ивайло: „на обявата… добави кои са ни потенциалните клиенти…
   бизнеси, които вече сме работили… всичко за бизнеса, където питат всички…
   всички неща, които са ме питали, ги служи като готови отговори“. Затова:
   „Кои са твоите клиенти“ (lib/site/targovci-klienti.ts), казусите с проверени
   числа (lib/site/rezultati.ts) и „Всичко за работата“ с търсене
   (lib/site/targovci-vaprosi.ts + готовите отговори от lib/partnyor/otgovori.ts). */

import "../v2/v2-design.css";
import type { Metadata } from "next";
import dynamic from "next/dynamic";
import Link from "next/link";

import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { DovolniKlientiV3 } from "@/components/landing/v2/DovolniKlientiV3";
import { Baza } from "@/components/targovci/Baza";
import { Kalkulator } from "@/components/targovci/Kalkulator";
import { CRM, KAZUSI, REKLAMI, REZ_KAM, bgChislo, type Iztochnik } from "@/lib/site/rezultati";
import { KLIENTI_BRANSHOVE, broiPoVid, type KlientBransh } from "@/lib/site/targovci-klienti";
import { KAT_KLIENT, KAT_TI, VAPROSI_KLIENT, VAPROSI_TI } from "@/lib/site/targovci-vaprosi";
import { IVAILO_KONTAKT } from "@/lib/site/kontakt";
import {
  ANALIZ,
  MIN_CENA,
  POLUCHAVASH,
  STAPKI,
  START,
  TARGOVCI_TEL_DISPLAY,
  TARGOVCI_VIBER,
  USLUGI,
  evro,
  komisiona,
} from "@/lib/site/targovci";

const FooterV2 = dynamic(() => import("@/components/landing/v2/FooterV2").then((m) => ({ default: m.FooterV2 })));

export const metadata: Metadata = {
  title: "Търговци · 10 % от всяка сделка",
  description:
    "За търговци, които обикалят фирми на живо или по телефона: продаваш стартовия пакет за AI автоматизация на бизнеса и получаваш 10 % от всяка сделка, без таван.",
  alternates: { canonical: "/targovci" },
  robots: { index: false, follow: false },
  openGraph: {
    title: "Продавай AI услуги: 10 % от всяка сделка",
    description: "Какво продаваш, колко печелиш и какво получаваш от нас. Без такса, без минимум.",
    locale: "bg_BG",
    type: "website",
    // Без своя картинка Viber взимаше първата снимка от страницата — отзив на клиент (12.11.2026).
    images: [{ url: "/targovci/og.jpg", width: 1200, height: 630, alt: "Продавай AI услуги: 10 % от всяка сделка" }],
  },
};

const Sekcia = ({ id, eyebrow, title, sub, children }: { id: string; eyebrow: string; title: React.ReactNode; sub?: string; children: React.ReactNode }) => (
  <section id={id} className="v2-section" style={{ paddingBlock: "clamp(40px, 6vw, 80px)" }}>
    <div className="v2-wrap">
      <div className="v2-head" style={{ marginBottom: "clamp(22px, 3.5vw, 36px)" }}>
        <p className="v2-eyebrow">{eyebrow}</p>
        <h2 className="v2-title-plain">{title}</h2>
        {sub && (
          <p className="max-w-[62ch] text-[15px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>
            {sub}
          </p>
        )}
      </div>
      {children}
    </div>
  </section>
);

function Prizivi({ center = false }: { center?: boolean }) {
  return (
    <div className={`flex flex-wrap gap-3 ${center ? "justify-center" : ""}`}>
      <a href={TARGOVCI_VIBER} className="v2-btn v2-btn-primary">
        Пиши ни „ДА“ във Viber
      </a>
      <a href={TARGOVCI_VIBER} className="v2-btn">
        Viber · {TARGOVCI_TEL_DISPLAY}
      </a>
    </div>
  );
}

const ZNAK: Record<KlientBransh["nie"], { tekst: string; cvyat: string }> = {
  klient: { tekst: "✅ Имаме клиенти от бранша", cvyat: "var(--v2-mint)" },
  demo: { tekst: "🎁 Правили сме демо", cvyat: "var(--v2-cyan-2)" },
  podhodyasht: { tekst: "💡 Подходящ бранш", cvyat: "var(--v2-violet-2)" },
};

const OT_TEKST: Record<Iztochnik, string> = {
  nashi: "наши данни",
  klient: "по думите на клиента",
  skriinshot: "от негов скрийншот",
};

const PAKET_IME: Record<KlientBransh["paket"], string> = {
  start: USLUGI.find((u) => u.id === "start")?.kratko ?? "AI автоматизация",
  marketing: USLUGI.find((u) => u.id === "marketing")?.kratko ?? "Маркетинг с AI",
};

const NAV: [string, string][] = [
  ["#za-kogo", "👥 Кои са клиентите"],
  ["#uslugi", "📦 Какво продаваш"],
  ["#kalkulator", "💶 Колко печелиш"],
  ["#klienti", "✅ Доказателствата"],
  ["#vaprosi", "❓ Всички въпроси"],
];

export default function TargovciPage() {
  const broi = broiPoVid();
  return (
    <div data-v2 className="v2-scope" style={{ background: "var(--v2-void)", minHeight: "100vh" }}>
      <NavbarV2 tel={IVAILO_KONTAKT} />
      <main data-v2 style={{ paddingTop: 90 }}>
        {/* Героят */}
        <section className="v2-section" style={{ paddingBlock: "clamp(40px, 7vw, 88px)" }}>
          <div className="v2-wrap">
            <p className="v2-eyebrow">За търговци · Пловдив и цяла България</p>
            <h1 className="v2-title mt-3" style={{ fontSize: "clamp(2rem, 5.8vw, 3.8rem)", lineHeight: 1.05 }}>
              Ти намираш фирмата. <span className="v2-grad">Ние правим AI системата.</span> Ти взимаш 10 %.
            </h1>
            <p className="mt-5 max-w-[62ch] text-[17px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>
              Обикаляш фирми на живо или звъниш по телефона. Продаваш им стартовия пакет: за 2 месеца правим системата на
              фирмата, слагаме AI на компютрите и обучаваме екипа. Цената е от {evro(MIN_CENA)} без ДДС. Ти получаваш 10 % от всяка
              сделка, без таван и без такса за теб.
            </p>
            <div className="mt-8">
              <Prizivi />
            </div>
            <nav aria-label="Към раздела" className="mt-6 flex flex-wrap gap-2">
              {NAV.map(([href, ime]) => (
                <a
                  key={href}
                  href={href}
                  className="rounded-full border border-[var(--v2-line)] px-3.5 py-1.5 text-[13.5px] font-semibold text-[var(--v2-muted)] transition-colors hover:border-[var(--v2-cyan-2)] hover:text-[var(--v2-ink)]"
                >
                  {ime}
                </a>
              ))}
            </nav>
            <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                ["10 %", "от всяка сделка · от 5-ата 12 %"],
                [evro(komisiona(MIN_CENA)), "от един стартов пакет"],
                [evro(komisiona(START.niva?.at(-1)?.suma ?? MIN_CENA)), `от един пакет за ${evro(START.niva?.at(-1)?.suma ?? MIN_CENA)}`],
                ["0 €", "за да започнеш, никакви такси"],
              ].map(([s, t]) => (
                <div key={t} className="v2-card flex flex-col gap-1 p-5">
                  <span className="v2-grad text-[clamp(1.8rem,4.2vw,2.8rem)] font-extrabold leading-none tracking-tight">{s}</span>
                  <span className="text-[14px] font-semibold leading-snug" style={{ color: "var(--v2-ink)" }}>
                    {t}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Афилиейт програмата (22.12.2026) */}
        <div className="v2-wrap">
          <div className="v2-card v2-glow is-always flex flex-wrap items-center justify-between gap-4 p-5" style={{ transform: "none" }}>
            <p className="min-w-0 flex-1 basis-[260px] text-[16.5px] font-bold leading-snug text-[var(--v2-ink)]">
              🤝 Афилиейт програма: запиши клиент или пусни своя линк, 10 % от всяка сделка
            </p>
            <Link href="/afiliat" className="v2-btn v2-btn-primary">
              Към програмата
            </Link>
          </div>
        </div>

        {/* Кои са твоите клиенти */}
        <Sekcia
          id="za-kogo"
          eyebrow="Кои са твоите клиенти"
          title={
            <>
              {KLIENTI_BRANSHOVE.length} бранша, на които да отидеш. <span className="v2-grad">В {broi.klient} от тях вече имаме клиенти.</span>
            </>
          }
          sub="Всяка малка и средна фирма, която губи часове в една и съща работа, пропуска обаждания или няма време за маркетинг. До всеки бранш пише какво ги боли и какво да им предложиш. Където има демо, го отваряш на телефона пред собственика."
        >
          <div className="mb-5 flex flex-wrap gap-2">
            {(Object.keys(ZNAK) as KlientBransh["nie"][]).map((k) => (
              <span
                key={k}
                className="rounded-full border border-[var(--v2-line)] px-3 py-1 text-[13px] font-semibold"
                style={{ color: ZNAK[k].cvyat }}
              >
                {ZNAK[k].tekst} · {broi[k]}
              </span>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {KLIENTI_BRANSHOVE.map((b) => (
              <article key={b.id} className="v2-card flex min-w-0 flex-col gap-2.5 p-5" style={{ transform: "none" }}>
                <div className="flex items-start gap-3">
                  <span aria-hidden className="text-[28px] leading-none">
                    {b.emoji}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[16.5px] font-bold leading-snug text-[var(--v2-ink)]">{b.ime}</h3>
                    <p className="v2-mono mt-1 text-[10.5px] uppercase tracking-[0.14em]" style={{ color: ZNAK[b.nie].cvyat }}>
                      {ZNAK[b.nie].tekst}
                    </p>
                  </div>
                </div>
                <p className="text-[13px] leading-snug text-[var(--v2-faint)]">{b.primeri}</p>
                <p className="text-[14px] leading-relaxed text-[var(--v2-muted)]">
                  <span className="font-semibold text-[var(--v2-ink)]">Боли ги: </span>
                  {b.boli}
                </p>
                <p className="text-[14px] font-semibold leading-relaxed" style={{ color: "var(--v2-mint)" }}>
                  → {b.predlagash}
                </p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[var(--v2-line)] pt-3">
                  <span className="v2-mono text-[11px] uppercase tracking-[0.12em] text-[var(--v2-faint)]">
                    {PAKET_IME[b.paket]} · от {evro(MIN_CENA)}
                  </span>
                  {b.demo ? (
                    <Link href={b.demo} className="text-[13.5px] font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4">
                      Отвори демото ↗
                    </Link>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </Sekcia>

        {/* Какво продаваш */}
        <Sekcia
          id="uslugi"
          eyebrow="Какво продаваш"
          title={
            <>
              Един пакет, който всяка фирма разбира. <span className="v2-grad">И какво идва после.</span>
            </>
          }
          sub="Цените са без ДДС, така ги казваме на фирмите. Нагоре ги вдигаш ти. Под 1 500 € не продаваме. До всяка цена е колко получаваш ти."
        >
          <div className="grid gap-5 md:grid-cols-2">
            {USLUGI.map((u) => (
              <article key={u.id} className="v2-card flex min-w-0 flex-col gap-3 p-5">
                <h3 className="text-lg font-bold text-[var(--v2-ink)]" style={{ fontFamily: "var(--v2-font-display)" }}>
                  {u.ime}
                </h3>
                <p className="text-[14.5px] leading-relaxed text-[var(--v2-muted)]">{u.kakvo}</p>
                <p className="text-[13px] leading-snug text-[var(--v2-faint)]">За кого: {u.zaKogo}</p>
                {u.srok || u.plashtane ? (
                  <p className="text-[13.5px] leading-snug text-[var(--v2-muted)]">
                    {[u.srok ? `Срок: ${u.srok}` : null, u.plashtane ? `Плащане: ${u.plashtane}` : null].filter(Boolean).join(" · ")}
                  </p>
                ) : null}
                <div className="mt-auto flex flex-col gap-2 border-t border-[var(--v2-line)] pt-3">
                  {(u.niva ?? [{ suma: u.cena, koga: u.primer ? "по оферта" : "" }]).map((n) => (
                    <div key={n.suma}>
                      <p className="v2-mono text-[11px] uppercase tracking-[0.12em] text-[var(--v2-faint)]">
                        {u.ot && !u.niva ? "от " : ""}
                        {evro(n.suma)}
                        {n.koga ? ` · ${n.koga}` : ""}
                      </p>
                      <p className="text-[16px] font-extrabold" style={{ color: "var(--v2-mint)" }}>
                        твоите {u.ot && !u.niva ? "от " : ""}{evro(komisiona(n.suma))}
                      </p>
                    </div>
                  ))}
                  {u.sledTova ? (
                    <p className="text-[13px] leading-snug text-[var(--v2-faint)]">
                      После: {u.sledTova} Твоите {evro(komisiona(u.mesechno))} на месец от поддръжката.
                    </p>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </Sekcia>

        {/* Калкулаторът */}
        <Sekcia
          id="kalkulator"
          eyebrow="Колко печелиш"
          title={
            <>
              Сметни си сам. <span className="v2-grad">Натисни + и −.</span>
            </>
          }
          sub="Еднократните комисионни идват с всяка нова сделка. Месечните се трупат: от всеки клиент взимаш 10 % от поддръжката, докато плаща."
        >
          <Kalkulator />
        </Sekcia>

        {/* Как работи */}
        <Sekcia id="kak" eyebrow="Как работи" title="Пет стъпки: от вратата на фирмата до парите ти">
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {STAPKI.map((s, i) => (
              <li key={s.zaglavie} className="v2-card flex flex-col gap-2 p-5">
                <span className="v2-mono text-[12px] text-[var(--v2-cyan-2)]">0{i + 1}</span>
                <p className="text-[15.5px] font-bold leading-snug text-[var(--v2-ink)]">{s.zaglavie}</p>
                <p className="text-[14px] leading-relaxed text-[var(--v2-muted)]">{s.tekst}</p>
              </li>
            ))}
          </ol>
        </Sekcia>

        {/* Анализът */}
        <Sekcia
          id="analiz"
          eyebrow="Анализът за 10 минути"
          title={
            <>
              Шест въпроса. <span className="v2-grad">И знаеш какво да му предложиш.</span>
            </>
          }
          sub="Питаш собственика, слушаш отговора и записваш. Чуеш ли знака, вече знаеш какво да автоматизираме първо."
        >
          <div className="grid gap-4 md:grid-cols-2">
            {ANALIZ.map((a, i) => (
              <div key={a.pitai} className="v2-card flex flex-col gap-2 p-5">
                <p className="text-[15.5px] font-bold leading-snug text-[var(--v2-ink)]">
                  <span className="v2-mono mr-2 text-[12px] text-[var(--v2-cyan-2)]">{i + 1}.</span>„{a.pitai}“
                </p>
                <p className="text-[14px] leading-relaxed text-[var(--v2-muted)]">Знакът: {a.znak}</p>
                <p className="text-[14.5px] font-semibold" style={{ color: "var(--v2-mint)" }}>
                  → {a.predlagash}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-5 text-[14.5px] leading-relaxed text-[var(--v2-muted)]">
            Искаш да му покажеш как изглежда? Отвори на телефона{" "}
            <Link href="/demo" className="font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4">
              демото за неговия бранш
            </Link>{" "}
            или{" "}
            <Link href="/uspehi" className="font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4">
              видеата с истински резултати
            </Link>
            .
          </p>
        </Sekcia>

        {/* Направено при клиенти: казусите с проверени числа (lib/site/rezultati.ts) */}
        <Sekcia
          id="klienti"
          eyebrow="Доволни клиенти · истински резултати"
          title={
            <>
              Фирми, с които вече работим. <span className="v2-grad">И какво стана при тях.</span>
            </>
          }
          sub={`Всяко число е проверено, с източник до него: наши данни или думите на клиента. Към ${REZ_KAM}.`}
        >
          <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              [bgChislo(CRM.klienti), "фирми и хора станаха наши клиенти", "CRM"],
              [bgChislo(CRM.sreshti), "проведени срещи от 21 август", "CRM · календарът"],
              [bgChislo(REKLAMI.zapitvania), "запитвания от рекламите, които пуснахме", "Meta"],
              [bgChislo(CRM.avtoObazhdania), "обаждания, направени от AI гласовия агент", "CRM"],
            ].map(([s, t2, iz]) => (
              <div key={t2} className="v2-card flex flex-col gap-1 p-4" style={{ transform: "none" }}>
                <span className="v2-grad text-[clamp(1.6rem,3.6vw,2.3rem)] font-extrabold leading-none tracking-tight">{s}</span>
                <span className="text-[13.5px] font-semibold leading-snug text-[var(--v2-ink)]">{t2}</span>
                <span className="v2-mono mt-auto pt-1 text-[10.5px] uppercase tracking-[0.14em] text-[var(--v2-faint)]">{iz}</span>
              </div>
            ))}
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            {KAZUSI.map((z) => (
              <article key={z.id} className="v2-card flex min-w-0 flex-col gap-3 p-5 sm:p-6" style={{ transform: "none" }}>
                <p className="v2-mono text-[11px] uppercase tracking-[0.16em]" style={{ color: "var(--v2-cyan-2)" }}>
                  {z.koi}
                </p>
                <p className="text-[14px] leading-relaxed text-[var(--v2-muted)]">
                  <span className="font-semibold text-[var(--v2-faint)]">Преди: </span>
                  {z.problem}
                </p>
                <p className="text-[14.5px] leading-relaxed text-[var(--v2-ink)]">
                  <span className="font-semibold text-[var(--v2-faint)]">Построихме: </span>
                  {z.napravihme}
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {z.rezultati.map((r) => (
                    <div key={r.tekst} className="flex flex-col gap-1 rounded-xl p-3" style={{ background: "var(--v2-glass-2)", border: "1px solid var(--v2-line)" }}>
                      <span className="v2-grad text-[clamp(1.1rem,2.6vw,1.45rem)] font-extrabold leading-tight">{r.chislo}</span>
                      <span className="text-[12.5px] leading-snug text-[var(--v2-ink)]">{r.tekst}</span>
                      <span className="v2-mono mt-auto pt-1 text-[10px] uppercase tracking-[0.12em] text-[var(--v2-faint)]">{OT_TEKST[r.ot]}</span>
                    </div>
                  ))}
                </div>
                {z.otziv ? (
                  <Link href={`/otzivi#${z.otziv}`} className="mt-auto text-[13.5px] font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4">
                    Видео отзивът на клиента ↗
                  </Link>
                ) : null}
              </article>
            ))}
          </div>
          <p className="mt-5 text-[14.5px] leading-relaxed text-[var(--v2-muted)]">
            Всички резултати на едно място:{" "}
            <Link href="/portfolio" className="font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4">
              портфолиото
            </Link>{" "}
            и{" "}
            <Link href="/otzivi" className="font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4">
              видео отзивите
            </Link>
            . Пращаш ги на собственика, когато пита „имате ли резултати“.
          </p>
        </Sekcia>

        <DovolniKlientiV3 />

        {/* Какво получаваш */}
        <Sekcia
          id="poluchavash"
          eyebrow="Какво получаваш"
          title={
            <>
              Ти не си сам на терена. <span className="v2-grad">Целият ни екип е зад теб.</span>
            </>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {POLUCHAVASH.map((p) => (
              <div key={p.zaglavie} className="v2-card flex flex-col gap-2 p-5">
                <p className="text-[16px] font-bold text-[var(--v2-ink)]">{p.zaglavie}</p>
                <p className="text-[14px] leading-relaxed text-[var(--v2-muted)]">{p.tekst}</p>
              </div>
            ))}
          </div>
        </Sekcia>

        {/* Всичко за работата: истинските въпроси + готовите отговори */}
        <Sekcia
          id="vaprosi"
          eyebrow="Всичко за работата"
          title={
            <>
              Каквото питат търговците ни. <span className="v2-grad">С отговора на Ивайло.</span>
            </>
          }
          sub="„Ти питаш“ са истинските въпроси на търговците и екипа ни, с отговорите. „Клиентът пита“ са готовите отговори за фирмите: копираш и пращаш във Viber."
        >
          <Baza ti={VAPROSI_TI} klient={VAPROSI_KLIENT} katTi={KAT_TI} katKlient={KAT_KLIENT} />
        </Sekcia>

        {/* Призивът */}
        <section className="v2-section" style={{ paddingBlock: "clamp(48px, 8vw, 104px)" }}>
          <div className="v2-wrap">
            <div className="v2-card v2-glow is-always mx-auto flex max-w-[820px] flex-col items-center gap-5 p-8 text-center sm:p-12">
              <h2 className="v2-title-plain">
                Искаш ли да работим заедно? <span className="v2-grad">Пиши ни „ДА“.</span>
              </h2>
              <p className="max-w-[56ch] text-[16px] leading-relaxed text-[var(--v2-muted)]">
                Пиши ни във Viber на {TARGOVCI_TEL_DISPLAY}. Пращаме ти материалите и демотата и тръгваш към първата фирма.
              </p>
              <Prizivi center />
              <p className="v2-mono mt-2 text-[11px] text-[var(--v2-faint)]">ProMarketing · Ивайло Петев · 🌐 petevai.com · promarketing.pw</p>
            </div>
          </div>
        </section>
      </main>
      <FooterV2 tel={IVAILO_KONTAKT} />
    </div>
  );
}
