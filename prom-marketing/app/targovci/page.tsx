/* /targovci — за търговците на свободна практика (12.11.2026).
   Ивайло: „лендинг специално за търговци, които обикалят на живо и търгуват в
   Пловдив или по телефона… 10 % на нашите услуги… какво ще получи… общо, да го
   пращаме и на други“. Линкът се праща лично (Viber), затова страницата НЕ е в
   търсачките и в картата на сайта. Данните: lib/site/targovci.ts.
   17.12.2026: продаваме стартовия пакет (от 1 500 € без ДДС) и „след това“.
   24.12.2026: минимумът е 2 500 € без ДДС, а „Маркетинг с AI“ е инсталация от
   2 500 € и такса 1 800 € на месец (Ивайло).
   20.12.2026: Ивайло: „на обявата… добави кои са ни потенциалните клиенти…
   бизнеси, които вече сме работили… всичко за бизнеса, където питат всички…
   всички неща, които са ме питали, ги служи като готови отговори“. Затова:
   „Кои са твоите клиенти“ (lib/site/targovci-klienti.ts), казусите с проверени
   числа (lib/site/rezultati.ts) и „Всичко за работата“ с търсене
   (lib/site/targovci-vaprosi.ts + готовите отговори от lib/partnyor/otgovori.ts). */

import { Glava3D } from "@/components/scena3d/Glava3D";
import { PM_KLAS } from "@/app/v2/pm";
import type { Metadata } from "next";
import dynamic from "next/dynamic";
import type { Vid3D } from "@/components/scena3d/Scena3D";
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
  TAKSA_MARKETING,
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

/** Дълги списъци само с текст: на телефон макетът остава при заглавието. */
const DALGI = new Set<Vid3D>(["klienti", "softuer", "vapros"]);

