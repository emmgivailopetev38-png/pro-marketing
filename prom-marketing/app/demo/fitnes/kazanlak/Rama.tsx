"use client";

import { useEffect, useRef, useState } from "react";
import st from "./fitnes.module.css";
import { GLAVI, KARTA_DO, NOV, STAPKI, STEFAN, type Pravila, type Sastoyanie } from "./danni";
import { ChlenskaKarta, KlientEkran, SobstvenikEkran, StefanSaobshtenie, Telefon, Vrata, type VrataSv } from "./Telefoni";
import { Lenta, OtchetChat, PravilaPanel } from "./Otchet";

export type Deistvie =
  | { t: "idi"; n: number }
  | { t: "reshi"; r: "odobren" | "otkazan" }
  | { t: "vrani" }
  | { t: "platil" }
  | { t: "vlez" }
  | { t: "stefanOpit" }
  | { t: "stefanPlati" }
  | { t: "pravila"; p: Pravila }
  | { t: "otnachalo" };

function maloDvizhenie() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* Вратата според стъпката. */
function vrataZa(s: Sastoyanie, faza: number): { sv: VrataSv; nadpis: string; pod: string } {
  if (s.stapka === 4) {
    if (s.stefanPlatil) return { sv: "zeleno", nadpis: "Отворено · 19:08", pod: `${STEFAN.kratko} поднови от линка и влезе.` };
    if (s.stefanOpit) return { sv: "cherveno", nadpis: "Картата е изтекла", pod: `Вратата не отвори. ${STEFAN.ime} получи линк за подновяване.` };
    return { sv: "chaka", nadpis: `${STEFAN.kratko} идва в 19:05`, pod: `Картата му изтече на ${STEFAN.iztekla}.` };
  }
  if (s.stapka === 3) {
    if (s.vlyazal) return { sv: "zeleno", nadpis: `Отворено · ${NOV.vlyazalV}`, pod: `${NOV.ime} влезе. Турникетът пусна 1 човек.` };
    return { sv: "chaka", nadpis: "Чака QR код", pod: "Четецът е на вратата, до дръжката." };
  }
  if (s.reshenie === "otkazan") return { sv: "cherveno", nadpis: `${NOV.ime} не е пуснат`, pod: "Ти го отказа. Вратата няма да го пусне." };
  if (s.reshenie === "odobren" && faza >= 3) return { sv: "zeleno", nadpis: `${NOV.ime} може да влиза`, pod: `Картата му е активна до ${KARTA_DO}.` };
  return { sv: "chaka", nadpis: "Затворено за нови", pod: "Пуска само членове с активна карта." };
}

