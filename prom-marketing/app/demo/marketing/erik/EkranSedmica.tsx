"use client";

import { useEffect, useRef } from "react";
import { PAPKI, postove, snimka, type Post } from "./danni";
import { KajiPanel, PravilaPanel } from "./PaneliSedmica";
import { Kadar, Risunka } from "./Snimki";
import { HOD_KRAI, type Mashina } from "./useMashina";
import st from "./ekrani.module.css";

/* Седмицата: уау-то. Папката влиза, асистентът избира 5 снимки и подрежда
   3 поста и 2 сторита в твоя дизайн. Под нея: „Кажи му“ и „Какво минава само“. */

const PARVI_SLOT_HOD = 3;

function StatusRed({ m, p }: { m: Mashina; p: Post }) {
  const odobren = m.odobreni.includes(p.id);
  if (!m.chakaTeb(p.tip) || odobren) {
    return (
      <p className={st.statusOk}>
        {odobren ? "Одобрен ✓" : "Минава само ✓"} <small>излиза {p.den}, {p.chas}</small>
      </p>
    );
  }
  if (m.popravyane === p.id) {
    return (
      <div className={st.redBtn}>
        <span className={st.dreben}>Какво да поправя?</span>
        <button type="button" className={st.btnMalak} onClick={() => m.napraviKratko(p.id, p.biznes)}>
          По-кратко
        </button>
        <button type="button" className={st.btnTihMalak} onClick={() => m.setPopravyane(null)}>
          Остави го така
        </button>
      </div>
    );
  }
  return (
    <div className={st.redBtn}>
      <span className={st.chaka}>Чака твоето „Одобри“</span>
      <button type="button" className={st.btnMalak} onClick={() => m.odobri(p.id)}>
        Одобри
      </button>
      <button type="button" className={st.btnTihMalak} onClick={() => m.setPopravyane(p.id)}>
        Поправи
      </button>
    </div>
  );
}

export function SlotKarta({ m, p, nov }: { m: Mashina; p: Post; nov?: boolean }) {
  const s = snimka(p.snimka);
  const scena = "scena" in p ? (p as Post & { scena: typeof s.scena }).scena : s.scena;
  const kratak = m.kratki.includes(p.id);
  return (
    <li className={`${st.slot} ${nov ? st.slotNov : ""}`}>
      <div className={p.tip === "storie" ? st.slotKadarStorie : st.slotKadar}>
        <Kadar scena={scena} biznes={p.biznes} nadpis={p.nadpis} format={p.tip === "storie" ? "storie" : "kvadrat"} etiket="примерна" />
      </div>
      <div className={st.slotTyalo}>
        <p className={st.slotMeta}>
          <b>
            {p.den}, {p.chas}
          </b>
          <span className={p.tip === "storie" ? st.znakStorie : st.znakPost}>{p.tip === "storie" ? "Стори" : "Пост"}</span>
          {nov ? <span className={st.znakNov}>ново</span> : null}
        </p>
        <p className={st.slotKuka}>{p.kuka}</p>
        <p className={st.slotTekst}>{kratak ? p.kratko : p.tekst}</p>
        {kratak ? <p className={st.zapomnih}>Поправено и запомнено ✓</p> : null}
        {p.usluga ? <p className={st.usluga}>Води към: {p.usluga}</p> : null}
        <StatusRed m={m} p={p} />
      </div>
    </li>
  );
}

