import { PRIZIV } from "@/lib/site/priziv";
import { withSocial } from "@/lib/seo/social";
import Link from "next/link";
import { PM_KLAS } from "@/app/v2/pm";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { DemoHub } from "./demo-hub";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqSchema, graph, serviceSchema, webPageSchema } from "@/lib/seo/schema";
import { VERTICALS, VERTICAL_ORDER } from "./verticals";
import { ORG } from "@/lib/seo/site";
import st from "./hub.module.css";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";

/* =====================================================================
   Хъбът на живото демо.

   До 27.08.2026 `/demo` беше изцяло клиентска страница: сървърът връщаше
   празен екран, а вътре имаше ДЕСЕТ H1 наведнъж, които се появяваха едва
   след като браузърът пусне JavaScript. За търсачките страницата не
   съществуваше, а за екранните четци беше нечетима.

   Демото остава непокътнато — просто вече стои в клиентски компонент,
   а страницата е сървърна и носи заглавие, текст и връзки към десетте
   бранша. Тези връзки са и единственият начин браншовите демота изобщо
   да бъдат открити от Google.
   ===================================================================== */

const PATH = "/demo";
const TITLE = "Живо демо на AI система за бизнес — 10 бранша";
const DESCRIPTION =
  "Интерактивно демо на AI система за бизнес: CRM, чат, обаждания, документи и отчети " +
  "в движение. Отделно демо за десет бранша, без регистрация.";

export const metadata = withSocial({
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: PATH },
});

const FAQ = [
  {
    q: "Демото с истински данни ли работи?",
    a: "Не — данните вътре са примерни, за да може да се пипа свободно, без да се пипа ничий бизнес. Логиката, потокът и екраните обаче са същите, които клиентите използват в реална работа.",
  },
  {
    q: "Трябва ли регистрация?",
    a: "Не. Демото се отваря директно и не иска нито имейл, нито телефон. Ако след това искаш да го видиш върху своите процеси, това става на консултация.",
  },
  {
    q: "Мога ли да получа същото за моя бранш, ако го няма тук?",
    a: "Да. Десетте са най-често търсените, но системата се сглобява по процеси, не по бранш. На консултацията минаваме през твоите и казваме кое се пренася наготово и кое се строи.",
  },
  {
    q: "Колко време отнема, докато такава система заработи при мен?",
    a: "Първият процес — 2 до 4 седмици. Свързаната система с CRM, чат, телефон и отчети обикновено се разгръща за 3 до 6 месеца, по един процес наведнъж, без бизнесът да спира.",
  },
];

export default function Page() {
  return (
    <>
      <JsonLd
        json={graph(
          webPageSchema({
            path: PATH,
            name: TITLE,
            description: DESCRIPTION,
            breadcrumbs: [{ name: "Живо демо", path: PATH }],
          }),
          serviceSchema({
            path: PATH,
            name: "AI операционна система за бизнес",
            serviceType: "Business software demo",
            description: DESCRIPTION,
          }),
          {
            "@type": "ItemList",
            "@id": "https://promarketing.pw/demo#list",
            name: "Браншови демота",
            itemListElement: VERTICAL_ORDER.map((k, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `https://promarketing.pw/demo/${k}`,
              name: VERTICALS[k].name,
            })),
          },
          faqSchema(PATH, FAQ),
        )}
      />

      {/* 22.12.2026: страницата мина в общата визия (меню, светла гама, футър). Самото табло
          остава тъмно в рамка: то е демото. Заглавието е над него, а текстът „Демото отгоре…“ под него. */}
      <div data-v2 className={PM_KLAS}>
        <NavbarV2 light />
        <main data-v2>
          <section className={st.geroy}>
            <div className="v2-wrap">
              <DemoDiorama tema="b2b" kade="desktop" className={dk.plava} />
              <nav aria-label="Трохи" className={st.trohi}>
                <Link href="/">Начало</Link>
                <i>/</i>
                <span>Живо демо</span>
              </nav>
              <h1 className="pm-hero-h1">Живо демо на AI система за бизнес</h1>
              <DemoDiorama tema="b2b" kade="telefon" className={dk.podH1} />
              <div className={dk.sled} />
            </div>
          </section>

          <div className={st.tablo}>
            <div className="v2-wrap">
              <div className={st.ramka}>
                <DemoHub />
              </div>
            </div>
          </div>

          <div className={st.tyalo}>
            <div className="v2-wrap">
              <div className={st.nakratko}>
                <p className={st.etiket}>Накратко</p>
                <p>
                  Демото отгоре е работеща система с примерни данни: CRM, чат с клиенти, обаждания,
                  документи, реклами и отчети, свързани в един поток. Пускаш автоматизациите и
                  гледаш какво се случва, без регистрация и без да оставяш данни.
                </p>
              </div>

              <section className={st.blok}>
                <h2 className="v2-title-plain">Демо за твоя бранш</h2>
                <p className={st.pod}>
                  Всеки бранш има свои процеси и свои тесни места. Затова има отделно демо за десет от
                  тях — със сцените, които реално се случват в този бизнес.
                </p>
                <div className={`${st.karti} ${st.pet}`}>
                  {VERTICAL_ORDER.map((k) => (
                    <Link key={k} href={`/demo/${k}`} className={st.karta}>
                      <span className={st.ime}>{VERTICALS[k].name}</span>
                      <span className={st.opis}>{VERTICALS[k].card}</span>
                    </Link>
                  ))}
                </div>
              </section>

              <section className={st.blok}>
                <h2 className="v2-title-plain">Чести въпроси за демото</h2>
                <div className={st.vaprosi}>
                  {FAQ.map((f) => (
                    <details key={f.q} className={st.vapros}>
                      <summary>{f.q}</summary>
                      <p>{f.a}</p>
                    </details>
                  ))}
                </div>
              </section>

              <section className={st.pokana}>
                <h2 className="v2-title-plain">Същото, но с твоите процеси</h2>
                <p className={st.pod}>
                  На консултацията минаваме през това, което се повтаря при теб, и казваме кой процес
                  да тръгне пръв. Списъкът остава при теб независимо какво решиш.
                </p>
                <div className={st.butoni}>
                  <Link href="/booking" className="v2-btn v2-btn-primary">
                    {PRIZIV.buton}
                  </Link>
                  <Link href="/ai-avtomatizacia" className="v2-btn">
                    Виж услугата
                  </Link>
                </div>
                <p className={st.kontakt}>
                  {ORG.city}, България · {ORG.phoneDisplay}
                </p>
              </section>

              <p className={st.oshte}>
                Виж още: <Link href="/rakovodstva">ръководства за AI автоматизация</Link> ·{" "}
                <Link href="/ai-crm">AI CRM система</Link> · <Link href="/glasov-ai-agent">гласов AI агент</Link> ·{" "}
                <Link href="/demo/protokol">протокол за пожароизвестяване от телефона</Link> ·{" "}
                {/* статична страница (public/demo/obshtina), затова обикновен линк */}
                <a href="/demo/obshtina">AI за общини</a>
              </p>
            </div>
          </div>
        </main>
        <FooterV2 light />
      </div>
    </>
  );
}
