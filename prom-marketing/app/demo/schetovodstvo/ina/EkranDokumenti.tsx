"use client";

import { useState } from "react";
import {
  DOKUMENTI,
  EIK_PREDPOLOZHENIE,
  IZTOCHNIK,
  PROBLEM_TEKST,
  STATUS_TEKST,
  evro,
  firma,
  firmaNaDok,
  poIztochnik,
  prebroi,
  status,
  vsichkiDok,
  type Dokument,
} from "./danni";
import { PLAY, type Sistema } from "./obshti";
import { Snimai } from "./Snimai";
import st from "./sistema.module.css";

/* Уау-то: документите влизат един по един, AI ги чете и ги въвежда в програмата.
   9 документа по 3,2 s = под 30 s. „Покажи края“ и ⏸ от първата секунда. Без цикъл. */

export const T_DOK = 3200;
export const LENTA_KRAI = DOKUMENTI.length * T_DOK;
const T_CHETE = 500;
const T_VAVEZHDA = 2000;
const T_GOTOV = 2700;

export type Lenta = { ms: number; teche: boolean; pusnata: boolean };

type Props = {
  s: Sistema;
  lenta: Lenta;
  pusni: () => void;
  pauza: () => void;
  krai: () => void;
  otnachalo: () => void;
  snimaiOtvoren: boolean;
  setSnimaiOtvoren: (v: boolean) => void;
};

const POLETA = (d: Dokument, reshenie: Sistema["reshenie"]): [string, string][] =>
  d.dvizhenia
    ? [
        ["Фирма", firma(d.firma).kratko],
        ["Документ", d.vid],
        ["Движения", String(d.dvizhenia.vsichki)],
        ["Вързани с фактури", String(d.dvizhenia.vazani)],
        ["Нови за теб", String(d.dvizhenia.vsichki - d.dvizhenia.vazani)],
      ]
    : [
        ["Доставчик", d.dostavchik],
        ["№ и дата", `${d.nomer} · ${d.data}`],
        ["Данъчна основа", evro(d.osnova)],
        ["ДДС 20 %", evro(d.dds)],
        ["За фирма", d.problem === "eik" && reshenie !== "da" ? "❓ няма ЕИК на получателя" : firma(firmaNaDok(d, reshenie)).kratko],
      ];

