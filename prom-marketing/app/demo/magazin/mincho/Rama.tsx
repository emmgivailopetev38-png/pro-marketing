"use client";

import { useEffect, useRef } from "react";
import st from "./mincho.module.css";
import { GLAVI, STAPKI, type IzId, type Rezhim, type Sastoyanie, type SeoId } from "./danni";
import { Iztochnici, Produkti, TabloVhod } from "./Tablo";
import { SeoPravila, SeoSpisak } from "./Seo";
import { VideoEkran } from "./Video";
import { Lenta, OtchetChat } from "./Otchet";

export type Deistvie =
  | { t: "idi"; n: number }
  | { t: "izberi"; iz: IzId }
  | { t: "odobriSeo"; id: SeoId }
  | { t: "rezhim"; r: Rezhim }
  | { t: "video" }
  | { t: "otnachalo" };

export function Rama({ s, d }: { s: Sastoyanie; d: (a: Deistvie) => void }) {
  const n = s.stapka;
  const stapka = STAPKI[n];
  const sledvashta = STAPKI[n + 1];
  const menuRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const akt = menuRef.current?.querySelector<HTMLElement>('[aria-current="step"]');
    if (akt && menuRef.current) {
      const m = menuRef.current;
      m.scrollTo({ left: akt.offsetLeft - (m.clientWidth - akt.clientWidth) / 2, behavior: "auto" });
    }
  }, [stapka.glava]);

  function izberi(iz: IzId) {
    d({ t: "izberi", iz });
  }

  return (
    <div className={st.rama} id="demo">
      <div className={st.ramaLenta}>
        <b>Фитнес добавки бг · табло</b>
        <span className={st.chas}>понеделник · 8:00</span>
        <span className={st.simulacia}>▶ Симулация</span>
      </div>
      <nav className={st.menu} aria-label="Екраните на таблото" ref={menuRef}>
        {GLAVI.map((g) => {
          const parva = STAPKI.findIndex((x) => x.glava === g.id);
          const akt = stapka.glava === g.id;
          const vidyana = STAPKI.some((x, i) => x.glava === g.id && s.vidyani.includes(i));
          return (
            <button key={g.id} type="button" className={st.menuBtn} aria-current={akt ? "step" : undefined} onClick={() => d({ t: "idi", n: parva })}>
              <b>
                {g.ime} {vidyana && !akt ? "✓" : ""}
              </b>
              <small>{g.zaKogo}</small>
            </button>
          );
        })}
      </nav>

      <div className={st.vodachGore}>
        <span className={st.broi}>
          Стъпка {n + 1} от {STAPKI.length}
        </span>
        <h3 className={st.stapkaZ}>{stapka.zaglavie}</h3>
        <p className={st.stapkaT}>{stapka.tekst}</p>
      </div>

      <div className={st.stsena} data-stapka={stapka.id}>
        <div className={st.glaven}>
          {n === 0 && <TabloVhod s={s} napred={() => d({ t: "idi", n: 1 })} />}
          {n === 1 && <Iztochnici izbran={s.izbran} izberi={izberi} />}
          {n === 2 && <Produkti izbran={s.izbran ?? "fb"} izberi={izberi} />}
          {n === 3 && <SeoSpisak s={s} odobri={(id) => d({ t: "odobriSeo", id })} />}
          {n === 4 && <SeoPravila s={s} smeni={(r) => d({ t: "rezhim", r })} odobri={(id) => d({ t: "odobriSeo", id })} />}
          {n === 5 && <VideoEkran odobreno={s.videoOdobreno} odobri={() => d({ t: "video" })} />}
          {n === 6 && (
            <div className={st.telEkran}>
              <div className={st.telLenta}>
                <span>8:00</span>
                <span>на телефона ти</span>
              </div>
              <OtchetChat s={s} pishe key={`${s.odobreniSeo.length}-${s.rezhim}-${s.videoOdobreno}`} />
            </div>
          )}
        </div>
        {(n === 0 || n === 6) && (
          <div className={st.strana}>
            <Lenta s={s} />
          </div>
        )}
      </div>

      <div className={st.vodachDolu}>
        <button type="button" className={`${st.btn} ${st.btnTih}`} onClick={() => d({ t: "idi", n: n - 1 })} disabled={n === 0}>
          ← Назад
        </button>
        {sledvashta ? (
          <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={() => d({ t: "idi", n: n + 1 })}>
            Напред: {sledvashta.zaglavie}
          </button>
        ) : (
          <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={() => d({ t: "otnachalo" })}>
            ⟲ Пусни отначало
          </button>
        )}
      </div>
      {n < STAPKI.length - 1 && (
        <button type="button" className={st.pokazhiKraya} onClick={() => d({ t: "idi", n: STAPKI.length - 1 })}>
          Покажи края: отчета в понеделник
        </button>
      )}
      <p className={st.belezhka}>Поръчките, сумите и текстовете са примерни. Продуктите са от твоя магазин. В таблото влизат твоите числа.</p>
    </div>
  );
}