function Papka({ m }: { m: Mashina }) {
  const papka = PAPKI[m.biznes];
  const izbrani = papka.snimki.filter((x) => !x.otkaz);
  const otkazi = papka.snimki.filter((x) => x.otkaz).map((x) => x.otkaz);
  const teche = m.hod >= 0 && m.hod < HOD_KRAI;
  let red = "8 примерни снимки. В системата е твоята папка.";
  if (m.hod === 0) red = `Гледам ${papka.snimki.length} снимки…`;
  if (m.hod >= 1) red = `Избрах ${izbrani.length}. Махнах ${otkazi.length}: ${otkazi.join(", ")}.`;
  if (m.hod >= PARVI_SLOT_HOD) red = `Слагам ги в твоя дизайн, пиша текст, избирам ден и час… ${Math.min(m.hod - PARVI_SLOT_HOD + 1, 5)} от 5`;
  if (m.hod >= HOD_KRAI) red = "Седмицата е подредена ✓ 3 поста и 2 сторита, от сряда до неделя.";

  const nomera = new Map(izbrani.map((x, i) => [x.id, i + 1]));
  return (
    <div className={`${st.papka} ${m.hod >= PARVI_SLOT_HOD ? st.papkaSvita : ""}`}>
      <p className={st.papkaIme}>
        {papka.ime} <span className={st.papkaPrimer}>примерни снимки</span>
      </p>
      <ul className={st.papkaSnimki} aria-label="Снимките в папката (примерни)">
        {papka.snimki.map((x, i) => {
          const izbrana = !x.otkaz;
          const pokazhi = m.hod >= 1;
          return (
            <li key={x.id} className={`${st.mini} ${pokazhi && !izbrana ? st.miniOtkaz : ""} ${pokazhi && izbrana ? st.miniIzbrana : ""}`}>
              <div className={st.miniKadar}>
                <Risunka scena={x.scena} vid={x.vid} />
                <span className={st.miniPrimer}>примерна</span>
              </div>
              <span className={st.miniEtiket}>
                {pokazhi ? (izbrana ? `✓ ${nomera.get(x.id)}` : x.otkaz) : `№${i + 1}`}
              </span>
            </li>
          );
        })}
      </ul>
      <p className={st.papkaRed} role="status">
        {red}
      </p>
      <div className={st.redBtn}>
        {m.hod < 0 ? (
          <button type="button" className={`${st.btnGlaven} ${st.puls}`} onClick={m.pusni}>
            {papka.buton}
          </button>
        ) : null}
        {teche ? (
          <button type="button" className={st.btnVtori} onClick={m.pokajiKraya}>
            Покажи края
          </button>
        ) : null}
        {m.hod >= HOD_KRAI ? (
          <button type="button" className={st.btnTihMalak} onClick={m.pusni}>
            ⟲ Пусни пак
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function EkranSedmica({ m }: { m: Mashina }) {
  const glavaRef = useRef<HTMLDivElement>(null);
  /* На телефон: щом започне пълненето, седмицата идва горе, за да се виждат първите постове. */
  useEffect(() => {
    if (m.hod !== PARVI_SLOT_HOD) return;
    if (!window.matchMedia("(max-width: 639px)").matches) return;
    glavaRef.current?.scrollIntoView({ behavior: m.malkoDvizhenie ? "auto" : "smooth", block: "start" });
  }, [m.hod, m.malkoDvizhenie]);
  const sloti = postove(m.biznes);
  const novi = m.dobaveni.filter((p) => p.biznes === m.biznes);
  const vsichki = [...sloti, ...novi];
  const pokazani = m.hod >= HOD_KRAI ? sloti.length : Math.max(0, m.hod - PARVI_SLOT_HOD + 1);
  const chakat = m.hod >= HOD_KRAI ? vsichki.filter((p) => m.chakaTeb(p.tip) && !m.odobreni.includes(p.id)).length : 0;
  const panel = m.stapka === "kaji" ? "kaji" : m.stapka === "pravila" ? "pravila" : "papka";

  return (
    <div>
      <div className={st.podMenu} role="group" aria-label="Седмицата">
        <button type="button" className={panel === "papka" ? st.podAkt : st.podBtn} onClick={() => m.otvori(m.hod < 0 ? "papka" : "sedmica")}>
          Папката
        </button>
        <button type="button" className={panel === "kaji" ? st.podAkt : st.podBtn} onClick={() => m.otvori("kaji")}>
          Кажи му
        </button>
        <button type="button" className={panel === "pravila" ? st.podAkt : st.podBtn} onClick={() => m.otvori("pravila")}>
          Какво минава само
        </button>
      </div>

      {panel === "papka" ? <Papka m={m} /> : null}
      {panel === "kaji" ? <KajiPanel m={m} /> : null}
      {panel === "pravila" ? <PravilaPanel m={m} sloti={vsichki} /> : null}

      <div ref={glavaRef} className={st.sedmicaGlava}>
        <h3 className={st.h3}>Седмицата 16–20.12</h3>
        {m.hod >= HOD_KRAI ? (
          <span className={chakat > 0 ? st.chaka : st.statusOk} role="status">
            {chakat > 0 ? `Чакат теб: ${chakat}` : "Всичко е наредено ✓"}
          </span>
        ) : null}
      </div>
      <ol className={st.sloti}>
        {sloti.map((p, i) =>
          i < pokazani ? (
            <SlotKarta key={p.id} m={m} p={p} />
          ) : (
            <li key={p.id} className={st.slotPrazen}>
              <b>
                {p.den}, {p.chas}
              </b>{" "}
              · {p.tip === "storie" ? "стори" : "пост"} · празно
            </li>
          ),
        )}
        {novi.map((p) => (
          <SlotKarta key={p.id} m={m} p={p} nov />
        ))}
      </ol>
    </div>
  );
}
