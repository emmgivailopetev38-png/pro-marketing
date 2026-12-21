"use client";

import { USLUGI, evro, ofertaBanya } from "./danni";
import type { Mashina } from "./useMashina";
import st from "./ekrani.module.css";

/* Офертите за ремонтите: от таблицата с услуги и цени, готов документ.
   Цените са примерни. В системата са от неговата таблица. */

const chislo = (n: number) => String(n).replace(".", ",");

export function EkranOferti({ m }: { m: Mashina }) {
  if (m.biznes === "agencia") {
    return (
      <div className={st.prazno}>
        <b>Офертите са за ремонтите.</b>
        <span>Асистентът ги прави от таблицата ти с услуги и цени.</span>
        <button type="button" className={st.btnGlaven} onClick={() => m.smeniBiznes("remonti")}>
          Покажи ремонтите
        </button>
      </div>
    );
  }

  const o = ofertaBanya(m.ofertaM2);
  const smeni = (n: number) => m.setOfertaM2(Math.min(40, Math.max(1, Math.round(n))));

  return (
    <div className={st.ofertiMrezha}>
      <div>
        <p className={st.ekranUvod}>Запитване от съобщенията: баня ~5 м² (Мария Д.)</p>
        <label className={st.etiketPole} htmlFor="m2">
          Квадратура на пода, м²
        </label>
        <div className={st.broiach}>
          <button type="button" className={st.btnTihMalak} aria-label="1 м² по-малко" onClick={() => smeni(m.ofertaM2 - 1)}>
            −
          </button>
          <input
            id="m2"
            className={st.poleMalko}
            type="number"
            inputMode="numeric"
            min={1}
            max={40}
            value={m.ofertaM2}
            onChange={(ev) => smeni(Number(ev.target.value) || 1)}
          />
          <button type="button" className={st.btnTihMalak} aria-label="1 м² повече" onClick={() => smeni(m.ofertaM2 + 1)}>
            +
          </button>
        </div>
        {m.oferta === "nyama" ? (
          <div className={st.redBtn}>
            <button type="button" className={st.btnGlaven} onClick={() => m.setOferta("gotova")}>
              📄 Направи офертата
            </button>
          </div>
        ) : null}

        <h3 className={st.h3}>Таблицата ти с услуги и цени</h3>
        <ul className={st.tablica}>
          {USLUGI.map((u) => (
            <li key={u.id}>
              <span>{u.ime}</span>
              <b>
                {evro(u.cena)} / {u.ed}
              </b>
            </li>
          ))}
        </ul>
        <p className={st.dreben}>Цените са примерни. Смениш ли цена в таблицата, следващата оферта е с новата.</p>
      </div>

      {m.oferta === "nyama" ? (
        <div className={st.prazno}>
          <b>Тук излиза офертата.</b>
          <span>Натисни „Направи офертата“.</span>
        </div>
      ) : (
        <article className={st.dokument} aria-live="polite">
          <p className={st.dokZ}>Оферта · ремонт на баня</p>
          <p className={st.dreben}>Под {chislo(m.ofertaM2)} м² · стени около {chislo(Math.round(m.ofertaM2 * 3.2 * 10) / 10)} м² · примерни цени</p>
          <ul className={st.dokRedove}>
            {o.redove.map((r) => (
              <li key={r.id}>
                <span>
                  {r.ime}
                  <small>
                    {chislo(r.kol)} {r.ed} × {evro(r.cena)}
                  </small>
                </span>
                <b>{evro(r.suma)}</b>
              </li>
            ))}
          </ul>
          <p className={st.dokObshto}>
            <span>Общо, без материалите</span>
            <b>{evro(o.obshto)}</b>
          </p>
          <p className={st.dreben}>Готов документ с твоето лого и данни. Смени квадратурата и сумите се сменят.</p>
          {m.oferta === "izpratena" ? (
            <p className={st.statusOk}>Изпратена на Мария ✓ (в демото не тръгва никъде)</p>
          ) : (
            <div className={st.redBtn}>
              <button type="button" className={st.btnMalak} onClick={() => m.setOferta("izpratena")}>
                Изпрати на клиента
              </button>
            </div>
          )}
        </article>
      )}
    </div>
  );
}
