import { Fragment, type CSSProperties } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PM_KLAS } from "@/app/v2/pm";
import "@/app/v2/rakovodstva.css";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { Glava3D } from "@/components/scena3d/Glava3D";
import { JsonLd } from "@/components/seo/JsonLd";
import { FilmiLenta } from "@/components/seo/video/FilmiLenta";
import { Blok } from "@/components/seo/vizualno/Blok";
import { DemoKarta } from "@/components/seo/vizualno/DemoKarta";
import { KartaRakovodstvo } from "@/components/seo/vizualno/KartaRakovodstvo";
import { mestaZaKarti, visokaTablica } from "@/components/seo/vizualno/pauzi";
import { RazdelGlava } from "@/components/seo/vizualno/RazdelGlava";
import { kartiVTeksta, prodalzhava } from "@/components/seo/vizualno/sasedi";
import { articleSchema, sKartinka, videaShema } from "@/components/seo/vizualno/shema";
import { viziiZa } from "@/components/seo/vizualno/vizii";
import { faqSchema, graph, webPageSchema } from "@/lib/seo/schema";
import { GUIDES, getGuide, type Guide } from "@/lib/seo/guides";
import { filmiZaRakovodstvo } from "@/lib/seo/filmi";
import { klasterZa, stalbZa } from "@/lib/seo/klasteri";
import { koricaZa } from "@/lib/seo/korici";
import { ORG, abs } from "@/lib/seo/site";
import { withSocial } from "@/lib/seo/social";
import { PRIZIV } from "@/lib/site/priziv";

/* =====================================================================
   Едно ръководство.

   Три неща тук са SEO решения, не дизайн:

   1. **Съдържание с връзки към разделите.** Google взима оттам „скоковете"
      в резултата (jump links) и показва подзаглавията директно в списъка.
      Всеки H2 има свой якор.

   2. **Article + автор + дати.** Ръководство без автор и дата е анонимен
      текст. Google оценява точно обратното — кой го е писал и кога е
      обновен. Затова датите са видими И в маркирането.

   3. **Целият текст е в HTML без JavaScript.** Ръководствата са това,
      което AI търсачките четат и цитират, а те почти никога не изпълняват
      скриптове. Единствената клиентска част е плейърът на видеото, и той
      е обикновена връзка, докато не го натиснеш.

   Визията (24.12.2026): корицата е диорамата от lib/seo/korici.ts и е LCP
   елементът; всеки раздел започва със сцена по смисъл (vizualno/vizii.ts);
   числовите таблици получават графика сами (vizualno/tablica.ts).
   ===================================================================== */

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) return {};
  const path = `/rakovodstva/${g.slug}`;
  return withSocial({
    title: { absolute: g.metaTitle },
    description: g.description,
    keywords: g.keywords,
    alternates: { canonical: abs(path) },
    openGraph: {
      type: "article",
      locale: "bg_BG",
      url: abs(path),
      title: g.metaTitle,
      description: g.description,
      publishedTime: g.published,
      modifiedTime: g.updated,
      authors: [ORG.founder.name],
    },
  });
}

/** Повече карти вътре в текста вече пречат на четенето. */
const MAX_KARTI = 5;

