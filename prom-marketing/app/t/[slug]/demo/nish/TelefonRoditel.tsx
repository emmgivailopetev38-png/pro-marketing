"use client";

import { useState } from "react";
import { RECEPCIA_TEL, SABITIA, USLUGI, ZAPISI, denKratko, type RedTel, type UslugaId, type Zapis } from "./danni";
import { napomnyaniaRed, potvarzhdenie, svobodni } from "./smetki";
import type { Den } from "./useDen";
import e from "./ekrani.module.css";

/* Телефонът на родителя: по време на деня показва какво натиска родителят,
   а в „Сега опитайте Вие“ става жив и записва истински час в графика на демото. */

function Red({ r }: { r: RedTel }) {
  if (r.vid === "izbor") return <p className={e.tIzbor}>✓ {r.t}</p>;
  if (r.vid === "info") return <p className={e.tInfo}>{r.t}</p>;
  if (r.vid === "roditel") return <p className={e.tRoditel}>{r.t}</p>;
  if (r.vid === "greshka") return <p className={e.tGreshka}>{r.t}</p>;
  if (r.vid === "butoni")
    return (
      <p className={e.tButoni}>
        {r.t.split("|").map((b) => (
          <span key={b}>{b}</span>
        ))}
      </p>
    );
  return <p className={e.tSistema}>{r.t}</p>;
}

function Simulacia({ d }: { d: Den }) {
  if (d.hod < 0)
    return (
      <div className={e.telEkran}>
        <p className={e.telZ}>Запишете час · Център „Ниш“</p>
        <ul className={e.telUslugiSivi} aria-hidden="true">
          {USLUGI.map((u) => (
            <li key={u.id}>{u.ime}</li>
          ))}
        </ul>
        <p className={e.tInfo}>Натиснете „▶ Пуснете деня“. 9 момента от деня минават за около 35 секунди.</p>
      </div>
    );

  if (d.gotovo)
    return (
      <div className={e.telEkran}>
        <p className={e.telZ}>21:40 · денят свърши</p>
        <p className={e.tSistema}>Всички часове от днес са в графика. Напомнянията за утре тръгнаха.</p>
        <button type="button" className={e.btnGlavenMal} onClick={() => d.otvoriStapka(1)}>
          Сега опитайте Вие →
        </button>
      </div>
    );

  const s = SABITIA[d.hod];
  const z = s.zapis ? ZAPISI.find((x) => x.id === s.zapis) : undefined;
  const pokazani = s.redove.slice(0, d.faza);
  const krai = d.faza > s.redove.length;
  return (
    <div className={e.telEkran} key={s.id}>
      <p className={e.telIzt}>
        <b>{s.chas}</b> · {s.izt}
      </p>
      {pokazani.map((r, i) => (
        <Red key={i} r={r} />
      ))}
      {krai && z && s.potvarzhdenie ? <p className={e.tViber}>{potvarzhdenie(z, d.nastroiki.napomnyane)}</p> : null}
      {krai && s.id === "e9" ? <p className={e.tSistema}>{napomnyaniaRed(d.zaeti, d.nastroiki.napomnyane)}</p> : null}
    </div>
  );
}

const dniZa = (u: UslugaId) => (u === "pluvane" ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4]);

