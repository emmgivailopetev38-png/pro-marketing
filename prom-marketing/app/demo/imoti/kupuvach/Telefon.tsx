"use client";

import { useEffect, useRef } from "react";
import { broiOtgovoreni, broiSekcia, sekciaGotova } from "./brif";
import { BROY, NE_ZNAM, SEKCII, sVaprosi, type Otgovori, type Vapros } from "./vaprosi";
import st from "./klient.module.css";

export type Ekran = "vhod" | "tablo" | "vaprosi" | "kray";

export type TelefonProps = {
  ekran: Ekran;
  setEkran: (e: Ekran) => void;
  kod: boolean;
  setKod: (v: boolean) => void;
  otg: Otgovori;
  setOtg: (f: (o: Otgovori) => Otgovori) => void;
  sek: number;
  setSek: (n: number) => void;
  primerno: () => void;
  kamBrif: () => void;
};

function prevklyuchi(otg: Otgovori, v: Vapros, id: string): string[] {
  const tek = otg[v.id] ?? [];
  if (id === NE_ZNAM) return tek.includes(id) ? [] : [id];
  if (!v.mnogo) return [id];
  if (id === "nyama") return tek.includes(id) ? [] : [id];
  const bez = tek.filter((x) => x !== NE_ZNAM && x !== "nyama");
  return bez.includes(id) ? bez.filter((x) => x !== id) : [...bez, id];
}

function Marka({ mala }: { mala?: boolean }) {
  return (
    <div className={mala ? st.markaMala : st.marka} role="img" aria-label="СЛЪНЧЕВ КВАРТАЛ">
      <span>СЛЪНЧЕВ КВАРТАЛ</span>
    </div>
  );
}

function Vhod({ kod, setKod, setEkran }: Pick<TelefonProps, "kod" | "setKod" | "setEkran">) {
  return (
    <div className={st.ekranTel}>
      <Marka />
      <h2 className={st.telH}>Добре дошли.</h2>
      <p className={st.telP}>Тук отговаряте на въпросите за Вашия апартамент до ключ.</p>
      <label className={st.pole}>
        <span>Телефон</span>
        <input type="tel" inputMode="tel" defaultValue="0888 000 000" autoComplete="off" />
      </label>
      {kod ? (
        <>
          <div className={st.pole}>
            <span id="kod-et">Код от съобщението</span>
            <div className={st.kod} role="group" aria-labelledby="kod-et">
              {["4", "8", "2", "1"].map((c, i) => (
                <b key={i}>{c}</b>
              ))}
            </div>
          </div>
          <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={() => setEkran("tablo")}>
            Влез
          </button>
        </>
      ) : (
        <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={() => setKod(true)}>
          Изпрати код
        </button>
      )}
      <p className={st.dreben}>Демо: входът е примерен, нищо не се изпраща.</p>
    </div>
  );
}

