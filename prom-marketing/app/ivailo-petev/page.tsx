import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import "@/app/v2/v2-design.css";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { JsonLd } from "@/components/seo/JsonLd";
import { graph, webPageSchema } from "@/lib/seo/schema";
import { GUIDES } from "@/lib/seo/guides";
import { ORG, PETEVAI, SITE_URL, SOCIAL_PROFILES, abs } from "@/lib/seo/site";
import { IVAILO_KONTAKT } from "@/lib/site/kontakt";

/* =====================================================================
   /ivailo-petev — профилът на автора (17.12.2026).

   Защо съществува: ръководствата в /rakovodstva имат автор, но авторът
   нямаше страница. Google иска подписът да води към страница за човека
   (кой е, с какво се занимава, къде го има) и я маркира с ProfilePage.
   AI търсачките теглят същото: кой стои зад текста и може ли да му се
   вярва. Тук е само проверимото — числата са тези от /uspehi, с датата им.
   Без титли като „№1“ или „най-добрият“: експертизата се вижда от
   построеното, не се обявява.
   ===================================================================== */

const PATH = "/ivailo-petev";
const TITLE = "Ивайло Петев · AI автоматизации за български фирми";
const DESCRIPTION =
  "Ивайло Петев, основател на ProMarketing: строи AI агенти, гласови асистенти и CRM системи за български фирми и пише ръководствата за AI автоматизация на сайта.";
const PORTRAIT = "/images/ivailo/IMG_7318.jpeg";
const PERSON_ID = `${SITE_URL}/#ivailo-petev`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: abs(PATH) },
  openGraph: {
    type: "profile",
    locale: "bg_BG",
    url: abs(PATH),
    title: TITLE,
    description: DESCRIPTION,
    firstName: "Ивайло",
    lastName: "Петев",
    images: [{ url: abs(PORTRAIT), width: 1792, height: 2304, alt: "Ивайло Петев" }],
  },
};

/** ProfilePage по документацията на Google: mainEntity е човекът. */
function profileSchema() {
  return {
    "@type": "ProfilePage",
    "@id": `${abs(PATH)}#profile`,
    url: abs(PATH),
    name: TITLE,
    inLanguage: "bg-BG",
    dateModified: "2026-12-17",
    mainEntity: {
      "@id": PERSON_ID,
      "@type": "Person",
      name: ORG.founder.name,
      alternateName: "Ivailo Petev",
      jobTitle: ORG.founder.jobTitle,
      description:
        "Основател на ProMarketing (Про Маркетинг ЕООД). Строи AI агенти, гласови асистенти, CRM системи и рекламни автоматизации за български фирми.",
      image: abs(PORTRAIT),
      url: abs(PATH),
      worksFor: { "@id": `${SITE_URL}/#organization` },
      sameAs: [...ORG.founder.sameAs],
    },
  };
}

const LATEST = [...GUIDES].sort((a, b) => (a.updated < b.updated ? 1 : -1)).slice(0, 6);
const PROFILES = SOCIAL_PROFILES.filter((p) => ["youtube", "instagram", "tiktok", "facebook-lichno", "viber-kanal"].includes(p.key));

