import { PRIZIV } from "@/lib/site/priziv";
import { Glava3D } from "@/components/scena3d/Glava3D";
import { PM_KLAS } from "@/app/v2/pm";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AVTO_OBSHTO, CRM, REZ_KAM } from "@/lib/site/rezultati";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { JsonLd } from "@/components/seo/JsonLd";
import { graph, webPageSchema } from "@/lib/seo/schema";
import { withSocial } from "@/lib/seo/social";
import { GUIDES } from "@/lib/seo/guides";
import { ORG, PETEVAI, SITE_URL, SOCIAL_PROFILES, abs } from "@/lib/seo/site";
import { IVAILO_KONTAKT } from "@/lib/site/kontakt";
import { VizhMe, filmiShema } from "./VizhMe";
import "@/app/v2/drugi.css";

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

export const metadata: Metadata = withSocial({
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
});

/** ProfilePage по документацията на Google: mainEntity е човекът. */
function profileSchema() {
  return {
    "@type": "ProfilePage",
    "@id": `${abs(PATH)}#profile`,
    url: abs(PATH),
    name: TITLE,
    inLanguage: "bg-BG",
    dateModified: "2026-12-24",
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

const CHISLA = [
  { n: CRM.klienti, l: "клиенти досега" },
  { n: CRM.sreshti, l: "проведени срещи от 21 август" },
  { n: AVTO_OBSHTO, l: "автоматизации и AI агенти работят всеки ден" },
];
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
          filmiShema(PATH),
        )}
      />

      <div data-v2 className={PM_KLAS}>
        <NavbarV2 tel={IVAILO_KONTAKT} light />

        <main data-v2 id="top" className="pmA">
          <section className="v2-section pmA-geroy pmA-meko">
            <div className="v2-wrap pmA-dva is-geroy">
              <div>
                <nav aria-label="Трохи" className="pmA-trohi">
                  <Link href="/">Начало</Link>
                  <span aria-hidden>/</span>
                  <span>Ивайло Петев</span>
                </nav>
                <span className="v2-eyebrow">АВТОРЪТ НА РЪКОВОДСТВАТА</span>
                <h1 className="pm-hero-h1">Ивайло Петев</h1>
                <p className="pm-hero-sub">
                  Основател на ProMarketing. Строя AI системи за български фирми: гласови агенти,
                  които вдигат телефона и звънят на новото запитване, CRM системи, автоматизации на
                  офертите и рекламата.
                </p>
                <div className="pmA-butoni">
                  <Link href="/booking" className="pm-btn">
                    {PRIZIV.buton}
                  </Link>
                  <Link href="/portfolio" className="pm-btn-sec">
                    Виж портфолиото
                  </Link>
                </div>
              </div>
              <Image
                src={PORTRAIT}
                alt="Ивайло Петев"
                width={840}
                height={1080}
                sizes="(max-width: 1023px) 88vw, 400px"
                className="pmA-portret"
                priority
              />
            </div>
          </section>

          <VizhMe />

          <section className="v2-section pmA-meko">
            <div className="v2-wrap">
              <div className="pmA-dva is-gore">
                <Glava3D vid="lichnost" className="is-kolona">
                  <h2 className="v2-title-plain">С какво се занимавам</h2>
                </Glava3D>
                <div>
                  <p className="pmA-tekst">
                    Работя с малки и средни фирми, в които собственикът сам вдига телефона, пише
                    офертите и следи рекламата. Там AI спестява най-много: запитване, на което се
                    отговаря до минути, вместо на другия ден, и оферта, която тръгва в същия час.
                  </p>
                  <p className="pmA-tekst">
                    За нашия бизнес построих Ели, гласова AI асистентка, която звъни на запитвания и
                    записва час. CRM системата събира срещите, офертите и плащанията на едно
                    място. Рекламите и видеата минават през автоматизации, които сам съм построил и
                    тествал. Видеата с примери са в{" "}
                    <Link href="/uspehi" className="pmA-vrazka">
                      „Успехи“
                    </Link>
                    , а построеното за клиенти в{" "}
                    <Link href="/portfolio" className="pmA-vrazka">
                      портфолиото
                    </Link>
                    .
                  </p>
                  <p className="pmA-tekst">
                    Отделно правя{" "}
                    <a href={PETEVAI.href} className="pmA-vrazka">
                      petevai.com
                    </a>{" "}
                    (AI платформа за сайтове и CRM за фирми) и водя обучения и уебинари за AI в
                    продажбите и маркетинга.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 22.12.2026: числата идват от общия извор (lib/site/rezultati.ts), за да не остаряват тук */}
          <section className="v2-section pm-tamno">
            <div className="v2-wrap">
              <Glava3D vid="crm" ton="noshtno" className="is-krai">
                <h2 className="sr-only">Числата</h2>
                <dl className="pmA-mreja k3 !mt-0">
                  {CHISLA.map((s) => (
                    <div key={s.l} className="v2-card pmA-karta pmA-chislo">
                      <dt>{s.l}</dt>
                      <dd>{s.n}</dd>
                    </div>
                  ))}
                </dl>
                <p className="pmA-malko">
                  Данни от нашия CRM към {REZ_KAM} · подробно в{" "}
                  <Link href="/uspehi" className="pmA-vrazka">
                    „Успехи“
                  </Link>
                </p>
              </Glava3D>
            </div>
          </section>

          <section className="v2-section">
            <div className="v2-wrap">
              <Glava3D vid="narachnik">
                <h2 className="v2-title-plain">Как пиша ръководствата</h2>
                <p className="pmA-tekst">
                  Ръководствата тръгват от мои проекти и тестове, а цените и законите са с връзка
                  към източника. Има числа и срокове,
                  раздел за случаите, в които решението не върши работа, и видима дата на последното
                  обновяване. Когато фактите се сменят (цени, закони като EU AI Act), текстът се
                  обновява и датата се мести. Иначе остава.
                </p>
              </Glava3D>
              <ul className="pmA-mreja k3">
                {LATEST.map((g) => (
                  <li key={g.slug} className="flex">
                    <Link href={`/rakovodstva/${g.slug}`} className="v2-card pmA-karta w-full">
                      <h3>{g.title}</h3>
                      <span className="pmA-vizh">Чети →</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/rakovodstva" className="pm-link mt-6">
                Всички ръководства →
              </Link>
            </div>
          </section>

          <section className="v2-section pmA-meko">
            <div className="v2-wrap">
              <Glava3D vid="mrezhi">
                <h2 className="v2-title-plain">Къде ме има</h2>
              </Glava3D>
              <ul className="pmA-mreja k5">
                {PROFILES.map((p) => (
                  <li key={p.key} className="flex">
                    <a href={p.href} rel="me noopener" target="_blank" className="v2-card pmA-karta w-full">
                      <h3>{p.label}</h3>
                      <p>{p.handle}</p>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="v2-section">
            <div className="v2-wrap text-center">
              <Glava3D vid="sreshta" className="is-krai">
                <h2 className="v2-title-plain">Да поговорим за твоята фирма</h2>
                <p className="pmA-tekst mx-auto">
                  60 минути разговор стигат да видим кое при теб може да тръгне само и за колко време.
                </p>
                <div className="pmA-butoni is-sreda">
                  <Link href="/booking" className="pm-btn">
                    {PRIZIV.buton}
                  </Link>
                  <a href={`tel:${ORG.phone}`} className="pm-btn-sec pm-btn-tel">
                    {ORG.phoneDisplay}
                  </a>
                </div>
              </Glava3D>
            </div>
          </section>
        </main>

        <FooterV2 tel={IVAILO_KONTAKT} light />
      </div>
    </>
  );
}