export function EkranDokumenti({ s, lenta, pusni, pauza, krai, otnachalo, snimaiOtvoren, setSnimaiOtvoren }: Props) {
  const [programa, setPrograma] = useState(false);
  const { ms } = lenta;
  const gotovi = DOKUMENTI.filter((_, i) => ms >= i * T_DOK + T_GOTOV);
  const tekI = Math.min(Math.floor(ms / T_DOK), DOKUMENTI.length - 1);
  const tek = lenta.pusnata && ms < LENTA_KRAI ? DOKUMENTI[tekI] : null;
  const vTek = ms - tekI * T_DOK;
  const obraboteni = [...gotovi, ...vsichkiDok(s.snimani).filter((d) => d.snimka)];
  const b = prebroi(obraboteni, s.samSi, s.reshenie);
  const kraj = lenta.pusnata && ms >= LENTA_KRAI;
  const idvat = poIztochnik(DOKUMENTI);
  const eik = DOKUMENTI.find((d) => d.problem === "eik");
  const eikVidyan = eik ? gotovi.includes(eik) : false;
  const vPrograma = obraboteni.filter((d) => {
    const x = status(d, s.samSi, s.reshenie);
    return x === "vavedeno" || x === "chaka";
  });

  return (
    <div className={st.ekran}>
      <div className={st.dokGorno} id="ina-sutrin">
        <div className={st.doverie} role="group" aria-label="Колко доверие даваш на AI">
          <span className={st.doverieEtiket}>Документите:</span>
          <button type="button" aria-pressed={s.samSi} onClick={() => s.setSamSi(true)}>
            Въвежда сам
          </button>
          <button type="button" aria-pressed={!s.samSi} onClick={() => s.setSamSi(false)}>
            Чака моето ✓
          </button>
        </div>
        <dl className={st.broyachi} aria-live="polite">
          <div>
            <dt>{s.samSi ? "въведени" : "чакат твоето ✓"}</dt>
            <dd>{s.samSi ? b.vavedeni : b.chakat}</dd>
          </div>
          <div className={b.zaTeb ? st.broyachZaTeb : undefined}>
            <dt>чакат теб</dt>
            <dd>{b.zaTeb}</dd>
          </div>
          <div>
            <dt>остават</dt>
            <dd>{DOKUMENTI.length - gotovi.length}</dd>
          </div>
        </dl>
      </div>

      {!lenta.pusnata ? (
        <div className={st.predi}>
          <p className={st.prediZaglavie}>От снощи са дошли {DOKUMENTI.length} документа за {new Set(DOKUMENTI.map((d) => d.firma)).size} фирми</p>
          <p className={st.prediIztochnici}>
            {IZTOCHNIK.viber.ikona} {idvat.viber} във Viber · {IZTOCHNIK.imeil.ikona} {idvat.imeil} по имейл ·{" "}
            {IZTOCHNIK.snimka.ikona} {idvat.snimka} снимки · {IZTOCHNIK.banka.ikona} {idvat.banka} от банката
          </p>
          <button type="button" className={st.btnGlaven} onClick={pusni}>
            {PLAY} Пусни сутринта
          </button>
          <p className={st.malko}>Ти пиеш кафето. AI ги чете и ги въвежда. Около 30 секунди.</p>
        </div>
      ) : (
        <div className={st.lentaUpravlenie}>
          {!kraj ? (
            <>
              <button type="button" className={st.btnMalak} onClick={pauza}>
                {lenta.teche ? "⏸ Пауза" : `${PLAY} Продължи`}
              </button>
              <button type="button" className={st.btnMalak} onClick={krai}>
                Покажи края
              </button>
            </>
          ) : (
            <button type="button" className={st.btnMalak} onClick={otnachalo}>
              ⟲ Пусни пак
            </button>
          )}
          <button type="button" className={`${st.btnMalak} ${st.btnSnimai}`} onClick={() => setSnimaiOtvoren(!snimaiOtvoren)} aria-expanded={snimaiOtvoren}>
            📸 Снимай фактура
          </button>
        </div>
      )}

      {kraj ? (
        <p className={st.gotovo} role="status">
          {s.samSi
            ? `Готово: ${b.vavedeni} въведени, ${b.zaTeb} ${b.zaTeb === 1 ? "чака" : "чакат"} твоята проверка ✓`
            : `Готово: ${b.chakat} подготвени, чакат твоето ✓. ${b.zaTeb} с въпрос към теб.`}
        </p>
      ) : null}

      {snimaiOtvoren ? <Snimai s={s} /> : null}

      <div className={st.dokMrezha}>
        <div className={st.dokLyavo}>
          {tek ? (
            <div className={st.chete} key={tek.id}>
              <p className={st.cheteGlava}>
                <span className={st.izt}>
                  {IZTOCHNIK[tek.iztochnik].ikona} {IZTOCHNIK[tek.iztochnik].ime} · {tek.chas}
                </span>
                <span className={st.cheteFaza}>
                  {vTek < T_CHETE ? "Пристига…" : vTek < T_VAVEZHDA ? "Чета…" : vTek < T_GOTOV ? "Въвеждам в програмата…" : "✓"}
                </span>
              </p>
              <p className={st.cheteVid}>{tek.vid}</p>
              <dl className={st.poleta}>
                {POLETA(tek, s.reshenie).map(([k, v], i) => {
                  const vidimo = s.namaleno || vTek >= T_CHETE + i * 250;
                  return (
                    <div key={k} className={vidimo ? st.poleVidimo : st.poleSkrito}>
                      <dt>{k}</dt>
                      <dd>{vidimo ? v : "…"}</dd>
                    </div>
                  );
                })}
              </dl>
              {tek.problem && vTek >= T_VAVEZHDA ? (
                <p className={st.cheteProblem}>⚠ {PROBLEM_TEKST[tek.problem]}</p>
              ) : vTek >= T_VAVEZHDA ? (
                <p className={st.cheteProgram}>→ твоята счетоводна програма, дневник покупки</p>
              ) : null}
            </div>
          ) : null}

          {eik && eikVidyan ? (
            <div className={st.pita} aria-live="polite">
              {s.reshenie === null ? (
                <>
                  <p className={st.pitaZaglavie}>❓ AI те пита</p>
                  <p>
                    Фактура от {eik.dostavchik}, {evro(eik.osnova + eik.dds)}. Няма ЕИК на получателя, затова не я въвеждам.
                    Мисля, че е за {firma(EIK_PREDPOLOZHENIE.firma).kratko}. {EIK_PREDPOLOZHENIE.zashto}
                  </p>
                  <div className={st.pitaButoni}>
                    <button type="button" className={st.btnGlavenMalak} onClick={() => s.setReshenie("da")}>
                      Да, за {firma(EIK_PREDPOLOZHENIE.firma).kratko}
                    </button>
                    <button type="button" className={st.btnMalak} onClick={() => s.setReshenie("ne")}>
                      Не, остави я
                    </button>
                  </div>
                </>
              ) : (
                <p className={st.pitaOtgovor}>
                  {s.reshenie === "da"
                    ? `✓ Сложих я при ${firma(EIK_PREDPOLOZHENIE.firma).kratko}. Запомних. Следващия път знам.`
                    : "✓ Оставих я настрана. Запомних. Следващия път първо питам клиента за ЕИК."}
                </p>
              )}
            </div>
          ) : null}

          <ol className={st.feed} aria-label="Какво стана">
            {[...obraboteni].reverse().map((d) => {
              const x = status(d, s.samSi, s.reshenie);
              return (
                <li key={d.id} className={st.feedRed}>
                  <span className={st.feedIkona} aria-hidden="true">
                    {IZTOCHNIK[d.iztochnik].ikona}
                  </span>
                  <span className={st.feedTekst}>
                    <b>{firma(firmaNaDok(d, s.reshenie)).kratko}</b>
                    <span>
                      {d.vid}
                      {d.dvizhenia ? "" : ` · ${evro(d.osnova + d.dds)}`}
                      {d.snimka ? " · снима ти" : ""}
                    </span>
                    {d.problem === "naem" ? <span className={st.feedZashto}>{PROBLEM_TEKST.naem}</span> : null}
                  </span>
                  <span className={`${st.pill} ${st[`pill_${x}`]}`}>{STATUS_TEKST[x]}</span>
                </li>
              );
            })}
          </ol>
        </div>

        <div className={`${st.programa} ${programa ? st.programaOtvorena : ""}`}>
          <p className={st.programaGlava}>
            <span aria-hidden="true">▦</span> Твоята счетоводна програма · дневник покупки
          </p>
          {vPrograma.length === 0 ? (
            <p className={st.programaPrazno}>Още няма нови редове.</p>
          ) : (
            <ul className={st.programaRedove}>
              {vPrograma.map((d) => (
                <li key={d.id} className={status(d, s.samSi, s.reshenie) === "chaka" ? st.redChaka : undefined}>
                  <span>{firma(firmaNaDok(d, s.reshenie)).kratko}</span>
                  <span>{d.dvizhenia ? `банка · ${d.dvizhenia.vsichki} движения` : `${d.dostavchik} · № ${d.nomer}`}</span>
                  <span className={st.suma}>{d.dvizhenia ? "" : `${evro(d.osnova)} + ${evro(d.dds)} ДДС`}</span>
                  <span className={st.redStatus}>{status(d, s.samSi, s.reshenie) === "chaka" ? "чака ✓" : "✓"}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button type="button" className={`${st.btnMalak} ${st.programaBtn}`} onClick={() => setPrograma(!programa)} aria-expanded={programa}>
          {programa ? "Скрий програмата" : `Виж в програмата (${vPrograma.length} реда)`}
        </button>
      </div>
    </div>
  );
}
