"use client";

/* eslint-disable @next/next/no-img-element -- скрийншотите са малки и оптимизирани предварително */
import { useState } from "react";
import o from "./osnova.module.css";
import st from "./sekcii.module.css";
import { GOOGLE, IMG } from "./danni";
import { OTZIVI, OTZIVI_STAT, type Otziv } from "./otzivi-danni";
import { AiTochka } from "./AiTochka";

const TEMI: { id: string; ime: string; re: RegExp }[] = [
  { id: "hlyab", ime: "Хлябът", re: /хляб|хлеб|квас|козунак|мекиц|питк|bread/i },
  { id: "skara", ime: "Скарата", re: /скар|кебап|кюфт|наденич|beef|meat|меса/i },
  { id: "hora", ime: "Хората", re: /любезн|персонал|обслужван|приветлив|гостоприем|екип|продавачка|собственици|friendly|people|service/i },
  { id: "mezeta", ime: "Сухите мезета", re: /сланин|колбас|мезе|деликатес|луканк|салам/i },
  { id: "pat", ime: "За път", re: /път|маршрут|минава|спряхме|отбиете|Видин|почивка/i },
];

function Karta({ x }: { x: Otziv }) {
  const [cyal, setCyal] = useState(false);
  const dalag = x.tekst.length > 200;
  return (
    <li className={st.otziv}>
      <div className={st.otzivGlava}>
        <span className={st.inicial} aria-hidden="true">{x.ime.trim()[0].toUpperCase()}</span>
        <span>
          <b>{x.ime}</b>
          <small>
            <span aria-label="5 от 5 звезди">★★★★★</span> · {x.data.replace("Редактирано: ", "")}
          </small>
        </span>
      </div>
      <p className={st.otzivTekst} data-svit={dalag && !cyal ? true : undefined}>{x.tekst}</p>
      {dalag && (
        <button type="button" className={st.oshte} aria-expanded={cyal} onClick={() => setCyal(!cyal)}>
          {cyal ? "По-малко" : "Още"}
        </button>
      )}
      <p className={st.otzivIzt}>
        {x.obekt === "kashta" ? "Месарска къща Марков 1991" : "Магазин и Скара"} · Google
        {x.preveden && " · Преведено от Google"}
        {x.angliyski && " · на английски"}
      </p>
    </li>
  );
}

/** Истинските отзиви от Google с филтри по тема. Без измислени и без редакция на текста. */
export function Otzivi() {
  const [tema, setTema] = useState<string | null>(null);
  const [vsichki, setVsichki] = useState(false);
  const re = TEMI.find((t) => t.id === tema)?.re;
  const spisak = re ? OTZIVI.filter((x) => re.test(x.tekst)) : OTZIVI;
  const pokazani = vsichki ? spisak : spisak.slice(0, 8);

  return (
    <section id="otzivi" className={st.otzivi} aria-labelledby="otzivi-h">
      <div className={o.vatreshno}>
        <AiTochka etiket="Отговори на отзивите" tekst="Всяка сутрин AI-то пише чернова на отговор за новите отзиви в Google. Ти я одобряваш с едно натискане и тя излиза под отзива." style={{ top: -30, right: 0 }} desno />
        <h2 id="otzivi-h" className={`${o.h2} ${st.tamno}`}>Какво казват хората в Google</h2>
        <div className={st.chisla}>
          <p><b>{OTZIVI_STAT.obshto}</b> отзива</p>
          <p><b>{OTZIVI_STAT.petZvezdi}</b> с ★★★★★</p>
          <p className={st.chislaMalko}>
            Месарска къща Марков 1991 · {OTZIVI_STAT.kashta.reiting} ★ от {OTZIVI_STAT.kashta.broi}
            <br />
            Магазин и Скара · {OTZIVI_STAT.skara.reiting} ★ от {OTZIVI_STAT.skara.broi}
          </p>
        </div>

        <div className={st.filtri} role="group" aria-label="Покажи отзивите за">
          <button type="button" className={st.filtar} aria-pressed={tema === null} onClick={() => setTema(null)}>Всички</button>
          {TEMI.map((t) => (
            <button key={t.id} type="button" className={st.filtar} aria-pressed={tema === t.id} onClick={() => { setTema(t.id); setVsichki(false); }}>
              {t.ime}
            </button>
          ))}
        </div>
        <p className={st.broiFiltar} aria-live="polite">{spisak.length} отзива{tema ? ` за ${TEMI.find((t) => t.id === tema)?.ime.toLowerCase()}` : " с текст и 5 звезди"}</p>

        <ul className={st.otzivSpisak}>
          {pokazani.map((x) => (
            <Karta key={x.ime + x.obekt} x={x} />
          ))}
        </ul>
        {!vsichki && spisak.length > 8 && (
          <button type="button" className={`${o.btn} ${st.centar}`} onClick={() => setVsichki(true)}>
            Покажи всички {spisak.length}
          </button>
        )}

        <div className={st.skrinshoti}>
          <p className={st.skrinZagl}>Ето ги в Google</p>
          <img src={`${IMG}/g-irena-malinova.webp`} alt="Скрийншот от Google Карти: отзивът на Ирена Малинова с 5 звезди" width={760} height={494} loading="lazy" />
          <img src={`${IMG}/g-tihomir-todorov.webp`} alt="Скрийншот от Google Карти: отзивът на Tihomir Todorov с 5 звезди" width={760} height={463} loading="lazy" />
        </div>
        <div className={st.btnRed}>
          <a className={o.btn} href={GOOGLE.kashta} target="_blank" rel="noopener noreferrer">Виж всички в Google: магазинът</a>
          <a className={`${o.btn} ${st.btnTamen}`} href={GOOGLE.skara} target="_blank" rel="noopener noreferrer">Виж всички в Google: скарата</a>
        </div>
      </div>
    </section>
  );
}