export default function Page() {
  return (
    <>
      <JsonLd
        json={graph(
          webPageSchema({
            path: PATH,
            name: TITLE,
            description: DESCRIPTION,
            breadcrumbs: [{ name: "Ивайло Петев", path: PATH }],
          }),
          profileSchema(),
        )}
      />

      <div data-v2 className="v2-scope">
        <NavbarV2 tel={IVAILO_KONTAKT} />

        <main data-v2 id="top">
          <section className="v2-section relative overflow-hidden pt-32">
            <div aria-hidden className="v2-grid pointer-events-none absolute inset-0 -z-[1]" />
            <div className="v2-wrap max-w-4xl">
              <nav aria-label="Трохи" className="v2-mono mb-6 text-[12px]">
                <Link href="/" className="text-[var(--v2-muted)] hover:text-[var(--v2-cyan)]">
                  Начало
                </Link>
                <span className="mx-2 text-[var(--v2-faint)]">/</span>
                <span className="text-[var(--v2-cyan)]">Ивайло Петев</span>
              </nav>

              <div className="grid items-center gap-10 md:grid-cols-[1fr_280px]">
                <div>
                  <span className="v2-eyebrow">АВТОРЪТ НА РЪКОВОДСТВАТА</span>
                  <h1 className="v2-title-plain mt-4 text-[clamp(32px,5vw,54px)] leading-[1.08]">
                    Ивайло Петев
                  </h1>
                  <p className="mt-6 text-[17px] leading-[1.75] text-[var(--v2-muted)]">
                    Основател на ProMarketing. Строя AI системи за български фирми: гласови
                    агенти, които вдигат телефона и звънят на новото запитване, CRM системи,
                    автоматизации на офертите и рекламата.
                  </p>
                </div>
                <Image
                  src={PORTRAIT}
                  alt="Ивайло Петев"
                  width={560}
                  height={720}
                  sizes="(max-width: 768px) 70vw, 280px"
                  className="mx-auto w-[70%] rounded-2xl border border-[var(--v2-line)] object-cover md:w-full"
                  priority
                />
              </div>
            </div>
          </section>

          <section className="v2-section">
            <div className="v2-wrap max-w-3xl">
              <h2 className="v2-title-plain text-[clamp(24px,3.4vw,34px)]">С какво се занимавам</h2>
              <div className="mt-6 space-y-5 text-[16px] leading-[1.8] text-[var(--v2-muted)]">
                <p>
                  Работя с малки и средни фирми, в които собственикът сам вдига телефона, пише
                  офертите и следи рекламата. Там AI спестява най-много: запитване, на което се
                  отговаря до минути, вместо на другия ден, и оферта, която тръгва в същия час.
                </p>
                <p>
                  В нашия бизнес Ели, гласовата AI асистентка, звъни на новите запитвания до
                  минути и записва час. CRM системата събира срещите, офертите и плащанията на едно
                  място. Рекламите и видеата минават през автоматизации, които сам съм построил и
                  тествал. Видеата с примери са в{" "}
                  <Link href="/uspehi" className="text-[var(--v2-cyan)] underline-offset-4 hover:underline">
                    „Успехи“
                  </Link>
                  , а построеното за клиенти в{" "}
                  <Link href="/portfolio" className="text-[var(--v2-cyan)] underline-offset-4 hover:underline">
                    портфолиото
                  </Link>
                  .
                </p>
                <p>
                  Отделно правя{" "}
                  <a href={PETEVAI.href} className="text-[var(--v2-cyan)] underline-offset-4 hover:underline">
                    petevai.com
                  </a>{" "}
                  (AI платформа за сайтове и CRM за фирми) и водя обучения и уебинари за AI в
                  продажбите и маркетинга.
                </p>
              </div>

              <div className="mt-10 grid gap-4 sm:grid-cols-3">
                {[
                  { n: "23", l: "клиента" },
                  { n: "56", l: "проведени срещи от август" },
                  { n: "7", l: "активни месечни услуги" },
                ].map((s) => (
                  <div key={s.l} className="v2-card p-5">
                    <div className="v2-title-plain text-[32px]">{s.n}</div>
                    <div className="mt-1 text-[14px] text-[var(--v2-muted)]">{s.l}</div>
                  </div>
                ))}
              </div>
              <p className="v2-mono mt-3 text-[12px] text-[var(--v2-faint)]">
                Данни от нашия CRM към 3 ноември 2026 · подробно в{" "}
                <Link href="/uspehi" className="hover:text-[var(--v2-cyan)]">
                  /uspehi
                </Link>
              </p>
            </div>
          </section>

          <section className="v2-section">
            <div className="v2-wrap max-w-3xl">
              <h2 className="v2-title-plain text-[clamp(24px,3.4vw,34px)]">Как пиша ръководствата</h2>
              <p className="mt-6 text-[16px] leading-[1.8] text-[var(--v2-muted)]">
                Всяко ръководство тръгва от проект или тест, който съм правил. Има числа и срокове,
                раздел за случаите, в които решението не върши работа, и видима дата на последното
                обновяване. Когато фактите се сменят (цени, закони като EU AI Act), текстът се
                обновява и датата се мести. Иначе остава.
              </p>
              <ul className="mt-8 grid gap-3">
                {LATEST.map((g) => (
                  <li key={g.slug}>
                    <Link
                      href={`/rakovodstva/${g.slug}`}
                      className="v2-card flex items-center justify-between gap-4 p-4 transition hover:border-[var(--v2-cyan)]"
                    >
                      <span className="text-[15px] text-[var(--v2-ink)]">{g.title}</span>
                      <span className="v2-mono shrink-0 text-[12px] text-[var(--v2-cyan)]">Чети →</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/rakovodstva" className="v2-mono mt-5 inline-block text-[13px] text-[var(--v2-cyan)]">
                Всички ръководства →
              </Link>
            </div>
          </section>

          <section className="v2-section">
            <div className="v2-wrap max-w-3xl">
              <h2 className="v2-title-plain text-[clamp(24px,3.4vw,34px)]">Къде ме има</h2>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {PROFILES.map((p) => (
                  <li key={p.key}>
                    <a
                      href={p.href}
                      rel="me noopener"
                      target="_blank"
                      className="v2-card flex flex-col p-4 transition hover:border-[var(--v2-cyan)]"
                    >
                      <span className="text-[15px] font-semibold text-[var(--v2-ink)]">{p.label}</span>
                      <span className="mt-1 text-[13px] text-[var(--v2-muted)]">{p.handle}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="v2-section relative overflow-hidden">
            <div aria-hidden className="v2-aurora pointer-events-none absolute inset-0" />
            <div className="v2-wrap relative max-w-3xl text-center">
              <h2 className="v2-title-plain text-[clamp(24px,3.6vw,38px)]">Да поговорим за твоята фирма</h2>
              <p className="mt-5 text-[16px] leading-[1.75] text-[var(--v2-muted)]">
                45 минути разговор стигат да видим кое при теб може да тръгне само и за колко време.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <Link href="/booking" className="v2-btn v2-btn-primary">
                  Запази безплатна консултация
                </Link>
                <a href={`tel:${ORG.phone}`} className="v2-btn">
                  {ORG.phoneDisplay}
                </a>
              </div>
            </div>
          </section>
        </main>

        <FooterV2 tel={IVAILO_KONTAKT} />
      </div>
    </>
  );
}
