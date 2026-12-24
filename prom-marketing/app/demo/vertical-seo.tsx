import { PRIZIV } from "@/lib/site/priziv";
import Link from "next/link";
import { PM_KLAS } from "@/app/v2/pm";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqSchema, graph, serviceSchema, webPageSchema } from "@/lib/seo/schema";
import { ORG } from "@/lib/seo/site";
import { SEO_DESC, VERTICALS, VERTICAL_SEO, VERTICAL_ORDER, type Vertical } from "./verticals";
import st from "./hub.module.css";

/* =====================================================================
   Сървърно съдържание за браншовите демота.

   ЗАЩО СЪЩЕСТВУВА: `vertical-demo.tsx` е клиентски компонент, който до
   монтиране връща само екран „Зареждам демото…". Проверка на билда на
   27.08.2026 показа, че адресите /demo/<бранш> се отдават на
   търсачките БЕЗ H1 и практически без текст — цялото демо се появява
   едва след като браузърът пусне JavaScript.

   Google в крайна сметка изпълнява скриптове, но AI търсачките почти
   никога не го правят, а и страница с празен първоначален HTML се
   обхожда по-рядко. Затова тук стои истинско сървърно съдържание,
   поставено СЛЕД демото: посетителят вижда демото първо, а роботът
   получава заглавие, текст и въпроси още в първия отговор.

   Демото не е пипано — работи точно както преди.

   22.12.2026: текстът под демото мина от старата тъмна гама в светлата на
   сайта; самото браншово демо си остава със своя вид.
   ===================================================================== */

export function VerticalSeo({ slug }: { slug: Vertical }) {
  const v = VERTICALS[slug];
  const seo = VERTICAL_SEO[slug];
  const path = `/demo/${slug}`;

  // Ротация, а не първите три: при .slice(0,3) едни и същи четири бранша
  // събираха всички вътрешни връзки, а останалите пет оставаха сираци.
  // Тук всеки сочи към следващите три след себе си в кръг.
  const i0 = VERTICAL_ORDER.indexOf(slug);
  const others = [1, 2, 3].map((d) => VERTICAL_ORDER[(i0 + d) % VERTICAL_ORDER.length]);

  return (
    <>
      <JsonLd
        json={graph(
          webPageSchema({
            path,
            name: seo.h1,
            description: SEO_DESC[slug],
            breadcrumbs: [
              { name: "Живо демо", path: "/demo" },
              { name: v.name, path },
            ],
          }),
          serviceSchema({
            path,
            name: seo.h1,
            serviceType: "Business process automation",
            description: seo.answer,
          }),
          faqSchema(path, seo.faq),
        )}
      />

      {/* Секцията е в нормалния поток след .vd-root (min-height:100vh),
          тоест се стига със скролване и не пипа оформлението на демото. */}
      <div data-v2 className={PM_KLAS} style={{ minHeight: 0 }}>
        <section className={`${st.tyalo} ${st.podDemo}`}>
          <div className="v2-wrap">
            <nav aria-label="Трохи" className={st.trohi}>
              <Link href="/">Начало</Link>
              <i>/</i>
              <Link href="/demo">Живо демо</Link>
              <i>/</i>
              <span>{v.name}</span>
            </nav>

            {/* Единственият H1 на страницата — демото отгоре няма свой. */}
            <h1 className="v2-title-plain">{seo.h1}</h1>

            <div className={st.nakratko}>
              <p className={st.etiket}>Накратко</p>
              <p>{seo.answer}</p>
            </div>

            <section className={st.blok}>
              <h2 className="v2-title-plain">Какво поема системата</h2>
              <ul className={`${st.karti} ${st.tri}`}>
                {seo.does.map((d) => (
                  <li key={d.title} className={st.karta}>
                    <h3 className={st.ime}>{d.title}</h3>
                    <p className={st.opis}>{d.text}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className={st.blok}>
              <h2 className="v2-title-plain">Какво остава на човека</h2>
              <p className={st.pod}>{seo.human}</p>
            </section>

            <section className={st.blok}>
              <h2 className="v2-title-plain">Чести въпроси</h2>
              <div className={st.vaprosi}>
                {seo.faq.map((f) => (
                  <details key={f.q} className={st.vapros}>
                    <summary>{f.q}</summary>
                    <p>{f.a}</p>
                  </details>
                ))}
              </div>
            </section>

            <section className={st.blok}>
              <h2 className="v2-title-plain">Демота за други браншове</h2>
              <div className={`${st.karti} ${st.tri}`}>
                {others.map((k) => (
                  <Link key={k} href={`/demo/${k}`} className={st.karta}>
                    <span className={st.ime}>{VERTICALS[k].name}</span>
                    <span className={st.opis}>{VERTICALS[k].card}</span>
                  </Link>
                ))}
              </div>
            </section>

            <section className={st.pokana}>
              <h2 className="v2-title-plain">Да го направим за твоя бизнес</h2>
              <p className={st.pod}>
                Демото отгоре е с примерни данни. На консултацията минаваме през твоите процеси и
                казваме кой да тръгне пръв.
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
              Виж още: <Link href="/rakovodstva">ръководствата за AI автоматизация</Link> ·{" "}
              <Link href="/ai-agenti">AI агенти</Link> · <Link href="/ai-chatbot">AI чатбот</Link>
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
