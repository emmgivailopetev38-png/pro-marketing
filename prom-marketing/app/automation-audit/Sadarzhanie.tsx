/* /automation-audit: какво гледаме, как протича, какво получаваш, за кого е и
   въпросите. Фактите са тези, които сайтът вече казва (стъпка „Одит на
   процесите“ в /ai-avtomatizacia, /booking и формата на тази страница):
   без цени и без обещания за резултат. */
import Link from "next/link";
import { Check, FileText, Inbox, Keyboard, Phone, PieChart, Receipt, X } from "lucide-react";
import { Glava3D } from "@/components/scena3d/Glava3D";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqSchema, graph, webPageSchema } from "@/lib/seo/schema";
import { SAIT_TEL_DISPLAY, SAIT_TEL_HREF } from "@/lib/site/kontakt";
import { nb } from "@/lib/site/tipografia";
import { DA, GLEDAME, NE, REDOVE, STAPKI, VAPROSI, VREME } from "./tekstove";
import "@/app/v2/drugi.css";

const PATH = "/automation-audit";
const IKONI = [Inbox, FileText, Receipt, Keyboard, Phone, PieChart];

export function Sadarzhanie() {
  return (
    <>
      <JsonLd
        json={graph(
          webPageSchema({
            path: PATH,
            name: "Безплатен AI одит на бизнес процесите",
            description:
              "60-минутен безплатен одит: кои процеси в бизнеса губят най-много време и кои се автоматизират първи.",
            breadcrumbs: [{ name: "AI одит", path: PATH }],
          }),
          faqSchema(PATH, VAPROSI),
        )}
      />

      <section className="v2-section vc-meko">
        <div className="v2-wrap">
          <h2 className="v2-title-plain">Какво гледаме в одита</h2>
          <p className="pmA-tekst !mt-4">
            {nb(
              "Одитът е разговор за това къде отива времето във фирмата ти и кое от тази работа може да върви само с изкуствен интелект. Минаваме процес по процес и записваме колко часа седмично отнема всеки и кой го върши.",
            )}
          </p>
          <ul className="dr-gledame">
            {GLEDAME.map((g, i) => {
              const Ikona = IKONI[i];
              return (
                <li key={g.ime}>
                  <i aria-hidden>
                    <Ikona />
                  </i>
                  <div>
                    <h3>{g.ime}</h3>
                    <p>{nb(g.text)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="v2-section">
        <div className="v2-wrap">
          <h2 className="v2-title-plain">Как протича и колко време отнема</h2>
          <ol className="dr-vreme">
            {VREME.map((v) => (
              <li key={v.kade}>
                <b>{v.kade}</b>
                <h3>{v.ime}</h3>
                <p>{nb(v.text)}</p>
              </li>
            ))}
          </ol>
          <h3 className="v2-title-plain !mt-12 !text-[clamp(22px,1.4vw+16px,30px)]">Какво правим в тези 60 минути</h3>
          <ol className="dr-stapki">
            {STAPKI.map((s, i) => (
              <li key={s.ime}>
                <b aria-hidden>{i + 1}</b>
                <i aria-hidden />
                <div>
                  <h3>{s.ime}</h3>
                  <p>{nb(s.text)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="v2-section vc-meko">
        <div className="v2-wrap pmA-dva">
          <div>
            <h2 className="v2-title-plain">Какво получаваш накрая</h2>
            <p className="pmA-tekst !mt-4">
              {nb(
                "Писмен списък на процесите: колко часа изяжда всеки, кой се автоматизира лесно и кой не си струва. Списъкът остава при теб, независимо дали ще работим заедно.",
              )}
            </p>
          </div>
          <figure className="dr-list">
            <table>
              <thead>
                <tr>
                  <th scope="col">Процес</th>
                  <th scope="col">Часове седмично</th>
                  <th scope="col">Кога</th>
                </tr>
              </thead>
              <tbody>
                {REDOVE.map((r) => (
                  <tr key={r.proces}>
                    <td>{nb(r.proces)}</td>
                    <td>
                      <i aria-label="попълва се на разговора" role="img" />
                    </td>
                    <td>
                      <em>{r.koga}</em>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <figcaption>
              {nb("Образец без числа. Твоите ги записваме по време на разговора и редът се получава от тях.")}
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="v2-section">
        <div className="v2-wrap">
          <h2 className="v2-title-plain">За кого е одитът и за кого не е</h2>
          <div className="dr-koy">
            <div className="is-da">
              <h3>Ще ти е полезен, ако</h3>
              <ul>
                {DA.map((t) => (
                  <li key={t}>
                    <Check aria-hidden />
                    <span>{nb(t)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="is-ne">
              <h3>Не е за теб, ако</h3>
              <ul>
                {NE.map((t) => (
                  <li key={t}>
                    <X aria-hidden />
                    <span>{nb(t)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <Glava3D vid="vapros" className="is-tesen is-vtora is-gore">
            <h2 className="v2-title-plain">Чести въпроси</h2>
          </Glava3D>
          <div className="mt-5 grid max-w-[820px] gap-2.5">
            {VAPROSI.map((f) => (
              <details key={f.q} className="v2-card vc-vapros">
                <summary>
                  {nb(f.q)}
                  <span aria-hidden>+</span>
                </summary>
                <p>{nb(f.a)}</p>
              </details>
            ))}
          </div>

          <p className="pmA-malko">
            Още преди разговора:{" "}
            <Link href="/ai-avtomatizacia" className="pmA-vrazka">
              какво е AI автоматизация
            </Link>
            ,{" "}
            <Link href="/rakovodstva/kolko-struva-ai-avtomatizacia" className="pmA-vrazka">
              колко струва на пазара
            </Link>{" "}
            и{" "}
            <Link href="/demo" className="pmA-vrazka">
              живото демо
            </Link>
            . Или направо на телефона:{" "}
            <a href={SAIT_TEL_HREF} className="pmA-vrazka">
              {SAIT_TEL_DISPLAY}
            </a>
            .
          </p>
        </div>
      </section>
    </>
  );
}
