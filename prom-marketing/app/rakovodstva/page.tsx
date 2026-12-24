import { PRIZIV } from "@/lib/site/priziv";
import { Glava3D } from "@/components/scena3d/Glava3D";
import { PM_KLAS } from "@/app/v2/pm";
import type { Metadata } from "next";
import Link from "next/link";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { Scena3D } from "@/components/scena3d/Scena3D";
import { JsonLd } from "@/components/seo/JsonLd";
import { graph, webPageSchema } from "@/lib/seo/schema";
import { GUIDES } from "@/lib/seo/guides";
import { abs } from "@/lib/seo/site";
import { withSocial } from "@/lib/seo/social";

/* Хъбът на ръководствата.

   Стои между началната страница и отделните текстове и върши точно едно
   нещо за търсенето: събира авторитета от вътрешните връзки и го разлива
   към ръководствата. Без такъв хъб всяко ръководство виси само.

   ItemList маркирането отдолу подрежда текстовете за Google — той чете
   реда като приоритет. */

const PATH = "/rakovodstva";
const TITLE = "Ръководства за AI автоматизация на български";
const DESCRIPTION =
  "Практични ръководства за AI автоматизация, AI агенти и автоматизация на бизнес процеси — " +
  "с числа, срокове и честни граници. Писани за българския бизнес.";

export const metadata: Metadata = withSocial({
  // absolute: без него шаблонът лепи марката отгоре и заглавието
  // излиза над 60 знака, тоест Google го реже в ключовата дума.
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: abs(PATH) },
  openGraph: { type: "website", locale: "bg_BG", url: abs(PATH), title: TITLE, description: DESCRIPTION },
});

export default function Page() {
  return (
    <>
      <JsonLd
        json={graph(
          webPageSchema({
            path: PATH,
            name: TITLE,
            description: DESCRIPTION,
            breadcrumbs: [{ name: "Ръководства", path: PATH }],
          }),
          {
            "@type": "ItemList",
            "@id": `${abs(PATH)}#list`,
            name: TITLE,
            itemListElement: GUIDES.map((g, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: abs(`/rakovodstva/${g.slug}`),
              name: g.title,
            })),
          },
        )}
      />

      <div data-v2 className={PM_KLAS}>
        <NavbarV2 light />

        <main data-v2 id="top" className="pmA">
          <section className="v2-section pmA-geroy pmA-meko">
            <div className="v2-wrap pmA-dva is-geroy">
              <div>
                <nav aria-label="Трохи" className="pmA-trohi">
                  <Link href="/">Начало</Link>
                  <span aria-hidden>/</span>
                  <span>Ръководства</span>
                </nav>
                <span className="v2-eyebrow">РЪКОВОДСТВА</span>
                <h1 className="pm-hero-h1">
                  Как се прави <span className="v2-grad">AI автоматизация</span>, без общи приказки
                </h1>
                <p className="pm-hero-sub">
                  Всяко ръководство тук е писано така, че да свърши работа и на човек, който няма
                  да работи с нас. Има числа, срокове и раздел за това къде решението не работи.
                  Тази част обикновено липсва другаде, а е най-полезната.
                </p>
              </div>
              <Scena3D vid="narachnik" razmer="golyama" className="pmA-panel" />
            </div>
          </section>

          <section className="v2-section">
            <div className="v2-wrap">
              <h2 className="sr-only">Всички ръководства</h2>
              <div className="pmA-mreja k3 !mt-0">
                {GUIDES.map((g) => (
                  <Link key={g.slug} href={`/rakovodstva/${g.slug}`} className="v2-card pmA-karta">
                    <p className="pmA-etiket">{g.readMinutes} мин. четене</p>
                    <h3>{g.title}</h3>
                    <p>{g.description}</p>
                    <span className="pmA-vizh">Чети →</span>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          <section className="v2-section pmA-meko">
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
