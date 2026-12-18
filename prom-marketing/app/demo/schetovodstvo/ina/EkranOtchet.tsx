"use client";

import { useState, type FormEvent } from "react";
import { useTiker, type Sistema } from "./obshti";
import { NE_ZNAM, ZADACHI, otchet, razpoznai, rezultat, stapki, type Zadacha } from "./otchet";
import st from "./sistema.module.css";

/* Краят на демото: отчетът в 8:00 като чат на телефона ѝ („Пише…“ преди всяко съобщение)
   и „Кажи му задача“ с чипове и свободен текст. */

const T_SAOBSHTENIE = 1100;
const T_STAPKA = 700;

export default function EkranOtchet({ s }: { s: Sistema }) {
  const sao = otchet(s);
  const [ms, setMs] = useState(0);
  const pokazani = s.namaleno ? sao.length : Math.min(Math.floor(ms / T_SAOBSHTENIE), sao.length);
  const pishe = pokazani < sao.length;

  const [tekst, setTekst] = useState("");
  const [zadacha, setZadacha] = useState<Zadacha | null>(null);
  const [neZnam, setNeZnam] = useState(false);
  const [zMs, setZMs] = useState(0);

  useTiker(!s.namaleno && pishe, (dt) => setMs((x) => x + dt));
  const st3 = zadacha ? stapki(zadacha.id) : [];
  const zKraj = (st3.length + 1) * T_STAPKA;
  useTiker(!s.namaleno && zadacha !== null && zMs < zKraj, (dt) => setZMs((x) => x + dt));
  const vidimiStapki = s.namaleno ? st3.length : Math.min(Math.floor(zMs / T_STAPKA), st3.length);
  const zGotova = zadacha !== null && (s.namaleno || zMs >= zKraj);

  const dai = (z: Zadacha | null, t: string) => {
    setTekst(t);
    setZadacha(z);
    setNeZnam(z === null);
    setZMs(0);
  };

  const prati = (e: FormEvent) => {
    e.preventDefault();
    if (!tekst.trim()) return;
    dai(razpoznai(tekst), tekst);
  };

  return (
    <div className={`${st.ekran} ${st.otchetMrezha}`}>
      <div className={st.telefon}>
        <div className={st.telefonGlava}>
          <span className={st.telefonAvatar} aria-hidden="true">
            AI
          </span>
          <span>
            <b>Кантората · AI</b>
            <small>{pishe ? "пише…" : "на линия"}</small>
          </span>
          <span className={st.telefonChas}>08:00</span>
        </div>
        <ol className={st.chat} aria-live="polite">
          {sao.slice(0, pokazani).map((t, i) => (
            <li key={t} className={i === sao.length - 1 ? st.chatKrai : st.chatSao}>
              {t}
            </li>
          ))}
          {pishe ? (
            <li className={st.chatPishe} aria-label="Пише">
              <span />
              <span />
              <span />
            </li>
          ) : null}
        </ol>
        {pishe ? (
          <button type="button" className={st.btnMalak} onClick={() => setMs(sao.length * T_SAOBSHTENIE)}>
            Покажи целия отчет
          </button>
        ) : null}
      </div>

      <div className={st.zadacha}>
        <p className={st.zadachaZaglavie}>🎙 Кажи му задача</p>
        <p className={st.malko}>С думи или с глас от телефона. Натисни някоя или напиши своя.</p>
        <div className={st.chipove}>
          {ZADACHI.map((z) => (
            <button key={z.id} type="button" aria-pressed={zadacha?.id === z.id} onClick={() => dai(z, z.chip)}>
              {z.chip}
            </button>
          ))}
        </div>
        <form className={st.zadachaForma} onSubmit={prati}>
          <label htmlFor="ina-zadacha" className={st.skrito}>
            Твоята задача
          </label>
          <input
            id="ina-zadacha"
            value={tekst}
            onChange={(e) => setTekst(e.target.value)}
            placeholder="Напиши задача…"
            autoComplete="off"
          />
          <button type="submit" className={st.btnGlavenMalak}>
            Дай задачата
          </button>
        </form>
        <div aria-live="polite">
          {neZnam ? <p className={st.iska}>{NE_ZNAM}</p> : null}
          {zadacha ? (
            <div className={st.zadachaRabota}>
              <ol className={st.zadachaStapki}>
                {st3.slice(0, vidimiStapki).map((x) => (
                  <li key={x}>✓ {x}</li>
                ))}
                {!zGotova && vidimiStapki < st3.length ? <li className={st.zadachaTek}>{st3[vidimiStapki]}…</li> : null}
              </ol>
              {zGotova ? (
                <ul className={st.zadachaRezultat}>
                  {rezultat(zadacha.id).map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