const Sekcia = ({ id, vid, eyebrow, title, sub, fon = "", children }: { id: string; vid: Vid3D; fon?: string; eyebrow: string; title: React.ReactNode; sub?: string; children: React.ReactNode }) => (
  <section id={id} className={`v2-section ${fon}`}>
    <div className="v2-wrap">
      <Glava3D vid={vid} className={DALGI.has(vid) ? "is-gore" : undefined}>
        <div className="v2-head">
          <p className="v2-eyebrow">{eyebrow}</p>
          <h2 className="v2-title-plain">{title}</h2>
          {sub && <p className="v2-sub">{sub}</p>}
        </div>
      </Glava3D>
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
    <div data-v2 className={`${PM_KLAS} pb`}>
      <NavbarV2 tel={IVAILO_KONTAKT} light />
      <main data-v2>
        {/* Героят */}
        <section className="v2-section pm-meko pb-geroy">
          <div className="v2-wrap">
            <Glava3D vid="partnyor" className="is-geroy">
              <p className="v2-eyebrow">За търговци · Пловдив и цяла България</p>
              <h1 className="pm-hero-h1">
                Ти намираш фирмата. <span className="v2-grad">Ние правим AI системата.</span> Ти взимаш 10 %.
              </h1>
              <p className="pm-hero-sub">
                Обикаляш фирми на живо или звъниш по телефона. Продаваш им стартовия пакет: за 2 месеца правим системата на
                фирмата, слагаме AI на компютрите и обучаваме екипа. Цената е от {evro(MIN_CENA)} без ДДС. Ти получаваш 10 % от всяка
                сделка, без таван и без такса за теб.
              </p>
              <div className="mt-8">
                <Prizivi />
              </div>
            </Glava3D>
            <nav aria-label="Към раздела" className="pb-hapove mt-6">
              {NAV.map(([href, ime]) => (
                <a
                  key={href}
                  href={href}
                  className="pb-hap"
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
                <div key={t} className="v2-card flex flex-col gap-2">
                  <span className="pb-chislo e-l whitespace-nowrap">{s}</span>
                  <span className="pb-pod">
                    {t.replace(/(\d) (?=[\d€%])/g, "$1\u00a0").replace("5-ата", "5\u2011ата")}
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
          vid="klienti"
          eyebrow="Кои са твоите клиенти"
          title={
            <>
              {KLIENTI_BRANSHOVE.length} бранша, на които да отидеш. <span className="v2-grad">В {broi.klient} от тях вече имаме клиенти.</span>
            </>
          }
          sub="Всяка малка и средна фирма, която губи часове в една и съща работа, пропуска обаждания или няма време за маркетинг. До всеки бранш пише какво ги боли и какво да им предложиш. Където има демо, го отваряш на телефона пред собственика."
        >
          <div className="pb-hapove mb-6">
            {(Object.keys(ZNAK) as KlientBransh["nie"][]).map((k) => (
              <span
                key={k}
                className="pb-hap e-stat"
              >
                {ZNAK[k].tekst} · {broi[k]}
              </span>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {KLIENTI_BRANSHOVE.map((b) => (
              <article key={b.id} className="v2-card flex min-w-0 flex-col gap-2.5" style={{ transform: "none" }}>
                <div className="flex items-start gap-3">
                  <span aria-hidden className="text-[28px] leading-none">
                    {b.emoji}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[18px] font-bold leading-snug text-[var(--v2-ink)]">{b.ime}</h3>
                    <p className="mt-1 text-[14px] font-semibold leading-snug" style={{ color: ZNAK[b.nie].cvyat }}>
                      {ZNAK[b.nie].tekst}
                    </p>
                  </div>
                </div>
                <p className="text-[14.5px] leading-snug text-[var(--v2-faint)]">{b.primeri}</p>
                <p className="text-[16px] leading-relaxed text-[var(--v2-muted)]">
                  <span className="font-semibold text-[var(--v2-ink)]">Боли ги: </span>
                  {b.boli}
                </p>
                <p className="text-[16px] font-semibold leading-relaxed" style={{ color: "var(--v2-mint)" }}>
                  → {b.predlagash}
                </p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[var(--v2-line)] pt-3">
                  <span className="text-[14px] text-[var(--v2-faint)]">
                    {PAKET_IME[b.paket]} · от {evro(MIN_CENA)}
                    {b.paket === "marketing" ? ` и ${evro(TAKSA_MARKETING)} на месец` : ""}
                  </span>
                  {b.demo ? (
                    <Link href={b.demo} className="pm-link">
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
          vid="softuer"
          fon="pm-meko"
          eyebrow="Какво продаваш"
          title={
            <>
              Един пакет, който всяка фирма разбира. <span className="v2-grad">И какво идва после.</span>
            </>
          }
          sub={`Цените са без ДДС, така ги казваме на фирмите. Точната цена я дава екипът в офертата. Под ${evro(MIN_CENA).replaceAll(" ", "\u00a0")} не продаваме. До всяка цена е колко получаваш ти.`}
        >
          <div className="pb-dve">
            {USLUGI.map((u) => (
              <article key={u.id} className="v2-card flex min-w-0 flex-col gap-3">
                <h3 className="pm-h3">
                  {u.ime.replaceAll(" · ", "\u00a0· ")}
                </h3>
                <p className="text-[16px] leading-relaxed text-[var(--v2-muted)]">{u.kakvo}</p>
                <p className="text-[14.5px] leading-snug text-[var(--v2-faint)]">За кого: {u.zaKogo}</p>
                {u.srok || u.plashtane ? (
                  <p className="text-[15px] leading-snug text-[var(--v2-muted)]">
                    {[u.srok ? `Срок: ${u.srok}` : null, u.plashtane ? `Плащане: ${u.plashtane}` : null].filter(Boolean).join(" · ").replace(/(\d) %/g, "$1\u00a0%")}
                  </p>
                ) : null}
                <div className="mt-auto flex flex-col gap-2 border-t border-[var(--v2-line)] pt-3">
                  {(u.niva ?? [{ suma: u.cena, koga: u.primer ? "по оферта" : "" }]).map((n) => (
                    <div key={n.suma}>
                      <p className="text-[14px] text-[var(--v2-faint)]">
                        {u.ot && !u.niva ? "от " : ""}
                        {evro(n.suma)}
                        {n.koga ? ` · ${n.koga}` : ""}
                      </p>
                      <p className="text-[20px] font-extrabold" style={{ color: "var(--v2-mint)" }}>
                        твоите {u.ot && !u.niva ? "от " : ""}{evro(komisiona(n.suma))}
                      </p>
                    </div>
                  ))}
                  {u.mesechnoKakvo ? (
                    <div>
                      <p className="text-[14px] text-[var(--v2-faint)]">
                        и {evro(u.mesechno)} на месец · {u.mesechnoKakvo}
                      </p>
                      <p className="text-[20px] font-extrabold" style={{ color: "var(--v2-mint)" }}>
                        твоите {evro(komisiona(u.mesechno))} на месец
                      </p>
                    </div>
                  ) : null}
                  {u.sledTova ? (
                    <p className="text-[14.5px] leading-snug text-[var(--v2-faint)]">
                      После: {u.sledTova}
                      {u.mesechnoKakvo ? "" : ` Твоите ${evro(komisiona(u.mesechno))} на месец от поддръжката.`}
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
          vid="smetka"
          eyebrow="Колко печелиш"
          title={
            <>
              Сметни си сам. <span className="v2-grad">Натисни + и −.</span>
            </>
          }
          sub="Еднократните комисионни идват с всяка нова сделка. Месечните се трупат: от всеки клиент взимаш 10 % от поддръжката или от таксата за маркетинга, докато плаща."
        >
          <Kalkulator />
        </Sekcia>

        {/* Как работи */}
        <Sekcia id="kak" vid="crm" fon="pm-meko" eyebrow="Как работи" title="Пет стъпки: от вратата на фирмата до парите ти">
          <ol className="pb-stapki">
            {STAPKI.map((s, i) => (
              <li key={s.zaglavie} className="v2-card flex flex-col gap-2">
                <span className="pb-chislo e-m">0{i + 1}</span>
                <p className="text-[17px] font-bold leading-snug text-[var(--v2-ink)]">{s.zaglavie}</p>
                <p className="text-[16px] leading-relaxed text-[var(--v2-muted)]">{s.tekst}</p>
              </li>
            ))}
          </ol>
        </Sekcia>

        {/* Анализът */}
        <Sekcia
          id="analiz"
          vid="spisak"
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
              <div key={a.pitai} className="v2-card flex flex-col gap-2">
                <p className="text-[17px] font-bold leading-snug text-[var(--v2-ink)]">
                  <span className="mr-2 text-[var(--v2-cyan-2)]">{i + 1}.</span>„{a.pitai}“
                </p>
                <p className="text-[16px] leading-relaxed text-[var(--v2-muted)]">Знакът: {a.znak}</p>
                <p className="text-[16px] font-semibold" style={{ color: "var(--v2-mint)" }}>
                  → {a.predlagash}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-5 text-[16px] leading-relaxed text-[var(--v2-muted)]">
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
          vid="uspeh"
          fon="pm-meko"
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
              <div key={t2} className="v2-card flex flex-col gap-2">
                <span className="pb-chislo e-l">{s}</span>
                <span className="pb-pod">{t2}</span>
                <span className="pb-izt mt-auto pt-1">{iz}</span>
              </div>
            ))}
          </div>
          <div className="pb-dve">
            {KAZUSI.map((z) => (
              <article key={z.id} className="v2-card flex min-w-0 flex-col gap-3" style={{ transform: "none" }}>
                <h3 className="text-[clamp(20px,1vw+14px,25px)] leading-tight text-[var(--v2-ink)]">{z.koi}</h3>
                <p className="text-[16px] leading-relaxed text-[var(--v2-muted)]">
                  <span className="font-semibold text-[var(--v2-faint)]">Преди: </span>
                  {z.problem}
                </p>
                <p className="text-[16px] leading-relaxed text-[var(--v2-ink)]">
                  <span className="font-semibold text-[var(--v2-faint)]">Построихме: </span>
                  {z.napravihme}
                </p>
                <div className={`mt-auto grid grid-cols-2 gap-3 ${z.id === "promarketing" ? "lg:grid-cols-4" : ""}`}>
                  {z.rezultati.map((r) => (
                    <div key={r.tekst} className="pb-vutre flex min-w-0 flex-col gap-1.5">
                      <span className={`pb-chislo ${r.chislo.length > 9 ? "e-s" : "e-m"}`}>{r.chislo}</span>
                      <span className="text-[15px] leading-snug text-[var(--v2-ink)]">{r.tekst}</span>
                      <span className="pb-izt mt-auto pt-1">{OT_TEKST[r.ot]}</span>
                    </div>
                  ))}
                </div>
                {z.otziv ? (
                  <Link href={`/otzivi#${z.otziv}`} className="pm-link mt-auto self-start">
                    Видео отзивът на клиента ↗
                  </Link>
                ) : null}
              </article>
            ))}
          </div>
          <p className="mt-5 text-[16px] leading-relaxed text-[var(--v2-muted)]">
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
          vid="narachnik"
          fon="pm-meko"
          eyebrow="Какво получаваш"
          title={
            <>
              Ти не си сам на терена. <span className="v2-grad">Целият ни екип е зад теб.</span>
            </>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {POLUCHAVASH.map((p) => (
              <div key={p.zaglavie} className="v2-card flex flex-col gap-2">
                <p className="text-[16px] font-bold text-[var(--v2-ink)]">{p.zaglavie}</p>
                <p className="text-[16px] leading-relaxed text-[var(--v2-muted)]">{p.tekst}</p>
              </div>
            ))}
          </div>
        </Sekcia>

        {/* Всичко за работата: истинските въпроси + готовите отговори */}
        <Sekcia
          id="vaprosi"
          vid="vapros"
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
        <section className="v2-section">
          <div className="v2-wrap">
            <div className="pm-tamno pb-panel e-centar">
              <Glava3D vid="sreshta" ton="noshtno" className="is-krai">
                <h2 className="v2-title-plain">
                  Искаш ли да работим заедно? <span className="v2-grad">Пиши ни „ДА“.</span>
                </h2>
                <p className="v2-sub">
                  Пиши ни във Viber на <span className="whitespace-nowrap">{TARGOVCI_TEL_DISPLAY}</span>. Пращаме ти материалите и демотата и тръгваш към първата фирма.
                </p>
                <Prizivi center />
                <p className="pb-izt mt-2">ProMarketing · Ивайло Петев · 🌐 petevai.com · promarketing.pw</p>
              </Glava3D>
            </div>
          </div>
        </section>
      </main>
      <FooterV2 tel={IVAILO_KONTAKT} light />
    </div>
  );
}