export function Rama({ s, d }: { s: Sastoyanie; d: (a: Deistvie) => void }) {
  const [faza, setFaza] = useState(0);
  const timeri = useRef<number[]>([]);
  const stapka = STAPKI[s.stapka];
  const efFaza = s.platil ? 3 : faza;

  useEffect(() => () => timeri.current.forEach((t) => window.clearTimeout(t)), []);

  function reshi(r: "odobren" | "otkazan") {
    d({ t: "reshi", r });
    if (r !== "odobren") return;
    if (maloDvizhenie()) {
      d({ t: "platil" });
      return;
    }
    timeri.current.push(
      window.setTimeout(() => setFaza(1), 700),
      window.setTimeout(() => setFaza(2), 1700),
      window.setTimeout(() => d({ t: "platil" }), 2600),
    );
  }

  function otnachalo() {
    timeri.current.forEach((t) => window.clearTimeout(t));
    setFaza(0);
    d({ t: "otnachalo" });
  }

  const vr = vrataZa(s, efFaza);
  const n = s.stapka;
  const sledvashta = STAPKI[n + 1];

  return (
    <div className={st.rama} id="demo">
      <div className={st.ramaLenta}>
        <b>Твоят фитнес · Достъп</b>
        <span className={st.simulacia}>▶ Симулация на един ден</span>
      </div>
      <nav className={st.menu} aria-label="Екраните на системата">
        {GLAVI.map((g) => {
          const parva = STAPKI.findIndex((x) => x.glava === g.id);
          const akt = stapka.glava === g.id;
          const vidyana = STAPKI.some((x, i) => x.glava === g.id && s.vidyani.includes(i));
          return (
            <button
              key={g.id}
              type="button"
              className={st.menuBtn}
              aria-current={akt ? "step" : undefined}
              onClick={() => d({ t: "idi", n: parva })}
            >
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
        {n <= 2 && (
          <>
            <Telefon zaKogo="телефонът на новия човек" chas="18:31" akt={n === 0 || n === 2 || (n === 1 && (efFaza >= 1 || s.reshenie === "otkazan"))}>
              <KlientEkran s={s} faza={n === 2 ? 3 : efFaza} izprati={() => d({ t: "idi", n: 1 })} />
            </Telefon>
            <Telefon zaKogo="твоят телефон" chas="18:31" akt={n === 1}>
              <SobstvenikEkran s={s} reshi={reshi} />
              {s.reshenie === "otkazan" && (
                <button type="button" className={`${st.btn} ${st.btnTih} ${st.vrani}`} onClick={() => d({ t: "vrani" })}>
                  Върни молбата и пробвай „Одобри“
                </button>
              )}
            </Telefon>
            <Vrata {...vr} akt={n === 1 && (efFaza >= 3 || s.reshenie === "otkazan")} />
          </>
        )}
        {n === 3 && (
          <>
            <Telefon zaKogo="телефонът на Мартин" chas={NOV.vlyazalV} akt>
              <ChlenskaKarta ime={NOV.ime} inic={NOV.inic} do={KARTA_DO} />
            </Telefon>
            <div className={st.vrataKolona} data-akt="">
              <Vrata {...vr} />
              <button
                type="button"
                className={`${st.btn} ${st.btnGlaven} ${s.vlyazal ? "" : st.puls}`}
                onClick={() => d({ t: "vlez" })}
                disabled={s.vlyazal}
              >
                {s.vlyazal ? "Влезе ✓" : "Покажи QR кода на четеца"}
              </button>
            </div>
          </>
        )}
        {n === 4 && (
          <>
            <Telefon zaKogo={`телефонът на ${STEFAN.ime}`} chas={STEFAN.opitV} akt={s.stefanOpit && !s.stefanPlatil}>
              {s.stefanPlatil ? (
                <ChlenskaKarta ime={STEFAN.kratko} inic="СД" do={KARTA_DO} />
              ) : s.stefanOpit ? (
                <StefanSaobshtenie />
              ) : (
                <div className={st.izteklaKarta}>
                  <b>{STEFAN.kratko}</b>
                  <span>Картата изтече на {STEFAN.iztekla}</span>
                </div>
              )}
            </Telefon>
            <div className={st.vrataKolona} data-akt="">
              <Vrata {...vr} />
              {!s.stefanOpit ? (
                <button type="button" className={`${st.btn} ${st.btnGlaven} ${st.puls}`} onClick={() => d({ t: "stefanOpit" })}>
                  {STEFAN.ime} показва картата си
                </button>
              ) : (
                <button
                  type="button"
                  className={`${st.btn} ${st.btnGlaven} ${s.stefanPlatil ? "" : st.puls}`}
                  onClick={() => d({ t: "stefanPlati" })}
                  disabled={s.stefanPlatil}
                >
                  {s.stefanPlatil ? "Поднови и влезе ✓" : `${STEFAN.ime} плаща от линка`}
                </button>
              )}
            </div>
          </>
        )}
        {n === 5 && (
          <>
            <div className={st.pravilaKolona} data-akt="">
              <PravilaPanel p={s.pravila} smeni={(p) => d({ t: "pravila", p })} />
            </div>
            <Telefon zaKogo="отчетът ти вечерта" chas="21:00" akt>
              <OtchetChat s={s} />
            </Telefon>
          </>
        )}
        {n === 6 && (
          <>
            <Telefon zaKogo="твоят телефон" chas="21:00" akt>
              <OtchetChat s={s} pishe />
            </Telefon>
            <div data-akt="">
              <Lenta s={s} />
            </div>
          </>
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
          <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={otnachalo}>
            ⟲ Пусни отначало
          </button>
        )}
      </div>
      {n < STAPKI.length - 1 && (
        <button type="button" className={st.pokazhiKraya} onClick={() => d({ t: "idi", n: STAPKI.length - 1 })}>
          Покажи края: отчета вечерта
        </button>
      )}
      <p className={st.belezhka}>Хората, часовете и сумите са примерни. В системата влизат твоите членове.</p>
    </div>
  );
}
