"use client";

/* eslint-disable @next/next/no-img-element -- <picture> с отделна по-лека снимка за телефон */
import { useCallback, useEffect, useRef, useState } from "react";
import st from "./osnova.module.css";
import { IMG, KONTAKT } from "./danni";

/** Вратата на магазина в снимката на фасадата (дял от ширината и височината на файла). */
const VRATA = { desktop: { x: 0.094, y: 0.66, w: 1600, h: 723 }, telefon: { x: 0.139, y: 0.66, w: 1080, h: 723 } };
const POZ = { x: 0.18, y: 0.6 }; // object-position на фасадата

/** Уау 1: фасадата отвън, при скрол или бутон камерата влиза през вратата в магазина. */
export function Vhod() {
  const ref = useRef<HTMLElement>(null);
  const [vutre, setVutre] = useState(false);
  const [sled, setSled] = useState(false);

  const nameriVratata = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const W = el.clientWidth;
    const H = el.clientHeight;
    const v = W < 640 ? VRATA.telefon : VRATA.desktop;
    const k = Math.max(W / v.w, H / v.h);
    const rw = v.w * k;
    const rh = v.h * k;
    el.style.setProperty("--dx", `${(W - rw) * POZ.x + v.x * rw}px`);
    el.style.setProperty("--dy", `${(H - rh) * POZ.y + v.y * rh}px`);
  }, []);

  const vlez = useCallback(() => {
    nameriVratata();
    requestAnimationFrame(() => setVutre(true));
  }, [nameriVratata]);

  useEffect(() => {
    nameriVratata();
    const priSkrol = () => {
      if (window.scrollY > 16) {
        window.removeEventListener("scroll", priSkrol);
        vlez();
      }
    };
    window.addEventListener("scroll", priSkrol, { passive: true });
    window.addEventListener("resize", nameriVratata);
    return () => {
      window.removeEventListener("scroll", priSkrol);
      window.removeEventListener("resize", nameriVratata);
    };
  }, [nameriVratata, vlez]);

  useEffect(() => {
    if (!vutre) return;
    const t = setTimeout(() => setSled(true), 2600);
    return () => clearTimeout(t);
  }, [vutre]);

  return (
    <header id="vhod" ref={ref} className={`${st.vhod} ${vutre ? st.vutre : ""} ${sled ? st.sled : ""}`} aria-label="Влизане в месарницата">
      <div className={`${st.sloi} ${st.vatre}`}>
        <picture>
          <source media="(max-width: 639px)" srcSet={`${IMG}/vatre-m.webp`} />
          <img src={`${IMG}/vatre.webp`} alt="Магазинът отвътре: червената витрина с прясно месо, месарят зад тезгяха и рисунката на прасе с частите на стената" width={1600} height={1068} decoding="async" />
        </picture>
      </div>
      <div className={`${st.sloi} ${st.fasada}`}>
        <picture>
          <source media="(max-width: 639px)" srcSet={`${IMG}/fasada-m.webp`} />
          <img src={`${IMG}/fasada.webp`} alt="Сградата на магазина в Студено буче отвън, с жълто-черната табела и отворената врата" width={1600} height={723} fetchPriority="high" />
        </picture>
      </div>
      <div className={st.svetlina} aria-hidden="true" />
      <div className={st.zatamnenie} aria-hidden="true" />
      <p className={st.nadpisVatre}>Магазинът в Студено буче отвътре</p>
      <div className={st.vhodTekst}>
        <img className={st.logo} src={`${IMG}/logo.webp`} alt="Логото на Марков 1991" width={420} height={294} />
        <h1 className={st.h1}>Месарска къща Марков 1991</h1>
        <p className={st.podH1}>
          Семейна месарница от 1991 г. в Студено буче, на пътя Видин – София. Колбасите са от нашия цех, а хлябът е с квас, изпечен в пещ на дърва.
        </p>
        <p className={st.znachka}>
          <span><b>★ 4,4</b> 108 отзива · месарската къща</span><span><b>★ 4,3</b> 126 отзива · скарата</span><small>в Google, Студено буче</small>
        </p>
        <div className={st.vhodBtnove}>
          {vutre ? (
            <>
              <a className={st.btn} href="#vitrina">Към витрината</a>
              <a className={`${st.btn} ${st.btnPrazen}`} href={KONTAKT.miroslav.href}>Обади се</a>
            </>
          ) : (
            <button type="button" className={st.btn} onClick={vlez}>
              Влез в месарницата
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
