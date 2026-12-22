import Image from "next/image";
import st from "./bni.module.css";
import type { Chovek, OtzivId, Uau } from "./hora";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";
import { TEMA_BNI } from "@/components/scena3d/demo/raztvorki";

const TEL = "+359877399963";
const TEL_TEKST = "0877 399 963";
const SRESHTA = "https://promarketing.pw/sreshta";
const VIBER = "viber://chat?number=%2B359877399963";

/* Само разрешените видео отзиви (/otzivi/video). Строителят е замъглен по негово желание. */
const OTZIVI: Record<OtzivId, { citat: string; koi: string; kakvo: string; belezhka?: string }> = {
  ivo: {
    citat: "В момента времето е сведено до под две минути.",
    koi: "Иво · кредитен консултант, Плевен",
    kakvo: "AI система за заявките му. Договор с клиент за под 2 минути.",
  },
  neli: {
    citat: "Определено много по-бързо стават нещата.",
    koi: "Нели · основател на B2B платформа",
    kakvo: "AI асистентът ѝ беше готов за 3–4 работни дни.",
  },
  stroitel: {
    citat: "За месец имам 50–60 запитвания. Допреди това получавах 3–4 на месец.",
    koi: "Клиент · строи еднофамилни къщи",
    kakvo: "Реклама и система за запитванията.",
    belezhka: "Лицето е скрито по негово желание.",
  },
};

function Telefon({ uau }: { uau: Uau }) {
  if (uau.vid === "chat") {
    return (
      <figure className={st.tel} aria-label="Примерен разговор с AI асистента">
        <div className={st.telEkran}>
          <div className={st.telGore}>
            <span className={st.telKanal}>{uau.kanal}</span>
            <span className={st.telChas}>{uau.chas}</span>
          </div>
          <ol className={st.balonchta}>
            {uau.redove.map((r, i) => (
              <li key={i} className={r.k === "ai" ? st.balonAi : st.balonKlient}>
                {r.k === "ai" ? <span className={st.balonKoi}>🤖 AI асистент</span> : null}
                {r.t}
              </li>
            ))}
          </ol>
          <p className={st.telKrai}>{uau.krai}</p>
        </div>
        <figcaption className={st.etiket}>Примерен разговор · 🤖 AI асистент</figcaption>
      </figure>
    );
  }
  return (
    <figure className={st.tel} aria-label="Примерен сутрешен отчет">
      <div className={st.telEkran}>
        <div className={st.telGore}>
          <span className={st.telKanal}>{uau.zaglavie}</span>
        </div>
        <ul className={st.otchet}>
          {uau.redove.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
        <p className={st.telKrai}>{uau.krai}</p>
      </div>
      <figcaption className={st.etiket}>Примерен отчет · числата са примерни</figcaption>
    </figure>
  );
}

export function BniStranica({ c }: { c: Chovek }) {
  return (
    <div className={st.koren}>
      <style>{"html,body{background:#f6f5f2;color-scheme:light}"}</style>
      <header className={st.hero}>
        <div className={`${st.obvivka} ${st.heroRed}`}>
          <div className={`${st.heroTekst} ${dk.gore}`}>
            <p className={st.nad}>
              За {c.ime} · {c.firma} · {c.bransh}
            </p>
            <h1 className={st.h1}>{c.h1}</h1>
            <DemoDiorama tema={TEMA_BNI[c.slug] ?? "b2b"} ton="svetlo" kade="telefon" className={dk.podH1} />
            <p className={st.pod}>{c.pod}</p>
            <a href="#idei" className={`${st.btn} ${st.btnGlaven}`}>
              ▼ Вижте 4-те идеи
            </a>
          </div>
          <div className={dk.kolona}>
            <DemoDiorama tema={TEMA_BNI[c.slug] ?? "b2b"} ton="svetlo" kade="desktop" />
            <Telefon uau={c.uau} />
          </div>
        </div>
      </header>

      <main className={st.obvivka}>
        <section id="idei" aria-labelledby="idei-z" className={st.sekcia}>
          <h2 id="idei-z" className={st.h2}>
            4 идеи за {c.kade}
          </h2>
          <ol className={st.idei}>
            {c.idei.map((d, i) => (
              <li key={d.z} className={st.ideja}>
                <span className={st.ideaNomer}>{i + 1}</span>
                <div>
                  <h3 className={st.ideaZ}>{d.z}</h3>
                  <p className={st.ideaT}>{d.t}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {c.osobeno ? (
          <section aria-labelledby="osobeno-z" className={`${st.sekcia} ${st.osobeno}`}>
            <h2 id="osobeno-z" className={st.h2}>
              {c.osobeno.z}
            </h2>
            <ul className={st.osobenoSpisak}>
              {c.osobeno.redove.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="demo-z" className={st.sekcia}>
          <h2 id="demo-z" className={st.h2}>
            Вижте го на живо
          </h2>
          <p className={st.sekciaPod}>Демо страници с примерни данни. Отварят се от телефона.</p>
          <ul className={st.demota}>
            {c.demota.map((d) => (
              <li key={d.href}>
                <a href={d.href} className={st.demo} target="_blank" rel="noopener">
                  <span className={st.demoIme}>▶︎ {d.ime}</span>
                  <span className={st.demoOpis}>{d.opis}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="otzivi-z" className={st.sekcia}>
          <h2 id="otzivi-z" className={st.h2}>
            Какво казват наши клиенти
          </h2>
          <ul className={st.otzivi}>
            {c.otzivi.map((id) => {
              const o = OTZIVI[id];
              return (
                <li key={id} className={st.otziv}>
                  <video
                    className={st.video}
                    src={`/otzivi/video/${id}.mp4`}
                    poster={`/otzivi/video/${id}.jpg`}
                    controls
                    preload="none"
                    playsInline
                    width={540}
                    height={960}
                  />
                  <div className={st.otzivTyalo}>
                    <p className={st.citat}>„{o.citat}“</p>
                    <p className={st.koi}>{o.koi}</p>
                    <p className={st.kakvo}>{o.kakvo}</p>
                    {o.belezhka ? <p className={st.belezhka}>{o.belezhka}</p> : null}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className={st.sekciaPod}>Видео отзиви, числата са по думите на клиентите.</p>
        </section>

        <p className={st.primerno}>
          Разговорите и отчетите на тази страница са примерни. В системата влизат Вашите клиенти, цени и документи.
        </p>

        <section className={st.krai} aria-labelledby="krai-z">
          <Image
            src="/images/ivailo/IMG_7318.jpeg"
            alt="Ивайло Петев"
            width={112}
            height={112}
            sizes="112px"
            className={st.snimka}
          />
          <div>
            <h2 id="krai-z" className={st.kraiZ}>
              Да го видите с Вашите данни?
            </h2>
            <p className={st.kraiTekst}>
              Записвате 60 минути с мен и Ви показвам всичко на живо. Ивайло Петев, ProMarketing.
            </p>
            <div className={st.butoni}>
              <a href={SRESHTA} className={`${st.btn} ${st.btnZlaten}`} target="_blank" rel="noopener noreferrer">
                📅 Запишете час с мен
              </a>
              <a href={`tel:${TEL}`} className={`${st.btn} ${st.btnKontur}`}>
                📞 {TEL_TEKST}
              </a>
              <a href={VIBER} className={`${st.btn} ${st.btnKontur}`}>
                💬 Пишете ми във Viber
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className={st.dolu}>
        <div className={st.obvivka}>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</div>
      </footer>
    </div>
  );
}