function VTekst({ g }: { g?: Guide }) {
  return g ? <KartaRakovodstvo g={g} vid="vTekst" zaglavie="b" bezOpisanie /> : null;
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) notFound();

  const path = `/rakovodstva/${g.slug}`;

  // Двете ръководства за самостоятелната работа водят към менторството,
  // а не към услугата — там читателят вече е казал, че иска да строи сам.
  const MENTOR_SLUGS = ["chatgpt-sam-ili-agencia", "ai-agencia-balgaria-izbor"];
  const wantsMentor = MENTOR_SLUGS.includes(g.slug);
  const korica = koricaZa(g.slug);
  const stalb = stalbZa(g.slug);
  const demo = klasterZa(g.slug)?.demo;
  const vizii = viziiZa(g);
  // В дългите раздели застава карта към съседно ръководство (vizualno/sasedi.ts).
  const mesta = mestaZaKarti(g, vizii, MAX_KARTI);
  const klyuchove = g.sections.flatMap((s) => [
    ...(mesta[s.id] ?? []).map((i) => `${s.id}:${i}`),
    ...s.blocks.flatMap((b, i) => (visokaTablica(b) ? [`${s.id}:${i}:tablica`] : [])),
  ]);
  const vTeksta = kartiVTeksta(g.slug, klyuchove.length);
  const kartaPred = new Map(klyuchove.map((k, n) => [k, vTeksta[n]] as const));
  const nakraya = prodalzhava(g.slug, vTeksta);
  // Филм по темата, ако вече не е пуснат вътре в текста.
  const vgradeni = new Set(g.sections.flatMap((s) => s.blocks).map((b) => (b.type === "video" ? b.youtubeId : "")));
  const filmi = filmiZaRakovodstvo(g.slug).filter((f) => !vgradeni.has(f.youtubeId));
  // Съдържанието отбелязва раздела, който се чете: всеки раздел има своя
  // времева линия по скрола (CSS, без скрипт). Без поддръжка просто няма отметка.
  const linii = g.sections.map((_, i) => `--rk-r${i}`).join(", ");

  return (
    <>
      <JsonLd
        json={graph(
          sKartinka(
            webPageSchema({
              path,
              name: g.metaTitle,
              description: g.description,
              breadcrumbs: [
                { name: "Ръководства", path: "/rakovodstva" },
                { name: g.title, path },
              ],
            }),
            g.slug,
          ),
          articleSchema(g),
          videaShema(g),
          faqSchema(path, g.faq),
        )}
      />

      <div data-v2 className={PM_KLAS}>
        <NavbarV2 light />

        <main data-v2 id="top" className="pmA">
          <section className="v2-section pmA-geroy pmA-meko rk-geroy">
            <div className="v2-wrap rk-geroy-mreja">
              <div className="rk-geroy-glava">
                <nav aria-label="Трохи" className="pmA-trohi">
                  <Link href="/">Начало</Link>
                  <span aria-hidden>/</span>
                  <Link href="/rakovodstva">Ръководства</Link>
                </nav>
                <h1 className="pm-hero-h1" lang="bg">
                  {g.title}
                </h1>
              </div>

              <div className="rk-korica">
                <Image
                  src={korica.src}
                  alt={korica.alt}
                  width={korica.width}
                  height={korica.height}
                  sizes="(min-width: 1240px) 640px, (min-width: 1024px) 52vw, 92vw"
                  preload
                  fetchPriority="high"
                />
              </div>

              <div className="rk-geroy-telo">
                {/* Автор и дати: видими, защото Google ги търси точно тук. */}
                <p className="pmA-malko rk-avtor">
                  <Link href="/ivailo-petev" rel="author" className="pmA-vrazka inline-flex min-h-11 items-center">
                    {ORG.founder.name}
                  </Link>{" "}
                  <span>
                    · обновено{" "}
                  <time dateTime={g.updated}>
                    {new Date(g.updated).toLocaleDateString("bg-BG", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </time>
                  </span>{" "}
                  <span className="rk-minuti">{g.readMinutes} мин. четене</span>
                </p>

                <div className="pmA-nakratko rk-nakratko">
                  <p className="pmA-etiket">Накратко</p>
                  <p>{g.answer}</p>
                </div>

                {demo ? <DemoKarta href={demo} /> : null}
                {stalb ? (
                  <p className="rk-stalb">
                    Част от:{" "}
                    <Link href={stalb.path} className="pmA-vrazka inline-flex min-h-11 items-center">
                      {stalb.ime} →
                    </Link>
                  </p>
                ) : null}
              </div>
            </div>
          </section>

          <section className="v2-section rk-sekcia-telo">
            <div className="v2-wrap pmA-statiya rk-statiya" style={{ timelineScope: linii } as CSSProperties}>
              {/* Съдържание: дава на Google „скокове“ към разделите. */}
              <nav aria-label="Съдържание" className="pmA-sadarjanie rk-sadarjanie">
                <p className="pmA-etiket">В това ръководство</p>
                <ol>
                  {g.sections.map((s, i) => (
                    <li key={s.id}>
                      <a href={`#${s.id}`} style={{ animationTimeline: `--rk-r${i}` } as CSSProperties}>
                        <span>{i + 1}</span>
                        <div>{s.h2}</div>
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>

              <article className="pmA-telo rk-telo">
                {g.sections.map((s, i) => (
                  <section key={s.id} id={s.id} style={{ viewTimelineName: `--rk-r${i}` } as CSSProperties}>
                    <RazdelGlava nomer={i + 1} h2={s.h2} vizia={vizii[s.id]} />
                    {s.blocks.map((b, n) => (
                      <Fragment key={n}>
                        <VTekst g={kartaPred.get(`${s.id}:${n}`)} />
                        <Blok b={b} />
                        {/* След висока таблица: само на телефон */}
                        {kartaPred.get(`${s.id}:${n}:tablica`) ? (
                          <div className="rk-samo-tel">
                            <VTekst g={kartaPred.get(`${s.id}:${n}:tablica`)} />
                          </div>
                        ) : null}
                      </Fragment>
                    ))}
                    <VTekst g={kartaPred.get(`${s.id}:${s.blocks.length}`)} />
                  </section>
                ))}

                {filmi.length ? (
                  <section id="video-temata">
                    <RazdelGlava h2="Видео по темата" />
                    <FilmiLenta filmi={filmi} />
                  </section>
                ) : null}

                <section id="vaprosi">
                  <RazdelGlava h2="Често задавани въпроси" vizia="otziv" />
                  <div className="pmA-vaprosi">
                    {g.faq.map((item) => (
                      <details key={item.q} className="v2-card pmA-vapros">
                        <summary>{item.q}</summary>
                        <p>{item.a}</p>
                      </details>
                    ))}
                  </div>
                </section>
              </article>
            </div>
          </section>

          {nakraya.length ? (
            <section className="v2-section pmA-meko">
              <div className="v2-wrap">
                <h2 className="v2-title-plain">Продължава в</h2>
                <div className={`rk-mreja${nakraya.length < 4 ? " k3" : ""}`}>
                  {nakraya.map((r) => (
                    <KartaRakovodstvo key={r.slug} g={r} />
                  ))}
                </div>
              </div>
            </section>
          ) : null}

          <section className="v2-section">
            <div className="v2-wrap text-center">
              <Glava3D vid="sreshta" className="is-krai">
                <h2 className="v2-title-plain">Да го приложим при теб</h2>
                <p className="pmA-tekst mx-auto">
                  60 минути разговор стигат, за да излезе кой процес да тръгне пръв и колко часа
                  връща. Списъкът остава при теб независимо какво решиш.
                </p>
                <div className="pmA-butoni is-sreda">
                  <Link href="/booking" className="pm-btn">
                    {PRIZIV.buton}
                  </Link>
                  <Link href={wantsMentor ? "/mentor" : "/automation-audit"} className="pm-btn-sec">
                    {wantsMentor ? "Виж менторството" : "Безплатен одит на процесите"}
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
