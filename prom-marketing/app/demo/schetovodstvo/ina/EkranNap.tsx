"use client";

import { useState } from "react";
import { DDS_TEKST, PISMO_EDINNA_TOCHKA, ZADALZHENIA, evro, firma, pismoNap, type FirmaId } from "./danni";
import { useTiker, type Sistema } from "./obshti";
import st from "./sistema.module.css";

/* НАП след ДДС-то: Ина влиза с КЕП, AI минава фирмите една по една,
   после персонално писмо до всяка фирма и писмо за единната точка. */

const T_FIRMA = 650;

export default function EkranNap({ s }: { s: Sistema }) {
  const [vlyazla, setVlyazla] = useState(s.napGotovo);
  const [ms, setMs] = useState(s.napGotovo ? ZADALZHENIA.length * T_FIRMA : 0);
  const [izbrana, setIzbrana] = useState<FirmaId | "edinna">(ZADALZHENIA[0].firma);
  const kraj = ZADALZHENIA.length * T_FIRMA;
  const minati = s.namaleno && vlyazla ? ZADALZHENIA.length : Math.min(Math.floor(ms / T_FIRMA), ZADALZHENIA.length);
  const gotovo = vlyazla && minati >= ZADALZHENIA.length;

  useTiker(vlyazla && !s.namaleno && ms < kraj, (dt) => {
    const novo = ms + dt;
    setMs(novo);
    if (novo >= kraj) s.setNapGotovo(true);
  });

  const vlez = () => {
    setVlyazla(true);
    if (s.namaleno) s.setNapGotovo(true);
  };

  const z = ZADALZHENIA.find((x) => x.firma === izbrana);
  const pismo = izbrana === "edinna" ? PISMO_EDINNA_TOCHKA : z ? pismoNap(z) : "";

  return (
    <div className={st.ekran}>
      <ol className={st.napStapki}>
        <li className={vlyazla ? st.napStapkaGotova : st.napStapkaTek}>
          <b>1. Ти влизаш в НАП с твоя КЕП.</b> AI няма паролите ти и не влиза сам.
          {!vlyazla ? (
            <button type="button" className={st.btnGlavenMalak} onClick={vlez}>
              🔐 Влязох с КЕП
            </button>
          ) : (
            <span className={st.napOk}> ✓ влязла си</span>
          )}
        </li>
        <li className={gotovo ? st.napStapkaGotova : vlyazla ? st.napStapkaTek : undefined}>
          <b>2. AI минава фирмите една по една</b> и гледа задълженията след ДДС-то.
          {vlyazla ? (
            <span className={st.napOk} aria-live="polite">
              {" "}
              {gotovo ? `✓ ${ZADALZHENIA.length} фирми` : `${minati} от ${ZADALZHENIA.length}…`}
            </span>
          ) : null}
        </li>
        <li className={gotovo ? st.napStapkaTek : undefined}>
          <b>3. Пише на всяка фирма</b> какво и до кога да плати. Писмата чакат твоето ✓.
        </li>
      </ol>

      {vlyazla ? (
        <ul className={st.napKarti}>
          {ZADALZHENIA.slice(0, minati).map((x) => (
            <li key={x.firma} className={`${st.napKarta} ${st[`dds_${x.dds}`]}`}>
              <button type="button" aria-pressed={izbrana === x.firma} onClick={() => setIzbrana(x.firma)}>
                <b>{firma(x.firma).kratko}</b>
                <span>
                  {DDS_TEKST[x.dds]}
                  {x.dds !== "nula" ? `: ${evro(x.suma)}` : ""}
                  {x.srok ? ` · до ${x.srok}` : ""}
                </span>
                {x.oshte ? (
                  <span className={st.napOshte}>
                    + {x.oshte.tekst}: {evro(x.oshte.suma)} · до {x.oshte.srok}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {gotovo ? (
        <div className={st.napPisma}>
          <div className={st.papki} role="group" aria-label="Писмата">
            {ZADALZHENIA.map((x) => (
              <button key={x.firma} type="button" aria-pressed={izbrana === x.firma} onClick={() => setIzbrana(x.firma)}>
                {firma(x.firma).kratko}
              </button>
            ))}
            <button type="button" aria-pressed={izbrana === "edinna"} onClick={() => setIzbrana("edinna")}>
              📄 Единната точка · до всички
            </button>
          </div>
          <pre className={st.chernova}>{pismo}</pre>
          {s.pismaOdobreni ? (
            <p className={st.snimaiGotovo} role="status">
              Изпратени ✓ {ZADALZHENIA.length} писма за ДДС-то и {ZADALZHENIA.length} за единната точка
            </p>
          ) : (
            <div className={st.redButoni}>
              <span className={`${st.pill} ${st.pill_chaka}`}>{ZADALZHENIA.length * 2} писма чакат твоето ✓</span>
              <button type="button" className={st.btnGlavenMalak} onClick={() => s.setPismaOdobreni(true)}>
                Одобри писмата
              </button>
            </div>
          )}
        </div>
      ) : null}
      <p className={st.malko}>Задълженията и сумите са примерни. Писмата до клиентите тръгват само след твоето ✓.</p>
    </div>
  );
}
