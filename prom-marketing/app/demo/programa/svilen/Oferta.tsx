"use client";

import { useEffect, useRef } from "react";
import { OFERTI, chislo, evro, obshto, sumaRed, type Dejnost, type Oferta } from "./danni";
import { PLAY, Otmetka, Prevkluchvatel, Valna } from "./obshti";
import st from "./svilen.module.css";

/* Уау-то: гласово във Viber → офертата се сглобява ред по ред → „Готова за пращане ✓“.
   Една стъпка (t) на таймер; всичко се вижда от t. Цялото е ~7,3 s, без безкраен цикъл. */

export type OfSast = {
  za: Dejnost;
  t: number;
  vurvi: boolean;
  pdf: boolean;
  prateno: boolean;
};

export const NACHALNA: OfSast = { za: "ezera", t: 0, vurvi: false, pdf: false, prateno: false };

function dumi(o: Oferta): string[] {
  return o.glas.split(" ");
}

/** Паузите (ms) преди всяка следваща стъпка. Дължината = броя стъпки до готовата оферта. */
export function planOferta(o: Oferta): number[] {
  const w = dumi(o).length;
  const r = o.redove.length;
  return [
    500, // гласовото тръгва (и скролът свършва)
    ...Array.from({ length: w - 1 }, () => 110), // думите една по една
    450, // „AI-ят пише офертата…“
    900, // бланката
    ...Array.from({ length: r }, () => 380), // редовете
    450, // общото
    300, // срокът
    500, // печатът
  ];
}

type Faza = { dumi: number; pishe: boolean; glava: boolean; redove: number; obshto: boolean; srok: boolean; gotova: boolean };

function faza(o: Oferta, t: number): Faza {
  const w = dumi(o).length;
  const r = o.redove.length;
  return {
    dumi: Math.min(t, w),
    pishe: t === w + 1,
    glava: t >= w + 2,
    redove: Math.max(0, Math.min(r, t - (w + 2))),
    obshto: t >= w + 3 + r,
    srok: t >= w + 4 + r,
    gotova: t >= w + 5 + r,
  };
}

