"use client";

import st from "./mincho.module.css";
import { SEDMICA, chakat, evro, obshto, poIztochnik, poProdukt, type IzId, type Sastoyanie } from "./danni";

const P = () => <span className={st.primerno}>примерно</span>;

/* Стъпка 1: таблото сутринта. */
export function TabloVhod({ s, napred }: { s: Sastoyanie; napred: () => void }) {
  const o = obshto();
  const ch = chakat(s);
  return (
    <div className={st.tablo}>
      <div className={st.tabloGlava}>
        <b>Седмицата {SEDMICA}</b> <P />
      </div>
      <div className={st.kpi}>
        <div>
          <small>Поръчки</small>
          <b>{o.porachki}</b>
        </div>
        <div>
          <small>Оборот</small>
          <b>{evro(o.oborot)}</b>
        </div>
        <div>
          <small>За реклама</small>
          <b>{evro(o.harch)}</b>
        </div>
      </div>
      <div className={st.chakaLenta} data-nula={ch.obshto === 0 ? "" : undefined}>
        {ch.obshto === 0 ? "Нищо не чака теб ✓" : `${ch.obshto} ${ch.obshto === 1 ? "нещо чака" : "неща чакат"} теб`}
        <small>
          {ch.seo > 0 ? `SEO: ${ch.seo}` : "SEO ✓"} · {ch.video > 0 ? "видео: 1" : "видео ✓"}
        </small>
      </div>
      <button type="button" className={`${st.btn} ${st.btnGlaven} ${st.puls}`} onClick={napred}>
        Виж откъде дойдоха поръчките →
      </button>
    </div>
  );
}

/* Стъпка 2: лентите по източник. */
export function Iztochnici({ izbran, izberi }: { izbran: IzId | null; izberi: (iz: IzId) => void }) {
  const iz = poIztochnik();
  const max = Math.max(...iz.map((x) => x.oborot));
  return (
    <div className={st.tablo}>
      <div className={st.tabloGlava}>
        <b>Оборот по източник</b> <P />
      </div>
      <ul className={st.lenti}>
        {iz.map((x) => (
          <li key={x.id}>
            <button
              type="button"
              className={`${st.lentaBtn} ${x.id === "fb" && !izbran ? st.puls : ""}`}
              data-iz={x.id}
              aria-pressed={izbran === x.id}
              onClick={() => izberi(x.id)}
            >
              <span className={st.lentaRed}>
                <b>
                  {x.ikona} {x.ime}
                </b>
                <span>{evro(x.oborot)}</span>
              </span>
              <span className={st.lentaPat} aria-hidden>
                <span className={st.lentaPalna} style={{ width: `${(x.oborot / max) * 100}%` }} />
              </span>
              <span className={st.lentaPod}>
                {x.porachki} поръчки · {x.harch > 0 ? `похарчено ${evro(x.harch)}` : "без пари за реклама"}
              </span>
              <span className={st.lentaIzr}>{x.izrechenie}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* Стъпка 3: продуктите на избрания източник. */
export function Produkti({ izbran, izberi }: { izbran: IzId; izberi: (iz: IzId) => void }) {
  const iz = poIztochnik();
  const tek = iz.find((x) => x.id === izbran)!;
  const pr = poProdukt(izbran);
  const max = Math.max(...pr.map((x) => x.oborot));
  return (
    <div className={st.tablo}>
      <div className={st.chipove} role="group" aria-label="Източник">
        {iz.map((x) => (
          <button key={x.id} type="button" className={st.chip} data-iz={x.id} aria-pressed={izbran === x.id} onClick={() => izberi(x.id)}>
            {x.ikona} {x.kratko}
          </button>
        ))}
      </div>
      <div className={st.tabloGlava} aria-live="polite">
        <b>
          {tek.ime}: {tek.porachki} поръчки
        </b>{" "}
        <P />
      </div>
      <ul className={st.lenti} key={izbran}>
        {pr.map((x) => (
          <li key={x.pr} className={st.prRed} data-iz={izbran}>
            <span className={st.lentaRed}>
              <b>{x.ime}</b>
              <span>{evro(x.oborot)}</span>
            </span>
            <span className={st.lentaPat} aria-hidden>
              <span className={st.lentaPalna} style={{ width: `${(x.oborot / max) * 100}%` }} />
            </span>
            <span className={st.lentaPod}>
              {x.kat} · {x.porachki} бр.
              {x.harch > 0 ? ` · реклама ${evro(x.harch)} · от 10 € се върнаха ${Math.round((x.oborot / x.harch) * 10)} €` : ""}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