function OpitaiVie({ d }: { d: Den }) {
  const [u, setU] = useState<UslugaId>(d.opitUsluga ?? "karmene");
  const [den, setDen] = useState<number | null>(null);
  const [chas, setChas] = useState<string | null>(null);
  const [ime, setIme] = useState("Вики, 5 мес.");
  const [gotov, setGotov] = useState<Zapis | null>(null);

  const dalzh = d.nastroiki.dalzh[u];
  const dni = dniZa(u).map((i) => ({ i, sv: svobodni(u, i, dalzh, d.zaeti, i === 0 ? d.segaMin : -1) }));
  const izbranDen = den !== null && dni.some((x) => x.i === den && x.sv.length) ? den : (dni.find((x) => x.sv.length)?.i ?? null);
  const sv = dni.find((x) => x.i === izbranDen)?.sv ?? [];
  const izbranChas = chas && sv.some((x) => x.chas === chas) ? chas : null;
  const online = d.nastroiki.online[u];

  const zapazi = () => {
    const slot = sv.find((x) => x.chas === izbranChas);
    if (izbranDen === null || !slot) return;
    setGotov(d.opitai({ usluga: u, den: izbranDen, chas: slot.chas, spec: slot.spec, dete: ime }));
    setChas(null);
  };

  if (gotov)
    return (
      <div className={e.telEkran}>
        <p className={e.telIzt}>
          <b>Viber</b> · Център „Ниш“
        </p>
        <p className={e.tViber}>{potvarzhdenie(gotov, d.nastroiki.napomnyane)}</p>
        <p className={e.tOk} role="status">
          ✓ Часът светна в графика на центъра, при „{USLUGI.find((x) => x.id === gotov.usluga)?.kratko}“.
        </p>
        <a className={e.linkDolu} href="#v-centara">
          ↓ Вижте го в графика
        </a>
        <button type="button" className={e.btnMal} onClick={() => setGotov(null)}>
          Запишете още един час
        </button>
      </div>
    );

  return (
    <div className={e.telEkran}>
      <p className={e.telZ}>Запишете час · Център „Ниш“</p>
      <fieldset className={e.izbor}>
        <legend>1. Услуга</legend>
        <div className={e.chipove}>
          {USLUGI.map((x) => (
            <button key={x.id} type="button" className={`${e.chipBtn} ${u === x.id ? e.chipAkt : ""}`} aria-pressed={u === x.id} onClick={() => setU(x.id)}>
              {x.ime}
              {!d.nastroiki.online[x.id] ? <small> · по телефона</small> : null}
            </button>
          ))}
        </div>
      </fieldset>

      {!online ? (
        <p className={e.tGreshka}>
          Тази услуга се записва по телефона. Обадете се на рецепцията: <b>{RECEPCIA_TEL}</b> (примерно)
        </p>
      ) : (
        <>
          <fieldset className={e.izbor}>
            <legend>2. Ден</legend>
            <div className={e.chipove}>
              {dni.map((x) => (
                <button
                  key={x.i}
                  type="button"
                  disabled={!x.sv.length}
                  className={`${e.chipBtn} ${izbranDen === x.i ? e.chipAkt : ""}`}
                  aria-pressed={izbranDen === x.i}
                  onClick={() => setDen(x.i)}
                >
                  {denKratko(x.i)}
                  <small>{x.sv.length ? ` · ${x.sv.length} своб.` : " · пълно"}</small>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className={e.izbor}>
            <legend>3. Свободен час</legend>
            {sv.length ? (
              <div className={e.chipove}>
                {sv.slice(0, 10).map((x) => (
                  <button key={x.chas} type="button" className={`${e.chasBtn} ${izbranChas === x.chas ? e.chipAkt : ""}`} aria-pressed={izbranChas === x.chas} onClick={() => setChas(x.chas)}>
                    {x.chas}
                  </button>
                ))}
              </div>
            ) : (
              <p className={e.tInfo}>Тази седмица е пълно. Родителят може да се запише при чакащите.</p>
            )}
          </fieldset>
          <label className={e.pole}>
            <span>4. Име и възраст на детето</span>
            <input value={ime} maxLength={40} onChange={(ev) => setIme(ev.target.value)} />
          </label>
          <button type="button" className={e.btnGlavenMal} disabled={!izbranChas} onClick={zapazi}>
            {izbranChas && izbranDen !== null ? `Запазете часа · ${denKratko(izbranDen)} · ${izbranChas}` : "Изберете час"}
          </button>
        </>
      )}
      <p className={e.dreben}>Свободните часове идват от общия график на центъра.</p>
    </div>
  );
}

export function TelefonRoditel({ d }: { d: Den }) {
  const opit = d.telRezhim === "opit";
  return (
    <div className={`${e.telefon} ${e.telRoditel} ${opit ? "" : e.telKompakt}`} id="tel-roditel">
      <div className={e.telLenta}>
        <span className={e.telAvatar} aria-hidden="true">
          👪
        </span>
        <span>
          <b>{opit ? "Вашият телефон" : "Телефонът на родителя"}</b>
          <small>{opit ? "сега опитайте Вие" : "линкът за записване"}</small>
        </span>
      </div>
      {opit ? <OpitaiVie key={d.opitUsluga ?? "nachalo"} d={d} /> : <Simulacia d={d} />}
    </div>
  );
}
