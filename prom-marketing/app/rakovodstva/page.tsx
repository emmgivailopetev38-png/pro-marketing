import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PM_KLAS } from "@/app/v2/pm";
import "@/app/v2/rakovodstva.css";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { Glava3D } from "@/components/scena3d/Glava3D";
import { JsonLd } from "@/components/seo/JsonLd";
import { KartaRakovodstvo } from "@/components/seo/vizualno/KartaRakovodstvo";
import { koricaShema } from "@/components/seo/vizualno/shema";
import { GUIDES, getGuide, type Guide } from "@/lib/seo/guides";
import { KLASTER, TEMI, rakovodstvaPoTema, type Tema } from "@/lib/seo/klasteri";
import { koricaZa } from "@/lib/seo/korici";
import { graph, webPageSchema } from "@/lib/seo/schema";
import { abs } from "@/lib/seo/site";
import { withSocial } from "@/lib/seo/social";
import { PRIZIV } from "@/lib/site/priziv";

/* Хъбът на ръководствата: визуална библиотека (24.12.2026).

   Стои между началната страница и отделните текстове и върши едно нещо за
   търсенето: събира авторитета от вътрешните връзки и го разлива към
   ръководствата. Затова всяко ръководство има връзка в HTML-а тук, без
   филтър със скрипт: чиповете са обикновени котви към темите.

   Ново ръководство влиза само: темата му е в lib/seo/klasteri.ts, корицата
   в lib/seo/korici.ts. */

const PATH = "/rakovodstva";
const TITLE = "Ръководства за AI автоматизация и изкуствен интелект";
const DESCRIPTION =
  `${GUIDES.length} ръководства за AI автоматизация и изкуствен интелект за бизнеса: ` +
  "цени, срокове, избор на изпълнител и какво работи в твоя бранш. Безплатно, на български.";

export const metadata: Metadata = withSocial({
  // absolute: без него шаблонът лепи марката отгоре и заглавието
  // излиза над 60 знака, тоест Google го реже в ключовата дума.
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: abs(PATH) },
  openGraph: { type: "website", locale: "bg_BG", url: abs(PATH), title: TITLE, description: DESCRIPTION },
});

/** „Започни оттук“: първото е голямо, другите две стоят до него. */
const NACHALO = ["ai-avtomatizacia-rakovodstvo", "kolko-struva-ai-avtomatizacia", "kak-da-avtomatiziram-biznesa-si"]
  .map(getGuide)
  .filter((g): g is Guide => Boolean(g));

/** Кварталът в героя: четири бранша, всеки води към своето ръководство. */
const KVARTAL: { slug: string; ime: string; myasto: string }[] = [
  { slug: "ai-za-stroitelna-firma", ime: "Строителство", myasto: "gore" },
  { slug: "ai-za-advokatska-kantora", ime: "Адвокати", myasto: "lyavo" },
  { slug: "ai-za-transportna-firma", ime: "Транспорт", myasto: "dyasno" },
  { slug: "ai-za-hotel-i-restorant", ime: "Хотели", myasto: "dolu" },
];

const ZA_TEMATA: Record<Tema, string> = {
  osnovi: "Какво е AI автоматизация, кой процес тръгва пръв и какво иска законът от малката фирма.",
  ceni: "Колко се плаща на пазара, къде се крият разходите и кога излиза по-евтино да го направиш сам.",
  kanali: "Къде се губят запитванията и как получават отговор, докато ти работиш.",
  bransh: "Кое тръгва първо в твоята фирма и кое остава за човек.",
};

/** Темите, в които картите често остават с една по-малко от пълен ред от четири. */
const OSHTE: Partial<Record<Tema, { ime: string; tekst: string; href: string }>> = {
  ceni: {
    ime: "Сметка за твоята фирма",
    tekst: "Безплатен одит на процесите →",
    href: "/automation-audit",
  },
  bransh: { ime: "Виж как изглежда на живо", tekst: "Демота по бранш →", href: "/demo" },
};

/** Редът вътре в темата е този от klasteri.ts: от общото към частното. */
const RED = Object.keys(KLASTER);
const TEMI_S_TEKST = TEMI.map((t) => ({
  ...t,
  spisak: rakovodstvaPoTema(t.kluch).sort((a, b) => RED.indexOf(a.slug) - RED.indexOf(b.slug)),
})).filter((t) => t.spisak.length);