export function OfertaSekcia({
  dejnost,
  smeni,
  sast,
  tEf,
  namaleno,
  pusni,
  pokazhi,
  setPdf,
  setPrateno,
}: {
  dejnost: Dejnost;
  smeni: (d: Dejnost) => void;
  sast: OfSast;
  tEf: number;
  namaleno: boolean;
  pusni: (d: Dejnost) => void;
  pokazhi: () => void;
  setPdf: () => void;
  setPrateno: () => void;
}) {
  const o = OFERTI[dejnost];
  const f = faza(o, tEf);
  const d = dumi(o);
  const varvi = sast.vurvi && sast.za === dejnost && !f.gotova;
  const zapochnala = tEf > 0 || varvi;
  const status = f.gotova
    ? "Офертата е готова за пращане ✓"
    : f.dumi >= d.length
      ? "AI-ят пише офертата…"
      : zapochnala
        ? "Гласовото върви…"
        : "";

  // На телефон бланката е под чата: щом започне да се пълни, я докарваме в екрана (само при пускане).
  const dokRef = useRef<HTMLDivElement>(null);
  const pulni = f.glava && varvi;
  useEffect(() => {
    if (pulni) dokRef.current?.scrollIntoView({ behavior: namaleno ? "auto" : "smooth", block: "nearest" });
  }, [pulni, namaleno]);

  const smeniIPusni = (nova: Dejnost) => {
    smeni(nova);
    pusni(nova);
  };

  return (
    <section id="oferta" className={st.wow} aria-labelledby="oferta-z">
      <div className={st.obvivka}>
        <h2 id="oferta-z" className={st.h2}>
          Офертата от едно гласово
        </h2>
        <p className={st.wowPod}>
          Казваш с гласово за кого е и какво иска. След минута офертата е готова, в твоя вид и с твоите цени. Учим AI-я да я прави точно както я
          искаш.
        </p>

        <div id="oferta-kontroli" className={st.wowKontroli}>
          <Prevkluchvatel dejnost={dejnost} smeni={smeniIPusni} etiketi={{ ezera: OFERTI.ezera.prevk, steni: OFERTI.steni.prevk }} ime="Коя оферта" tamen />
          <div className={st.wowButoni}>
            {namaleno ? null : f.gotova ? (
              <button type="button" className={`${st.btn} ${st.btnLiliya}`} onClick={() => pusni(dejnost)}>
                ⟲ Пусни пак
              </button>
            ) : (
              <>
                <button type="button" className={`${st.btn} ${st.btnLiliya}`} onClick={() => pusni(dejnost)} disabled={varvi}>
                  {PLAY} Пусни гласовото
                </button>
                <button type="button" className={`${st.btn} ${st.btnPrazen}`} onClick={pokazhi}>
                  Покажи готовата
                </button>
              </>
            )}
          </div>
          <p className={st.wowBelezhka}>Гласовото е показано като текст, без звук.</p>
        </div>

        <div className={st.wowMrezha}>
          {/* Чатът във Viber */}
          <div className={st.chat} role="group" aria-label="Пример: чатът с AI-я ти във Viber">
            <div className={st.chatGlava}>
              <span className={st.chatAvatar} aria-hidden="true">
                AI
              </span>
              <div>
                <b>AI-ят ти</b>
                <span>🤖 AI асистент · Viber</span>
              </div>
            </div>

            <div className={st.chatTyalo}>
              <div className={st.glasovo} data-varvi={varvi && f.dumi < d.length ? "1" : "0"}>
                <span className={st.glasovoPlay} aria-hidden="true">
                  {PLAY}
                </span>
                <Valna chast={d.length ? f.dumi / d.length : 0} />
                <span className={st.glasovoVreme}>{o.dalzhina}</span>
              </div>
              <p className={st.chatOt}>Ти · гласово</p>

              <div className={st.tekstGlas}>
                <span className={st.tekstGlasEtiket}>Текст на гласовото</span>
                <p>
                  „
                  {d.map((duma, i) => (
                    <span key={`${dejnost}-${i}`} className={i < f.dumi ? st.duma : st.dumaSkrita}>
                      {duma}
                      {i < d.length - 1 ? " " : ""}
                    </span>
                  ))}
                  “
                </p>
              </div>

              {f.pishe ? (
                <div className={st.pishe} aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
              ) : null}
              {f.glava ? (
                <div className={st.balonAi}>
                  <p>Ето офертата за {o.klient}. По твоя образец, с твоите цени.</p>
                  <span className={st.aiEtiket}>🤖 AI асистент</span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Документът */}
          <div ref={dokRef} className={st.dokStrana}>
            <p className={st.dokPrimerno}>примерни цени · в системата влизат твоите</p>
            <Dokument o={o} f={f} />
            <p className={st.status} aria-live="polite">
              {status}
            </p>
            {f.gotova ? (
              <div className={st.dokButoni}>
                <button type="button" className={`${st.btn} ${st.btnBjal}`} onClick={setPdf}>
                  📄 PDF
                </button>
                <button type="button" className={`${st.btn} ${st.btnViber}`} onClick={setPrateno} disabled={sast.prateno}>
                  {sast.prateno ? "Пратено ✓" : `💬 Прати на ${o.klient} във Viber`}
                </button>
                <p className={st.dokPotvarzhdenie} aria-live="polite">
                  {sast.pdf ? `📄 ${o.pdf} е готов ✓` : ""}
                  {sast.pdf && sast.prateno ? " · " : ""}
                  {sast.prateno ? `Офертата отиде при ${o.klient} във Viber ✓` : ""}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

function Dokument({ o, f }: { o: Oferta; f: Faza }) {
  return (
    <article className={st.dok} data-glava={f.glava ? "1" : "0"} aria-label={`Примерна оферта: ${o.za}`}>
      {!f.glava ? <p className={st.dokPrazno}>Офертата ще излезе тук</p> : null}
      <header className={st.dokGlava} data-v={f.glava ? "1" : "0"}>
        <p className={st.dokFirma}>Езера и градини – СЕД</p>
        <p className={st.dokAdres}>Русе · ezeragradinised.com</p>
        <p className={st.dokZa}>{o.za}</p>
      </header>
      <ol className={st.dokRedove}>
        {o.redove.map((r, i) => (
          <li key={r.ime} data-v={i < f.redove ? "1" : "0"}>
            <span className={st.dokIme}>{r.ime}</span>
            <span className={st.dokKol}>
              {chislo(r.kolichestvo)} {r.edinica} × {evro(r.cena)}
            </span>
            <span className={st.dokSuma}>{evro(sumaRed(r))}</span>
          </li>
        ))}
      </ol>
      <p className={st.dokObshto} data-v={f.obshto ? "1" : "0"}>
        <span>Общо без ДДС</span>
        <b>{evro(obshto(o))}</b>
      </p>
      <p className={st.dokSrok} data-v={f.srok ? "1" : "0"}>
        Срок за изпълнение: {o.srok} <span>(примерно)</span>
      </p>
      {f.gotova ? (
        <p className={st.pechat}>
          Готова за пращане <Otmetka />
        </p>
      ) : null}
    </article>
  );
}

/** Малката картинка на готовата оферта: в началото (на компютър) и в края на страницата. */
export function MiniOferta({ dejnost }: { dejnost: Dejnost }) {
  const o = OFERTI[dejnost];
  const parvi = o.redove.slice(0, 3);
  return (
    <figure className={st.mini}>
      <div className={st.miniList}>
        <p className={st.dokFirma}>Езера и градини – СЕД</p>
        <p className={st.miniZa}>{o.za}</p>
        <ul>
          {parvi.map((r) => (
            <li key={r.ime}>
              <span>{r.ime}</span>
              <b>{evro(sumaRed(r))}</b>
            </li>
          ))}
          <li className={st.miniOshte}>още {o.redove.length - parvi.length} реда</li>
        </ul>
        <p className={st.miniObshto}>
          <span>Общо без ДДС</span>
          <b>{evro(obshto(o))}</b>
        </p>
        <p className={`${st.pechat} ${st.pechatMalak}`}>
          Готова за пращане <Otmetka />
        </p>
      </div>
      <figcaption className={st.miniPod}>Примерна оферта от едно гласово</figcaption>
    </figure>
  );
}
