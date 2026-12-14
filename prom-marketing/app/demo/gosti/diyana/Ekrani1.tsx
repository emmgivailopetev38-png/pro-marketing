"use client";

import { useEffect } from "react";
import st from "./gosti.module.css";
import { FLAG, NOSHT, otchet, rodoveZa, type Sastoyanie } from "./danni";
import { internetOtgovor, kotlonRazgovor } from "./tekstove";
import { Izbor, Mehurche, PrevodBtn, Telefon, maloDvizhenie, type Deistvie } from "./obshti";

const STAPKA_MS = 3500;

const IZHOD: Record<string, { tekst: string; klas: string }> = {
  resheno: { tekst: "✓ решено от асистента", klas: "hapZel" },
  izprateno: { tekst: "✓ пратено", klas: "hapZel" },
  predadeno: { tekst: "→ при теб", klas: "hapZhalt" },
};

/* Стъпка 1: нощта тече събитие по събитие, по ред на часовете. Свършва сама, без цикъл. */
export function Potok({ s, d }: { s: Sastoyanie; d: (a: Deistvie) => void }) {
  const gotovo = s.potok >= NOSHT.length;
  const o = otchet(s);

  useEffect(() => {
    if (maloDvizhenie()) {
      d({ t: "pokaziVsichko" });
      return;
    }
    if (s.pauza || gotovo) return;
    const t = window.setTimeout(() => d({ t: "potokNapred" }), STAPKA_MS);
    return () => window.clearTimeout(t);
  }, [s.potok, s.pauza, gotovo, d]);

  return (
    <div className={st.potokKutia}>
      <div className={st.potokGlava}>
        <b>Входящи · 2 апартамента</b>
        <div className={st.potokButoni}>
          {!gotovo && (
            <button type="button" className={`${st.btn} ${st.btnMalak}`} onClick={() => d({ t: "pauza" })}>
              {s.pauza ? "▶ Продължи" : "⏸ Пауза"}
            </button>
          )}
          {!gotovo && (
            <button type="button" className={`${st.btn} ${st.btnMalak}`} onClick={() => d({ t: "pokaziVsichko" })}>
              Покажи края
            </button>
          )}
        </div>
      </div>
      <ol className={st.potok} aria-live="polite">
        {NOSHT.slice(0, s.potok).map((e) => {
          const iz = e.id === "internet" && s.kogaTarsi === "vsichko" ? { tekst: "🔔 казано ти веднага", klas: "hapZhalt" } : IZHOD[e.izhod];
          return (
            <li key={e.id} className={st.sabitie}>
              <div className={st.sabitieGore}>
                <span className={st.chas}>{e.chas}</span>
                <span>
                  {FLAG[e.ezik]} {e.gost} · Ап. {e.ap} · {e.kanal}
                </span>
                <span className={`${st.hap} ${st[iz.klas]}`}>{iz.tekst}</span>
              </div>
              <b className={st.sabitieZ}>{e.zaglavie}</b>
              <ul className={st.redove}>
                {rodoveZa(e, s).map((r, i) => (
                  <li key={i} data-koi={r.koi}>
                    <span className={st.chasMalak}>{r.chas}</span>
                    <span>
                      {r.tekst}
                      {r.bg && <small className={st.redPrevod}> · {r.bg}</small>}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
      {gotovo && (
        <div className={st.potokKrai}>
          <b>Нощта мина ✓</b> {o.vaprosi} въпроса от гости, {o.sami} решени без теб, {o.rezervacii} нова резервация.{" "}
          {s.kogaTarsi === "vsichko" ? "Потърси те 1 път." : "Не те събуди нито веднъж."} <span className={st.primernoTih}>примерна нощ</span>
          <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={() => d({ t: "idi", n: 1 })}>
            Виж разговора за котлона →
          </button>
        </div>
      )}
    </div>
  );
}

/* Стъпка 2: целият разговор за котлона; тя сменя дали вижда превода. */
export function Kotlon({ s, d }: { s: Sastoyanie; d: (a: Deistvie) => void }) {
  return (
    <div className={st.dvePoleta}>
      <Telefon zaKogo="разговорът с Йонас, Ап. 1 (Airbnb)" chas="21:58">
        {kotlonRazgovor().map((b, i) => (
          <Mehurche key={i} b={b} bg={s.bg} ime="Йонас" />
        ))}
      </Telefon>
      <div className={st.strana}>
        <PrevodBtn bg={s.bg} smeni={(v) => d({ t: "bg", v })} />
        <dl className={st.fakti}>
          <div>
            <dt>Отговор след</dt>
            <dd>8 секунди, в 21:52</dd>
          </div>
          <div>
            <dt>Откъде знае</dt>
            <dd>От упътването на котлона в Ап. 1, което качваш веднъж (примерно).</dd>
          </div>
          <div>
            <dt>Колко време чака гостът</dt>
            <dd>6 минути до „Работи“. Ти не си вдигала телефона.</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

/* Стъпка 3: предаването на човек. Настройката „Кога ме търси“ се сменя тук и важи навсякъде. */
export function Predava({ s, d }: { s: Sastoyanie; d: (a: Deistvie) => void }) {
  const vednaga = s.kogaTarsi === "vsichko";
  return (
    <div className={st.dvePoleta}>
      <div className={st.strana}>
        <Izbor
          etiket="Кога да ме търси"
          stoinosti={["spesno", "vsichko"]}
          imena={{ spesno: "Само за спешното", vsichko: "И за повреди, които не реши" }}
          izbrano={s.kogaTarsi}
          smeni={(v) => d({ t: "kogaTarsi", v })}
        />
        <p className={st.belezhkaMalka}>Спешно е, каквото ти решиш. Примерно: вода, ток, вход в апартамента.</p>
        <Telefon zaKogo="какво получава Йонас в 23:27" chas="23:27">
          <Mehurche b={internetOtgovor(s)} bg={s.bg} ime="Йонас" />
        </Telefon>
      </div>
      <Telefon zaKogo="твоят телефон в 23:27" chas="23:27">
        {vednaga ? (
          <div className={st.izvestie} key="v">
            <b>🔔 Ап. 1 · Йонас (Airbnb)</b>
            <p>Интернетът не работи и след рестарт на рутера. Стъпките са пробвани. Пиши му или прати човек сутринта.</p>
            <small>Едно известие. Целият разговор е с превод на български.</small>
          </div>
        ) : (
          <div className={st.tiho} key="t">
            <b>🌙 Тихо</b>
            <p>Нищо спешно. Интернетът в Ап. 1 те чака в отчета в 8:00.</p>
          </div>
        )}
      </Telefon>
    </div>
  );
}