export default function Page() {
  const vsichki = TEMI_S_TEKST.flatMap((t) => t.spisak);
  const minuti = NACHALO.reduce((n, g) => n + g.readMinutes, 0);

  return (
    <>
      <JsonLd
        json={graph(
          webPageSchema({
            path: PATH,
            name: TITLE,
            description: DESCRIPTION,
            breadcrumbs: [{ name: "Ръководства", path: PATH }],
          }).map((v) =>
            v["@type"] === "WebPage"
              ? {
                  ...v,
                  "@type": "CollectionPage",
                  primaryImageOfPage: koricaShema("ai-za-hotel-i-restorant"),
                  mainEntity: { "@id": `${abs(PATH)}#list` },
                }
              : v,
          ),
          {
            "@type": "ItemList",
            "@id": `${abs(PATH)}#list`,
            name: TITLE,
            numberOfItems: vsichki.length,
            itemListElement: vsichki.map((g, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: abs(`/rakovodstva/${g.slug}`),
              name: g.title,
              image: abs(koricaZa(g.slug).src),
            })),
          },
        )}
      />

      <div data-v2 className={PM_KLAS}>
        <NavbarV2 light />

        <main data-v2 id="top" className="pmA">
          <section className="v2-section pmA-geroy pmA-meko rk-geroy is-hub">
            <div className="v2-wrap rk-geroy-mreja">
              <div className="rk-geroy-glava">
                <nav aria-label="Трохи" className="pmA-trohi">
                  <Link href="/">Начало</Link>
                  <span aria-hidden>/</span>
                  <span>Ръководства</span>
                </nav>
                <h1 className="pm-hero-h1">
                  Ръководства за <span className="v2-grad">AI автоматизация</span> на български
                </h1>
              </div>

              <div className="rk-kvartal">
                {KVARTAL.map(({ slug, ime, myasto }) => {
                  const k = koricaZa(slug);
                  const otpred = myasto === "dolu";
                  return (
                    <Link key={slug} href={`/rakovodstva/${slug}`} className={`is-${myasto}`}>
                      <Image
                        src={k.src}
                        alt={k.alt}
                        width={k.width}
                        height={k.height}
                        sizes={otpred ? "(min-width: 1024px) 380px, 84vw" : "(min-width: 1024px) 340px, 56vw"}
                        preload={otpred}
                        fetchPriority={otpred ? "high" : undefined}
                        // Дясната диорама е скрита на телефон; с „lazy“ там не се тегли.
                        loading={otpred ? undefined : myasto === "dyasno" ? "lazy" : "eager"}
                      />
                      <span className="rk-tabela">{ime}</span>
                    </Link>
                  );
                })}
              </div>

              <div className="rk-geroy-telo">
                <p className="pm-hero-sub">
                  Как влиза изкуственият интелект в бизнеса, колко струва и кога не си заслужава.
                  Писани са така, че да ти свършат работа и без нас.
                </p>
                <nav aria-label="Теми" className="rk-chipove">
                  {TEMI_S_TEKST.map((t) => (
                    <a key={t.kluch} href={`#${t.kluch}`}>
                      {t.ime} <span>{t.spisak.length}</span>
                    </a>
                  ))}
                </nav>
              </div>
            </div>
          </section>

          <section className="v2-section rk-pochni">
            <div className="v2-wrap">
              <div className="rk-tema-glava">
                <h2 className="v2-title-plain">Започни оттук</h2>
                <p className="pmA-tekst">Трите заедно са {minuti} минути четене.</p>
              </div>
              <div className="rk-nachalo">
                {NACHALO.map((g, i) => (
                  <KartaRakovodstvo key={g.slug} g={g} vid={i === 0 ? "golyama" : "shiroka"} bezOpisanie />
                ))}
              </div>
            </div>
          </section>

          {TEMI_S_TEKST.map((t, i) => {
            const n = t.spisak.length;
            const oshte = n > 4 && n % 4 === 3 ? OSHTE[t.kluch] : undefined;
            return (
            <section
              key={t.kluch}
              id={t.kluch}
              className={`v2-section rk-tema ${t.kluch === "bransh" ? "pm-tamno" : i % 2 === 0 ? "pmA-meko" : ""}`}
            >
              <div className="v2-wrap">
                <div className="rk-tema-glava">
                  <h2 className="v2-title-plain">{t.ime}</h2>
                  <p className="pmA-tekst">{ZA_TEMATA[t.kluch]}</p>
                </div>
                <div className={`rk-mreja${n === 3 ? " k3" : ""}`}>
                  {t.spisak.map((g) => (
                    <KartaRakovodstvo key={g.slug} g={g} />
                  ))}
                  {oshte ? (
                    <Link href={oshte.href} className="rk-oshte">
                      <b>{oshte.ime}</b>
                      <span>{oshte.tekst}</span>
                    </Link>
                  ) : null}
                </div>
              </div>
            </section>
            );
          })}

          <section className="v2-section">
            <div className="v2-wrap text-center">
              <Glava3D vid="sreshta" className="is-krai">
                <h2 className="v2-title-plain">Прочете и сега какво</h2>
                <p className="pmA-tekst mx-auto">
                  Ако нещо от прочетеното описва твоя бизнес, 60 минути разговор стигат да се
                  разбере откъде да се тръгне. Списъкът с процесите остава при теб така или иначе.
                </p>
                <div className="pmA-butoni is-sreda">
                  <Link href="/booking" className="pm-btn">
                    {PRIZIV.buton}
                  </Link>
                  <Link href="/ai-avtomatizacia" className="pm-btn-sec">
                    Виж услугите
                  </Link>
                </div>
              </Glava3D>
            </div>
          </section>
        </main>

        <FooterV2 light />
      </div>
    </>
  );
}
