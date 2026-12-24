import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PM_KLAS } from "@/app/v2/pm";
import "@/app/v2/rakovodstva.css";
import "@/app/v2/video.css";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { Glava3D } from "@/components/scena3d/Glava3D";
import { JsonLd } from "@/components/seo/JsonLd";
import { Blok } from "@/components/seo/vizualno/Blok";
import { KartaRakovodstvo } from "@/components/seo/vizualno/KartaRakovodstvo";
import { BlokFilm } from "@/components/seo/video/BlokFilm";
import { KartaFilm } from "@/components/seo/video/KartaFilm";
import { Pleyar } from "@/components/seo/video/Pleyar";
import { stranitsaFilm } from "@/components/seo/video/shema";
import { FILMI, IZTOCHNICI_PROVERENI, getFilm, patFilm, srodniFilmi } from "@/lib/seo/filmi";
import { getGuide } from "@/lib/seo/guides";
import { STALBOVE } from "@/lib/seo/klasteri";
import { graph } from "@/lib/seo/schema";
import { ORG, abs } from "@/lib/seo/site";
import { withSocial } from "@/lib/seo/social";
import { PRIZIV } from "@/lib/site/priziv";

/* Един филм от YouTube канала като страница (24.12.2026).

   Google показва видео резултат само за страница, на която видеото е
   главното. Затова плейърът е първото след заглавието, а отдолу стои
   собствен текст: какво беше питането, какво излезе, къде са границите и
   какво да направи читателят. Работи и за човек, който няма да пусне видеото.
   Текстовете са в components/seo/video/danni, схемата в .../shema.ts. */

export const dynamicParams = false;

export function generateStaticParams() {
  return FILMI.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const f = getFilm((await params).slug);
  if (!f) return {};
  return withSocial({
    title: { absolute: f.metaTitle },
    description: f.description,
    alternates: { canonical: abs(patFilm(f)) },
    openGraph: { type: "article", locale: "bg_BG", url: abs(patFilm(f)), title: f.metaTitle, description: f.description },
  });
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const f = getFilm((await params).slug);
  if (!f) notFound();

  const guide = getGuide(f.rakovodstvo);
  const stalb = STALBOVE.find((s) => s.path === f.stalb);

  return (
    <>
      <JsonLd json={graph(stranitsaFilm(f))} />

      <div data-v2 className={PM_KLAS}>
        <NavbarV2 light />

        <main data-v2 id="top" className="pmA">
          <section className="v2-section pmA-geroy pmA-meko fv-geroy">
            <div className="v2-wrap">
              <nav aria-label="Трохи" className="pmA-trohi">
                <Link href="/">Начало</Link>
                <span aria-hidden>/</span>
                <Link href="/video">Видео</Link>
              </nav>
              <h1 className="pm-hero-h1" lang="bg">
                {f.zaglavie}
              </h1>

              <div className="fv-geroy-mreja">
                <Pleyar f={f} />
                <div className="fv-otgovor">
                  <h2>Накратко</h2>
                  <p>{f.nakratko}</p>
                  <p className="fv-uslovia">
                    {f.uslovia} Автор:{" "}
                    <Link href="/ivailo-petev" rel="author" className="pmA-vrazka">
                      {ORG.founder.name}
                    </Link>
                    .
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="v2-section fv-sekcia-telo">
            <div className="v2-wrap fv-statiya">
              <article className="pmA-telo rk-telo">
                {f.razdeli.map((r) => (
                  <section key={r.id} id={r.id}>
                    <h2 className="v2-title-plain">{r.h2}</h2>
                    {r.blocks.map((b, i) => (
                      <BlokFilm key={i} b={b} />
                    ))}
                  </section>
                ))}
                {f.iztochnici.length ? (
                  <Blok
                    b={{
                      type: "iztochnici",
                      items: f.iztochnici.map((i) => ({ provereno: IZTOCHNICI_PROVERENI, ...i })),
                    }}
                  />
                ) : null}
              </article>

              <aside className="fv-otstrani" aria-label="По същата тема">
                {stalb ? (
                  <Link href={stalb.path} className="fv-usluga">
                    <span>Как го правим за фирми</span>
                    <b>{stalb.ime}</b>
                  </Link>
                ) : null}
                {guide ? (
                  <>
                    <p className="fv-otstrani-zagl">Ръководството по темата</p>
                    <KartaRakovodstvo g={guide} vid="karta" zaglavie="b" bezOpisanie />
                  </>
                ) : null}
              </aside>
            </div>
          </section>

          <section className="v2-section pmA-meko fv-oshte">
            <div className="v2-wrap">
              <h2 className="v2-title-plain">Още видеа</h2>
              <div className="fv-mreja">
                {srodniFilmi(f).map((x) => (
                  <KartaFilm key={x.slug} f={x} />
                ))}
              </div>
              <p className="fv-vsichki">
                <Link href="/video" className="pmA-vrazka">
                  Всички {FILMI.length} видеа
                </Link>
              </p>
            </div>
          </section>

          <section className="v2-section">
            <div className="v2-wrap text-center">
              <Glava3D vid="sreshta" className="is-krai">
                <h2 className="v2-title-plain">Да го пробваме с твоята работа</h2>
                <p className="pmA-tekst mx-auto">
                  {PRIZIV.koi}. {PRIZIV.obeshtanie}.
                </p>
                <div className="pmA-butoni is-sreda">
                  <Link href="/booking" className="pm-btn">
                    {PRIZIV.buton}
                  </Link>
                  <Link href={f.stalb} className="pm-btn-sec">
                    Виж услугата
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
