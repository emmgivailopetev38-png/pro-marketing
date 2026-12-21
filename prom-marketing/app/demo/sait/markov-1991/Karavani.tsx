"use client";

/* eslint-disable @next/next/no-img-element -- снимките са оптимизирани предварително */
import { useState, type FormEvent } from "react";
import o from "./osnova.module.css";
import st from "./sekcii2.module.css";
import { IMG, KONTAKT } from "./danni";

const GALERIYA = [
  { f: "karavana-zdrach.webp", w: 1600, h: 740, alt: "Сребристите каравани на Марков 1991 по здрач, с хора пред тезгяха" },
  { f: "skara-plato.webp", w: 900, h: 506, alt: "Плато със скара, наденици и мезета на събитие" },
  { f: "karavana-ploshtad.webp", w: 1000, h: 463, alt: "Караваните на площад вечерта" },
  { f: "servirane.webp", w: 700, h: 1050, alt: "Момиче от екипа поднася чиния със скара" },
  { f: "karavana-tezgyah.webp", w: 900, h: 675, alt: "Клиент пред витрината на караваната с колбасите" },
  { f: "karavana-den.webp", w: 900, h: 675, alt: "Караваната с хладилната витрина на открито, през деня" },
];
const FB = [
  { f: "fb-030.webp", alt: "Екипът на Марков 1991 пред караваната" },
  { f: "fb-010.webp", alt: "Мъж с вдигнат палец пред караваната" },
  { f: "fb-069.webp", alt: "Караваната на площад" },
  { f: "fb-098.webp", alt: "Караваните на централен площад в слънчев ден" },
  { f: "fb-029.webp", alt: "Караваната с хляба" },
  { f: "fb-014.webp", alt: "Кюфтета на скарата" },
];

/** Караваните: истинските снимки от събитията и кратка форма „Покани ни“ (примерна, нищо не се изпраща). */
export function Karavani() {
  const [prateno, setPrateno] = useState(false);
  function prati(e: FormEvent) {
    e.preventDefault();
    setPrateno(true);
  }
  return (
    <section id="karavani" className={`${o.sekciya} ${st.karavani}`} aria-labelledby="kar-h">
      <div className={o.vatreshno}>
        <h2 id="kar-h" className={o.h2}>Караваните идват на празника</h2>
        <p className={o.vavod}>Обикаляме празници, фестивали и изложения със скара, колбаси и хляб. Видиш ли караваните на Марков, значи сме наблизо.</p>
      </div>
      <ul className={st.galeriya} aria-label="Снимки от събитията">
        {GALERIYA.map((g) => (
          <li key={g.f}>
            <img src={`${IMG}/${g.f}`} alt={g.alt} width={g.w} height={g.h} loading="lazy" />
          </li>
        ))}
      </ul>
      <div className={o.vatreshno}>
        <p className={st.fbZagl}>От Facebook страницата ни</p>
        <ul className={st.fbMozaika}>
          {FB.map((g) => (
            <li key={g.f}>
              <img src={`${IMG}/${g.f}`} alt={g.alt} width={360} height={360} loading="lazy" />
            </li>
          ))}
        </ul>

        <div className={st.forma}>
          <h3>Покани ни на твоя празник</h3>
          {prateno ? (
            <p className={st.okGolyamo} role="status">
              Получихме я ✓ Ще ти се обадим. <small>(Концепция: формата е примерна и нищо не е изпратено.)</small>
            </p>
          ) : (
            <form onSubmit={prati} className={st.formaPoleta}>
              <label>
                Дата
                <input type="text" name="data" placeholder="Например 12–14 юни" required />
              </label>
              <label>
                Място
                <input type="text" name="myasto" placeholder="Град и място" required />
              </label>
              <label>
                Колко гости очакваш
                <input type="number" name="gosti" inputMode="numeric" min={1} placeholder="По желание" />
              </label>
              <button type="submit" className={o.btn}>Изпрати поканата</button>
            </form>
          )}
          <p className={st.tihMalko}>
            Ако предпочиташ да говорим: <a href={KONTAKT.georgi.href}>{KONTAKT.georgi.tel}</a>
          </p>
        </div>
      </div>
    </section>
  );
}
