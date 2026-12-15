"use client";

import { useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { KLASOVE, TAVAN, VARIANTI, variant as nameriVariant } from "./danni";
import { KlasIzbor } from "./KlasIzbor";
import { chislo, otDo } from "./format";
import { NE_VLIZAT, kolichestvo, otDoDumi, type Demo } from "./obshti";
import { sglobiProekt } from "./proekt";
import { sametni } from "./smetka";
import type { Smetka, SmetkaGrupa, SmetkaRed } from "./tipove";
import st from "./interior.module.css";

/* „Сметка“: площите, както ги изреди Илиян, после количествената сметка по
   групи (карти, без хоризонтален скрол) и сравнението на трите варианта. */

const PLOSHTI: { k: keyof Smetka["ploshti"]; ime: string }[] = [
  { k: "steni", ime: "Стени за боя" },
  { k: "tavani", ime: "Тавани" },
  { k: "podove", ime: "Подове" },
  { k: "plochki", ime: "Плочки" },
  { k: "ploskostiKuhnya", ime: "Плоскости в кухнята" },
];

function Red({ r }: { r: SmetkaRed }) {
  const meta = [r.marka, r.kod, r.kade].filter(Boolean).join(" · ");
  return (
    <li className={st.red}>
      <div className={st.redGlava}>
        <p className={st.redIme}>{r.ime}</p>
        <p className={st.redSuma}>{otDo(r.ot, r.do)}</p>
      </div>
      {meta ? <p className={st.redMeta}>{meta}</p> : null}
      <p className={st.redKol}>
        <b>
          {kolichestvo(r.kolichestvo)} {r.edinica}
        </b>
        {r.kupuvane ? <span> · {r.kupuvane}</span> : null}
      </p>
      {r.kakSmetnato.length > 0 ? (
        <details className={st.kak}>
          <summary>Как е сметнато</summary>
          <ul>
            {r.kakSmetnato.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </li>
  );
}

export function EkranSmetka({ d }: { d: Demo }) {
  const s = d.smetka;
  const v = nameriVariant(d.vhod.variant);
  const [otvoreni, setOtvoreni] = useState<SmetkaGrupa[]>(() =>
    s.grupi.length ? [s.grupi[0].id] : [],
  );
  const [sravni, setSravni] = useState(false);
  const [bezPechat, setBezPechat] = useState(false);

  const vsichki = useMemo(
    () =>
      sravni
        ? VARIANTI.map((x) => ({
            x,
            s:
              x.id === d.vhod.variant
                ? d.smetka
                : sametni(sglobiProekt({ ...d.vhod, variant: x.id })),
          }))
        : null,
    [sravni, d.vhod, d.smetka],
  );

  const prevkluchi = (g: SmetkaGrupa) =>
    setOtvoreni((o) => (o.includes(g) ? o.filter((x) => x !== g) : [...o, g]));

  // Истински печат само на сметката. Ако браузърът (напр. този на Viber) не
  // отвори прозореца за печат, казваме го честно.
  const svali = () => {
    flushSync(() => setOtvoreni(s.grupi.map((g) => g.id)));
    let otvori = false;
    const priPechat = () => {
      otvori = true;
    };
    const mq = window.matchMedia("print");
    const priMq = (e: MediaQueryListEvent) => {
      if (e.matches) otvori = true;
    };
    window.addEventListener("beforeprint", priPechat);
    mq.addEventListener("change", priMq);
    try {
      window.print();
    } catch {
      otvori = false;
    }
    window.setTimeout(() => {
      window.removeEventListener("beforeprint", priPechat);
      mq.removeEventListener("change", priMq);
      setBezPechat(!otvori);
    }, 700);
  };

  return (
    <div className={st.smetka}>
      <section className={st.ploshti} aria-labelledby="ploshti-z">
        <h4 id="ploshti-z">Площите</h4>
        <dl>
          {PLOSHTI.map((p) => (
            <div key={p.k}>
              <dt>{p.ime}</dt>
              <dd>
                {chislo(s.ploshti[p.k])} <span>кв. м</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className={st.dreben}>
          Площите са по твоя чертеж, таванът {chislo(TAVAN)} м е примерен. Верандата {chislo(s.veranda)} кв. м е
          на плана, в сметката не е.
        </p>
      </section>

      <KlasIzbor d={d} />
      <div className={st.smetkaObshto} aria-live="polite">
        <p className={st.smetkaZ}>
          Общо за „{v.ime}“ · {KLASOVE.find((k) => k.id === d.vhod.klas)?.ime}{" "}
          <span className={st.primerno}>примерно</span>
        </p>
        <p className={st.smetkaSuma}>{otDoDumi(s.obshto.ot, s.obshto.do)}</p>
        <dl className={st.smetkaRazbivka}>
          <div>
            <dt>Материали</dt>
            <dd>{otDo(s.materiali.ot, s.materiali.do)}</dd>
          </div>
          <div>
            <dt>Изпълнение</dt>
            <dd>{otDo(s.izpalnenie.ot, s.izpalnenie.do)}</dd>
          </div>
        </dl>
        <p className={st.dreben}>
          Сметката е ориентировъчна. Окончателната я подписваш ти. {NE_VLIZAT}
        </p>
      </div>

      <div className={`${st.smetkaButoni} ${st.nePechat}`}>
        <button
          type="button"
          className={`${st.btn} ${st.btnVtori} ${st.btnMalak}`}
          aria-expanded={sravni}
          onClick={() => setSravni((x) => !x)}
        >
          {sravni ? "Скрий сравнението" : "Сравни трите варианта"}
        </button>
        <button
          type="button"
          className={`${st.btn} ${st.btnTih} ${st.btnMalak}`}
          onClick={svali}
        >
          Свали като PDF
        </button>
      </div>
      {bezPechat ? (
        <p className={`${st.belezhka} ${st.nePechat}`} role="status">
          Този браузър не отваря печат. Отвори линка в Chrome или Safari и
          натисни пак. В системата сметката идва като PDF файл.
        </p>
      ) : null}

      {vsichki ? (
        <ul className={`${st.sravni} ${st.nePechat}`} aria-label="Трите варианта">
          {vsichki.map(({ x, s: sx }) => {
            const izbran = x.id === d.vhod.variant;
            return (
              <li key={x.id} data-izbran={izbran ? "1" : undefined}>
                <p className={st.sravniIme}>
                  <b>{x.id}</b> {x.ime}
                </p>
                <p className={st.dreben}>{x.stil}</p>
                <p className={st.sravniSuma}>{otDoDumi(sx.obshto.ot, sx.obshto.do)}</p>
                <p className={st.dreben}>
                  Материали {otDo(sx.materiali.ot, sx.materiali.do)}
                  <br />
                  Изпълнение {otDo(sx.izpalnenie.ot, sx.izpalnenie.do)}
                </p>
                {izbran ? (
                  <p className={st.sravniIzbran}>Избран ✓</p>
                ) : (
                  <button
                    type="button"
                    className={`${st.btn} ${st.btnTih} ${st.btnMalak}`}
                    onClick={() => d.promeni({ variant: x.id })}
                  >
                    Избери „{x.ime}“
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}

      <div className={st.grupi}>
        {s.grupi.map((g) => {
          const redove = s.redove.filter((r) => r.grupa === g.id);
          const otvorena = otvoreni.includes(g.id);
          return (
            <section key={g.id} className={st.grupa}>
              <h4>
                <button
                  type="button"
                  aria-expanded={otvorena}
                  onClick={() => prevkluchi(g.id)}
                >
                  <span>
                    {g.ime}
                    <small>
                      {redove.length} {redove.length === 1 ? "ред" : "реда"}
                    </small>
                  </span>
                  <b>{otDo(g.ot, g.do)}</b>
                </button>
              </h4>
              {otvorena ? (
                <ul className={st.redove}>
                  {redove.map((r) => (
                    <Red key={r.id} r={r} />
                  ))}
                </ul>
              ) : null}
            </section>
          );
        })}
      </div>

      <p className={st.dreben}>
        Марките са твоите. Артикулите и цените са примерни, в системата влизат
        твоите цени.
      </p>
    </div>
  );
}