function Tablo(p: TelefonProps) {
  const broi = broiOtgovoreni(p.otg);
  const sledva = SEKCII.findIndex((s) => !sekciaGotova(p.otg, s.id));
  return (
    <div className={st.ekranTel}>
      <div className={st.telGlava}>
        <Marka mala />
        <span className={st.znachka}>▶ Симулация</span>
      </div>
      <h2 className={st.telH}>Апартамент · вход Б, ап. 12 <small>(примерно)</small></h2>
      <div className={st.progRed}>
        <div className={st.prog} role="progressbar" aria-valuemin={0} aria-valuemax={BROY} aria-valuenow={broi} aria-label="Отговорени въпроси">
          <span style={{ width: `${(broi / BROY) * 100}%` }} />
        </div>
        <b>{broi}/{BROY}</b>
      </div>
      <p className={st.dreben}>Отнема около 20 минути. Може на части. В демото отговорите остават само в този прозорец.</p>
      <ul className={st.sekcii}>
        {SEKCII.map((s, i) => {
          const n = sVaprosi(s.id).length;
          const gotova = sekciaGotova(p.otg, s.id);
          return (
            <li key={s.id}>
              <button type="button" className={st.sekKarta} data-gotova={gotova ? "1" : undefined} onClick={() => { p.setSek(i); p.setEkran("vaprosi"); }}>
                <span className={st.sekIkona} aria-hidden="true">{s.ikona}</span>
                <span className={st.sekIme}>{s.ime}</span>
                <span className={st.sekBroi}>{gotova ? "✓" : `${broiSekcia(p.otg, s.id)}/${n}`}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {broi === BROY ? (
        <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={() => p.setEkran("kray")}>Готово, към края</button>
      ) : (
        <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={() => { p.setSek(Math.max(sledva, 0)); p.setEkran("vaprosi"); }}>
          {broi === 0 ? "Започни" : "Продължи"}
        </button>
      )}
      <button type="button" className={`${st.btn} ${st.btnVtori}`} onClick={p.primerno}>Попълни примерно</button>
    </div>
  );
}

function Vaprosi(p: TelefonProps) {
  const s = SEKCII[p.sek];
  const broi = broiOtgovoreni(p.otg);
  const posledna = p.sek === SEKCII.length - 1;
  return (
    <div className={st.ekranTel}>
      <div className={st.progRed}>
        <div className={st.prog} role="progressbar" aria-valuemin={0} aria-valuemax={BROY} aria-valuenow={broi} aria-label="Отговорени въпроси">
          <span style={{ width: `${(broi / BROY) * 100}%` }} />
        </div>
        <b>{broi}/{BROY}</b>
      </div>
      <p className={st.sekZaglavie}>Секция {p.sek + 1} от {SEKCII.length}</p>
      <h2 className={st.telH}><span aria-hidden="true">{s.ikona}</span> {s.ime}</h2>
      {sVaprosi(s.id).map((v) => (
        <fieldset key={v.id} className={st.vapros}>
          <legend>{v.t}</legend>
          {v.mnogo ? <p className={st.dreben}>Може няколко.</p> : null}
          <div className={st.chipove}>
            {v.opcii.map((o) => {
              const akt = (p.otg[v.id] ?? []).includes(o.id);
              return (
                <button key={o.id} type="button" className={o.mostra ? `${st.chip} ${st.chipMostra}` : st.chip} aria-pressed={akt}
                  onClick={() => p.setOtg((m) => ({ ...m, [v.id]: prevklyuchi(m, v, o.id) }))}>
                  {o.mostra ? (
                    <span className={st.mostra} aria-hidden="true">
                      {o.mostra.map((c) => <i key={c} style={{ background: c }} />)}
                    </span>
                  ) : null}
                  {o.t}
                </button>
              );
            })}
            <button type="button" className={`${st.chip} ${st.chipNezn}`} aria-pressed={(p.otg[v.id] ?? []).includes(NE_ZNAM)}
              onClick={() => p.setOtg((m) => ({ ...m, [v.id]: prevklyuchi(m, v, NE_ZNAM) }))}>
              Още не знам
            </button>
          </div>
        </fieldset>
      ))}
      <div className={st.navRed}>
        <button type="button" className={`${st.btn} ${st.btnTih}`} onClick={() => (p.sek === 0 ? p.setEkran("tablo") : p.setSek(p.sek - 1))}>Назад</button>
        <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={() => (posledna ? p.setEkran("kray") : p.setSek(p.sek + 1))}>
          {posledna ? "Готово" : "Напред"}
        </button>
      </div>
      <button type="button" className={st.linkBtn} onClick={() => p.setEkran("tablo")}>Запази и продължи по-късно</button>
    </div>
  );
}

function Kray(p: TelefonProps) {
  const broi = broiOtgovoreni(p.otg);
  return (
    <div className={st.ekranTel}>
      <Marka mala />
      <div className={st.krayZnak} aria-hidden="true">✓</div>
      <h2 className={st.telH}>Готово ✓ Благодарим!</h2>
      <p className={st.telP}>Офисът на продажби ще Ви покаже 3 варианта в 3D.</p>
      <p className={st.dreben}>Отговорени: {broi} от {BROY}. {broi < BROY ? "Останалите минавате на срещата." : "Нищо не остава за попълване."}</p>
      <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={p.kamBrif}>Виж какво получава офисът →</button>
      <button type="button" className={st.linkBtn} onClick={() => p.setEkran("tablo")}>Промени отговорите</button>
    </div>
  );
}

export function Telefon(p: TelefonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const parvo = useRef(true);
  useEffect(() => {
    if (parvo.current) {
      parvo.current = false;
      return;
    }
    if (!ref.current) return;
    ref.current.scrollTop = 0;
    if (window.innerWidth < 1000) ref.current.scrollIntoView({ block: "start" });
  }, [p.ekran, p.sek]);

  return (
    <div className={st.tel} ref={ref}>
      {p.ekran === "vhod" ? <Vhod kod={p.kod} setKod={p.setKod} setEkran={p.setEkran} /> : null}
      {p.ekran === "tablo" ? <Tablo {...p} /> : null}
      {p.ekran === "vaprosi" ? <Vaprosi {...p} /> : null}
      {p.ekran === "kray" ? <Kray {...p} /> : null}
    </div>
  );
}
