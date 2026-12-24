import { PRIZIV } from "@/lib/site/priziv";
import { Glava3D } from "@/components/scena3d/Glava3D";
import { PM_KLAS } from "@/app/v2/pm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { JsonLd } from "@/components/seo/JsonLd";
import { Tekst } from "@/components/seo/Tekst";
import { faqSchema, graph, webPageSchema } from "@/lib/seo/schema";
import { GUIDES, getGuide, relatedFor, type Guide, type GuideBlock } from "@/lib/seo/guides";
import { ORG, SITE_URL, abs } from "@/lib/seo/site";
import { broiDumi } from "@/lib/seo/tekst";
import { withSocial } from "@/lib/seo/social";

/* =====================================================================
   Едно ръководство.

   Три неща тук са SEO решения, не дизайн:

   1. **Съдържание с връзки към разделите.** Google взима оттам „скоковете"
      в резултата (jump links) и показва подзаглавията директно в списъка.
      Всеки H2 има свой якор.

   2. **Article + автор + дати.** Ръководство без автор и дата е анонимен
      текст. Google оценява точно обратното — кой го е писал и кога е
      обновен. Затова датите са видими И в маркирането.

   3. **Целият текст е в HTML, без нито един клиентски компонент.**
      Ръководствата са това, което AI търсачките четат и цитират, а те
      почти никога не изпълняват JavaScript.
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

function Block({ b }: { b: GuideBlock }) {
  switch (b.type) {
    case "p":
      return (
        <p>
          <Tekst text={b.text} />
        </p>
      );
    case "h3":
      return <h3>{b.text}</h3>;
    case "ul":
      return (
        <ul className="pmA-spisak">
          {b.items.map((it) => (
            <li key={it}>
              <i aria-hidden />
              <span>
                <Tekst text={it} />
              </span>
            </li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol className="pmA-spisak">
          {b.items.map((it, i) => (
            <li key={it}>
              <b>{i + 1}</b>
              <span>
                <Tekst text={it} />
              </span>
            </li>
          ))}
        </ol>
      );
    case "quote":
      return (
        <blockquote className="pmA-citat">
          <Tekst text={b.text} />
        </blockquote>
      );
    case "table":
      return (
        <div className="pmA-tablica" tabIndex={0} role="group" aria-label={b.head.join(", ")}>
          <table>
            <thead>
              <tr>
                {b.head.map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r) => (
                <tr key={r.join("|")}>
                  {r.map((c, i) => (
                    <td key={`${i}-${c}`} data-et={b.head[i]}>
                      <Tekst text={c.replace(/(\d) (?=[\d€%])/g, "$1\u00a0")} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "grafika":
      return (
        <figure className="pmA-tablica" role="group" aria-label={b.zaglavie}>
          <table>
            <caption>{b.zaglavie}</caption>
            <tbody>
              {b.redove.map((r) => (
                <tr key={r.etiket}>
                  <th scope="row">{r.etiket}</th>
                  <td>
                    {r.ot !== undefined ? `${r.ot}–${r.stoinost}` : r.stoinost}
                    {"\u00a0"}
                    {b.edinica}
                    {r.belezhka ? ` · ${r.belezhka}` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <figcaption className="pmA-malko">Източник: {b.iztochnik}</figcaption>
        </figure>
      );
    case "video":
      return (
        <p>
          <a
            className="pmA-vrazka"
            href={`https://www.youtube.com/watch?v=${b.youtubeId}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Видео: {b.zaglavie}
          </a>
          {" · "}
          {b.opisanie}
        </p>
      );
    case "iztochnici":
      return (
        <ul className="pmA-spisak">
          {b.items.map((it) => (
            <li key={it.url}>
              <i aria-hidden />
              <span>
                <a className="pmA-vrazka" href={it.url} target="_blank" rel="noopener noreferrer">
                  {it.ime}
                </a>
                {it.provereno ? ` (проверено ${it.provereno})` : ""}
              </span>
            </li>
          ))}
        </ul>
      );
  }
}

function articleSchema(g: Guide) {
  const url = abs(`/rakovodstva/${g.slug}`);
  return {
    "@type": "Article",
    "@id": `${url}#article`,
    headline: g.metaTitle,
    description: g.description,
    inLanguage: "bg-BG",
    datePublished: g.published,
    dateModified: g.updated,
    author: {
      "@type": "Person",
      "@id": `${SITE_URL}/#ivailo-petev`,
      name: ORG.founder.name,
      url: `${SITE_URL}/ivailo-petev`,
    },
    publisher: { "@id": `${SITE_URL}/#organization` },
    mainEntityOfPage: { "@id": `${url}#webpage` },
    articleSection: g.sections.map((s) => s.h2),
    keywords: g.keywords.join(", "),
    wordCount: broiDumi(g.sections),
  };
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
  const svarzani = relatedFor(g.slug);

  return (
    <>
      <JsonLd
        json={graph(
          webPageSchema({
            path,
            name: g.metaTitle,
            description: g.description,
            breadcrumbs: [
              { name: "Ръководства", path: "/rakovodstva" },
              { name: g.title, path },
            ],
          }),
          articleSchema(g),
          faqSchema(path, g.faq),
        )}
      />

      <div data-v2 className={PM_KLAS}>
        <NavbarV2 light />

        <main data-v2 id="top" className="pmA">
          <section className="v2-section pmA-geroy pmA-meko">
            <div className="v2-wrap">
              <Glava3D vid="narachnik" className="is-geroy is-samo-pk">
                <nav aria-label="Трохи" className="pmA-trohi">
                  <Link href="/">Начало</Link>
                  <span aria-hidden>/</span>
                  <Link href="/rakovodstva">Ръководства</Link>
                </nav>

                <h1 className="pm-hero-h1 max-w-5xl" lang="bg">
                  {g.title}
                </h1>

                {/* Автор и дати — видими, защото Google ги търси точно тук. */}
                <p className="pmA-malko">
                  <Link href="/ivailo-petev" rel="author" className="pmA-vrazka inline-flex min-h-11 items-center">
                    {ORG.founder.name}
                  </Link>{" "}
                  · обновено{" "}
                  <time dateTime={g.updated}>
                    {new Date(g.updated).toLocaleDateString("bg-BG", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </time>{" "}
                  · {g.readMinutes} мин. четене
                </p>

                <div className="pmA-nakratko max-w-4xl">
                  <p className="pmA-etiket">Накратко</p>
                  <p>{g.answer}</p>
                </div>
              </Glava3D>
            </div>
          </section>

          <section className="v2-section">
            <div className="v2-wrap pmA-statiya">
              {/* Съдържание — дава на Google „скокове" към разделите. */}
              <nav aria-label="Съдържание" className="pmA-sadarjanie">
                <p className="pmA-etiket">В това ръководство</p>
                <ol>
                  {g.sections.map((s, i) => (
                    <li key={s.id}>
                      <a href={`#${s.id}`}>
                        <span>{i + 1}</span>
                        <div>{s.h2}</div>
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>

              <article className="pmA-telo">
                {g.sections.map((s) => (
                  <section key={s.id} id={s.id}>
                    <h2 className="v2-title-plain">{s.h2}</h2>
                    {s.blocks.map((b, i) => (
                      <Block key={i} b={b} />
                    ))}
                  </section>
                ))}

                <section id="vaprosi">
                  <Glava3D vid="vapros" className="is-tesen">
                    <h2 className="v2-title-plain">Често задавани въпроси</h2>
                  </Glava3D>
                  <div className="pmA-vaprosi mt-7">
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

          {svarzani.length ? (
            <section className="v2-section pmA-meko">
              <div className="v2-wrap">
                <Glava3D vid="sadarjanie">
                  <h2 className="v2-title-plain">Продължава в</h2>
                </Glava3D>
                <div className={`pmA-mreja${svarzani.length === 4 ? " k4" : " k3"}`}>
                  {svarzani.map((r) => (
                    <Link key={r.slug} href={`/rakovodstva/${r.slug}`} className="v2-card pmA-karta">
                      <p className="pmA-etiket">{r.readMinutes} мин. четене</p>
                      <h3>{r.title}</h3>
                      <span className="pmA-vizh">Чети →</span>
                    </Link>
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
