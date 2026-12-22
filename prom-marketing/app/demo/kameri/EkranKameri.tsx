"use client";

import { useState } from "react";
import { OBEKTI, PRAG_MAX, PRAG_MIN, type ObektId } from "./danni";
import type { Linia } from "./dvijenie";
import { JivaKamera, type Otchitane } from "./JivaKamera";
import { Chasove } from "./Chasove";
import { broi, chasTekst, doMomenta, itog, kameraPo, opashki, pari } from "./smetki";
import type { Den } from "./useKameri";
import st from "./ekrani.module.css";

/* Стъпки 1 и 2: живата камера, броячите и правилата, които човекът сменя сам. */

export function EkranKameri({ d }: { d: Den }) {
  const [skok, setSkok] = useState(0);
  const o = OBEKTI.find((x) => x.id === d.obekt) ?? OBEKTI[0];

  const kamChas = (h: number) => {
    d.setVreme(h);
    d.setVarvi(true);
    setSkok((n) => n + 1);
  };

  return (
    <div className={st.kameri}>
      <div className={st.tabove} role="group" aria-label="Обект">
        {OBEKTI.map((x) => (
          <button key={x.id} type="button" className={`${st.tab} ${x.id === o.id ? st.tabAkt : ""}`} aria-pressed={x.id === o.id} onClick={() => d.izberiKamera(x.id, x.kameri[0].id)}>
            {x.kratko}
          </button>
        ))}
      </div>
      <div className={st.kamChipove} role="group" aria-label={`Камери: ${o.ime}`}>
        {o.kameri.map((k) => (
          <button key={k.id} type="button" className={`${st.chip} ${k.id === d.kamera ? st.chipAkt : ""}`} aria-pressed={k.id === d.kamera} onClick={() => d.izberiKamera(o.id, k.id)}>
            {k.ime}
          </button>
        ))}
      </div>
      <Zhivo key={`${d.kamera}|${d.pusk}|${skok}`} d={d} />
      <Chasove obekt={o} vreme={d.vreme} kraj={d.kraj} izberi={kamChas} />
    </div>
  );
}

