import type { Metadata } from "next";
import Link from "next/link";
import { PM_KLAS } from "@/app/v2/pm";
import "@/app/v2/rakovodstva.css";
import "@/app/v2/video.css";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { Glava3D } from "@/components/scena3d/Glava3D";
import { JsonLd } from "@/components/seo/JsonLd";
import { KartaFilm } from "@/components/seo/video/KartaFilm";
import { stranitsaHab } from "@/components/seo/video/shema";
import { FILMI, TEMI_VIDEO, filmiPoTema } from "@/lib/seo/filmi";
import { graph } from "@/lib/seo/schema";
import { abs } from "@/lib/seo/site";
import { withSocial } from "@/lib/seo/social";
import { PRIZIV } from "@/lib/site/priziv";

/* Хъбът на филмите: плейлисти по тема, най-новият филм пръв навсякъде.
   Нов филм в lib/seo/filmi.ts се появява сам. Всички връзки са в HTML-а. */

const PATH = "/video";
const TITLE = "AI видео уроци на български: AI за бизнеса с тестове";
const DESCRIPTION =
  `${FILMI.length} видеа за AI за бизнеса на български: фактури, договори, оферти, имейли и гласови агенти. ` +
  "Към всяко има текст с резултата, към повечето и готово задание.";

export const metadata: Metadata = withSocial({
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: abs(PATH) },
  openGraph: { type: "website", locale: "bg_BG", url: abs(PATH), title: TITLE, description: DESCRIPTION },
});

const TEMI = TEMI_VIDEO.map((t) => ({ ...t, filmi: filmiPoTema(t.kluch) })).filter((t) => t.filmi.length);

export default function Page() {
  const [nov] = FILMI;
  return (
    <>
      <JsonLd json={graph(stranitsaHab({ path: PATH, name: TITLE, description: DESCRIPTION }))} />

      <div data-v2 className={PM_KLAS}>
        <NavbarV2 light />

        <main data-v2 id="top" className="pmA">
          <section className="v2-section pmA-geroy pmA-meko fv-geroy is-hub">
            <div className="v2-wrap fv-hub-mreja">
              <div>
                <nav aria-label="Трохи" className="pmA-trohi">
                  <Link href="/">Начало</Link>
                  <span aria-hidden>/</span>
                  <span>Видео</span>
                </nav>
                <h1 className="pm-hero-h1">
                  AI видео уроци на <span className="v2-grad">български</span>
                </h1>
                <p className="pm-hero-sub">
                  Давам на AI задача, каквато има всяка фирма, и показвам какво излезе, включително
                  когато сгреши. Под всяко видео резултатът е описан с
                  думи, а при повечето има и задание за копиране.
                </p>
                <nav aria-label="Теми" className="rk-chipove">
                  {TEMI.map((t) => (
                    <a key={t.kluch} href={`#${t.kluch}`}>
                      {t.ime} <span>{t.filmi.length}</span>
                    </a>
                  ))}
                </nav>
              </div>
              <div className="fv-hub-nov">
                <h2>Най-новото</h2>
                <KartaFilm f={nov} vid="golyama" parva />
              </div>
            </div>
          </section>

          {TEMI.map((t, i) => {
            const [parvi, ...ostanali] = t.filmi;
            return (
              <section
                key={t.kluch}
                id={t.kluch}
                className={`v2-section fv-tema ${i === 2 ? "pm-tamno" : i % 2 ? "pmA-meko" : ""}`}
              >
                <div className="v2-wrap">
                  <div className="rk-tema-glava">
                    <h2 className="v2-title-plain">{t.ime}</h2>
                    <p className="pmA-tekst">{t.opisanie}</p>
                  </div>
                  <div className="fv-pleylist">
                    <KartaFilm f={parvi} vid="golyama" />
                    <div className="fv-red">
                      {ostanali.map((f) => (
                        <KartaFilm key={f.slug} f={f} vid="red" />
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            );
          })}

          <section className="v2-section">
            <div className="v2-wrap text-center">
              <Glava3D vid="sreshta" className="is-krai">
                <h2 className="v2-title-plain">Твоята задача може да е следващата</h2>
                <p className="pmA-tekst mx-auto">
                  {PRIZIV.koi}. {PRIZIV.obeshtanie}.
                </p>
                <div className="pmA-butoni is-sreda">
                  <Link href="/booking" className="pm-btn">
                    {PRIZIV.buton}
                  </Link>
                  <Link href="/rakovodstva" className="pm-btn-sec">
                    Виж ръководствата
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
