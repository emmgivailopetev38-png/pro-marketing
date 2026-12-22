/* ---------------------------------------------------------------------------
   KonsultaciaUebinar — безплатният стратегически разговор на домейна на уебинара
   (https://ivailopetev.com/konsultacia, вътре /na-zhivo/konsultacia).

   Ивайло, 07.12.2026: рекламата „Стратегически разговор“ за програмата „Пари с AI“
   води тук — на домейна и лендинга на уебинара, с уебинарния пиксел
   (29198929629764170, MetaPixel го зарежда по хоста). Старият адрес
   promarketing.pw/konsultacia пренасочва насам (proxy.ts).

   Текстовете са 1:1 от components/direktna/KonsultaciaLanding.tsx — одобрени от
   Ивайло, не се пренаписват. Визията е на лендинга на уебинара (na-zhivo.css,
   Montserrat): лента с Ивайло отгоре, светло зелено / бяло / тъмно зелено по
   секции, червено само по бутоните. Мобилното е главното (рекламата е телефон).
   Ивайло, 07.12.2026 вечер: „там не трябва да са моите видеа, а само отзиви от
   хората, които сме заснемали, от доволни клиенти. Качи всички отзиви“ → двете
   рекламни видеа (D5/K9) отпаднаха; веднага след заглавието са ВСИЧКИ видео
   отзиви от лендинга на уебинара (NA_ZHIVO.dokazatelstvo.video, `na: true`) в
   пълния им вид — Кати, Иво, Нели и строителят (със скрито лице).
--------------------------------------------------------------------------- */
import { Glava3D } from "@/components/scena3d/Glava3D";
import Image from "next/image";
import { VSL_VIDEO_ID, VslStickyCta } from "@/components/vsl/VslPlayer";
import { LeadForma } from "@/components/direktna/LeadForma";
import { ViewContentPixel } from "@/components/direktna/ViewContentPixel";
import { NA_ZHIVO } from "@/lib/uebinar/na-zhivo";
import { UEBINAR_PIXEL_ID } from "@/lib/uebinar/domen";

const FORM_ID = "forma";

/** Всички заснети отзиви на доволни клиенти — същите хора и подписи като на лендинга на уебинара. */
const OTZIVI = NA_ZHIVO.dokazatelstvo.video.filter((v) => v.na);

const ZA_KOGO = [
  "Имаш стабилна работа и искаш нещо отгоре, което да расте",
  "Можеш да отделиш по час-два вечер, редовно",
  "Искаш умение, не схема",
];

export function KonsultaciaUebinar() {
  return (
    <div className="nz nzk">
      <ViewContentPixel contentName="konsultacia" />

      {/* Лентата отгоре — Ивайло (снимка и име), като тъмнозелената лента на лендинга. */}
      <header className="nzk-head">
        <div className="nz-wrap nzk-avtor">
          <Image
            src="/images/ivailo/IMG_7318.jpeg"
            alt="Ивайло Петев"
            width={896}
            height={1152}
            sizes="44px"
            priority
            className="nzk-snimka"
          />
          <span>Ивайло Петев</span>
        </div>
      </header>

      <main>
        {/* Заглавието — id-то е за лентата отдолу: щом излезе от екрана, тя се показва. */}
        <section id={VSL_VIDEO_ID} className="nz-hero nzk-hero">
          <div className="nz-wrap nz-center">
            <p className="nz-pill">Безплатен стратегически разговор</p>
            <h1 className="nz-h1">
              Искаш втори доход, <mark>но нямаш време</mark> за втора работа?
            </h1>
            <p className="nz-sub">
              Остави си име, имейл и телефон. Екипът ми ти звъни същия или следващия работен ден, говорите 10 минути и разбираш
              дали това е за теб. Безплатно е и не те задължава с нищо.
            </p>
            <a href={`#${FORM_ID}`} className="nz-btn nzk-cta">
              Искам разговора ↓
            </a>
          </div>
        </section>

        {/* Отзивите на доволните клиенти — само те, без рекламните видеа. Без autoplay — по клик. */}
        {OTZIVI.length > 0 && (
          <section className="nz-sec nzk-sec" aria-labelledby="otzivi-zaglavie">
            <div className="nz-wrap nz-center">
              <Glava3D vid="otziv">
                <h2 id="otzivi-zaglavie" className="nz-h2">
                  Вече са доволни. Чуй ги на видео
                </h2>
                <p className="nz-lead">Истински отзиви от срещите ни. Във всяко видео говори самият човек.</p>
              </Glava3D>
              <div className="nz-votzivi nzk-otzivi">
                {OTZIVI.map((o) => (
                  <figure key={o.id}>
                    <p className="nz-otz-kontekst">{o.kontekst}</p>
                    <video controls preload="none" playsInline poster={o.poster} src={o.src} />
                    <figcaption>
                      <strong>{o.koi}</strong>
                      <span>{o.usluga}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
              <p className="nz-bez">
                Без да напускаш работата си, без да звъниш на непознати, без начален капитал за стока и склад.
              </p>
            </div>
          </section>
        )}

        {/* За кого е */}
        <section className="nz-sec nz-soft nzk-sec">
          <div className="nz-wrap nz-narrow">
            <div className="nzk-karta">
              <Glava3D vid="spisak" className="is-tesen">
                <h2 className="nz-h2">За кого е</h2>
                <ul className="nzk-spisak">
                  {ZA_KOGO.map((p) => (
                    <li key={p}>
                      <span className="nzk-znak" aria-hidden>
                        ✓
                      </span>
                      {p}
                    </li>
                  ))}
                </ul>
                <h3 className="nzk-ne-zaglavie">За кого не е</h3>
              </Glava3D>
              <ul className="nzk-spisak nzk-ne">
                <li>
                  <span className="nzk-znak" aria-hidden>
                    ✕
                  </span>
                  Търсиш бързи пари без усилие — това не е за теб
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Формата — бялата карта на тъмнозелено, червеният бутон. */}
        <section id={FORM_ID} className="nz-sec nz-dark nzk-sec nzk-forma">
          <div className="nz-wrap nz-narrow">
            <Glava3D vid="obratno" ton="noshtno">
              <div className="nz-center">
                <h2 className="nz-h2">Запази си безплатния разговор</h2>
                <p className="nz-lead">Име, имейл и телефон. Звъним ти същия или следващия работен ден.</p>
              </div>
            </Glava3D>
            <div className="nzk-forma-in">
              <LeadForma stranica="konsultacia" submitLabel="Искам разговора →" vid="uebinar" />
            </div>
          </div>
        </section>
      </main>

      <footer className="nz-foot">
        <div className="nz-wrap nz-center">
          <p className="nz-sign">🌐 petevai.com · promarketing.pw</p>
        </div>
      </footer>

      <VslStickyCta label="Искам разговора" target={FORM_ID} vid="uebinar" />
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img height="1" width="1" style={{ display: "none" }} src={`https://www.facebook.com/tr?id=${UEBINAR_PIXEL_ID}&ev=PageView&noscript=1`} alt="" />
      </noscript>
    </div>
  );
}