function Zhivo({ d }: { d: Den }) {
  const k = kameraPo(d.kamera) ?? { ...OBEKTI[0].kameri[0], obekt: OBEKTI[0] };
  const o = k.obekt;
  const [nachalo] = useState(d.vreme);
  const [kadri, setKadri] = useState(0);
  const saLinia = k.vid === "prohod" || k.vid === "vhod";
  const kolona = k.vid === "kasa" ? "belejki" : k.vid === "zala" || d.linia === "shtand" ? "spreli" : "minali";
  const [baza, setBaza] = useState(() => doMomenta(o, nachalo, kolona));
  const [ot, setOt] = useState<Otchitane>({ presichania: 0, belejki: 0, chakat: 0, vKadara: 0, vreme: nachalo });

  const smeniLinia = (l: Linia) => {
    if (l === d.linia) return;
    d.setLinia(l);
    setBaza(doMomenta(o, d.vreme, l === "shtand" ? "spreli" : "minali"));
    setOt((x) => ({ ...x, presichania: 0 }));
  };

  const it = itog(o);
  const glaven = d.kraj
    ? it[kolona]
    : k.vid === "zala"
      ? ot.vKadara + (d.popraven ? 0 : 1)
      : baza + (k.vid === "kasa" ? ot.belejki : ot.presichania);
  const etiket = k.vid === "kasa" ? "бележки днес" : k.vid === "zala" ? (d.kraj ? "влезли днес" : "хора в залата") : `${d.linia === "shtand" ? o.spreliDuma : "минали"} днес`;
  const signali = opashki(d.prag);
  const saOpashka = k.vid === "prohod" || k.vid === "kasa";
  const alarma = saOpashka && !d.kraj && ot.chakat > d.prag;
  const kasa = o.kameri.find((x) => x.vid === "kasa");

  return (
    <>
      <div className={st.scena}>
        <JivaKamera
          obekt={o}
          kamera={k}
          nachalo={nachalo}
          kraj={d.kraj}
          varvi={d.varvi && !d.malko}
          linia={saLinia ? d.linia : "prohod"}
          liniaX={d.liniaX}
          popraven={d.popraven}
          kadri={kadri}
          premesti={d.setLiniaX}
          otchet={(x) => {
            setOt(x);
            if (!d.kraj) d.setVreme(x.vreme);
          }}
        />
        <span className={st.scenaChas}>{d.kraj ? "20:00, край на деня" : chasTekst(d.vreme)}</span>
        {alarma ? (
          <p className={st.izvestie} role="status">
            <b>Опашка: {ot.chakat} души</b>
            <span>Прагът ти е {d.prag}, съобщението е пратено.</span>
          </p>
        ) : null}
      </div>

      <div className={st.broyachi}>
        <p className={st.broyachGlaven} data-broyach="glaven" data-baza={baza} data-novi={k.vid === "kasa" ? ot.belejki : ot.presichania}>
          <b key={glaven}>{broi(glaven)}</b>
          <span>{etiket}</span>
        </p>
        <p className={st.broyach}>
          <b className={alarma ? st.nadPraga : ""}>{d.kraj ? 0 : saOpashka ? ot.chakat : broi(doMomenta(o, d.vreme, "spreli"))}</b>
          <span>{saOpashka ? "чакат" : "влезли"}</span>
        </p>
        <p className={st.broyach}>
          <b>{pari(doMomenta(o, d.kraj ? 20 : d.vreme, "oborot"))}</b>
          <span>оборот днес</span>
        </p>
      </div>

      <div className={st.kontroli}>
        {d.kraj ? (
          <button type="button" className={st.btn} onClick={d.otNachalnoVreme}>
            ▶ Върни се в 17:24
          </button>
        ) : (
          <>
            {d.malko ? (
              <button type="button" className={st.btn} onClick={() => setKadri((n) => n + 1)}>
                Следващ кадър
              </button>
            ) : (
              <button type="button" className={st.btn} onClick={() => d.setVarvi(!d.varvi)}>
                {d.varvi ? "❚❚ Пауза" : "▶ Продължи"}
              </button>
            )}
            <button type="button" className={st.btn} onClick={() => d.setVreme(20)}>
              Покажи края на деня
            </button>
          </>
        )}
      </div>

      <div className={`${st.pravila} ${d.stapka === 1 ? st.pravilaAkt : ""}`}>
        {saLinia ? (
          <div className={st.pravilo}>
            <span className={st.praviloIme}>Линията брои</span>
            <div className={st.dvoen} role="group" aria-label="Къде е линията">
              <button type="button" className={d.linia === "prohod" ? st.dvoenAkt : ""} aria-pressed={d.linia === "prohod"} onClick={() => smeniLinia("prohod")}>
                всички минали
              </button>
              <button type="button" className={d.linia === "shtand" ? st.dvoenAkt : ""} aria-pressed={d.linia === "shtand"} onClick={() => smeniLinia("shtand")}>
                само {o.spreliDuma === "влезли" ? "влезлите" : "спрелите"}
              </button>
            </div>
          </div>
        ) : null}
        {k.vid === "zala" ? (
          <div className={st.pravilo}>
            <span className={st.praviloIme}>{d.popraven ? "Манекенът е запомнен, вече не го брои" : "AI брои манекена вдясно за човек"}</span>
            <button type="button" className={st.btnMal} onClick={d.popravi}>
              {d.popraven ? "Върни" : "Това е манекен"}
            </button>
          </div>
        ) : null}
        {saOpashka ? (
          <div className={st.pravilo}>
            <span className={st.praviloIme}>
              Кажи ми при опашка над <b>{d.prag}</b> души
              <small aria-live="polite">
                {signali.length === 0 ? "Днес: нито едно съобщение" : `Днес, трите обекта: ${signali.length} ${signali.length === 1 ? "съобщение" : "съобщения"}`}
              </small>
            </span>
            <span className={st.stapkov}>
              <button type="button" aria-label="Намали прага" disabled={d.prag <= PRAG_MIN} onClick={() => d.setPrag(d.prag - 1)}>
                −
              </button>
              <button type="button" aria-label="Увеличи прага" disabled={d.prag >= PRAG_MAX} onClick={() => d.setPrag(d.prag + 1)}>
                +
              </button>
            </span>
          </div>
        ) : kasa ? (
          <div className={st.pravilo}>
            <span className={st.praviloIme}>Опашката тук се следи от камерата на касата</span>
            <button type="button" className={st.btnMal} onClick={() => d.izberiKamera(o.id as ObektId, kasa.id)}>
              Отвори я
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}

