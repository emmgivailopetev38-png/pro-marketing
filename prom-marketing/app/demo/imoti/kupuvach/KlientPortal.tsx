"use client";

import { useCallback, useState } from "react";
import { Brif, type Analiz } from "./BrifEkran";
import { dopalni, vsichkoGotovo } from "./brif";
import { Telefon, type Ekran } from "./Telefon";
import { PRAZNI, PRIMERNI, type Otgovori } from "./vaprosi";
import st from "./klient.module.css";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";

type Pogled = "klient" | "kk";

export function KlientPortal({ brif }: { brif: boolean }) {
  const [pogled, setPogled] = useState<Pogled>(brif ? "kk" : "klient");
  const [ekran, setEkran] = useState<Ekran>(brif ? "kray" : "vhod");
  const [kod, setKod] = useState(false);
  const [otg, setOtgSt] = useState<Otgovori>(brif ? PRIMERNI : PRAZNI);
  const [sek, setSek] = useState(0);
  const [analiz, setAnalizSt] = useState<Analiz>(brif ? "chete" : "chaka");
  const [dopalneno, setDopalneno] = useState(false);

  const setOtg = useCallback((f: (o: Otgovori) => Otgovori) => setOtgSt(f), []);
  const setAnaliz = useCallback((a: Analiz) => setAnalizSt(a), []);

  // Отваря брифа. Липсващите отговори се допълват с примерните, своите остават.
  const otvori = useCallback(() => {
    setDopalneno(!vsichkoGotovo(otg));
    setOtgSt((o) => dopalni(o));
    setAnalizSt("chete");
    setPogled("kk");
  }, [otg]);

  const primerno = () => {
    setOtgSt(PRIMERNI);
    setDopalneno(false);
    setEkran("kray");
  };

  const kamKlient = () => setPogled("klient");

  return (
    <div className={st.stranica}>
      <div className={st.lentaMesto}>
      <div className={st.lenta}>
        <p className={st.lentaIme}><a href="/demo/imoti" className={st.nazad}>← Всички демота</a> · Вход за купувача</p>
        <div className={st.prevkl} role="group" aria-label="Гледна точка">
          <button type="button" aria-pressed={pogled === "klient"} onClick={kamKlient}>Какво вижда клиентът</button>
          <button type="button" aria-pressed={pogled === "kk"} onClick={pogled === "kk" ? undefined : otvori}>Какво вижда офисът</button>
        </div>
      </div>
      </div>

      <div className={st.obvivka}>
        <div className={st.uvod}>
          <h1 className={st.h1}>Вход за купувача</h1>
          <p className={st.uvodP}>Купувачът иска да види апартамента си готов, преди да подпише. Тук минава около 50 въпроса сам, от телефона.</p>
        </div>

        <div className={st.scena}>
          <div className={st.telKol} data-skrito={pogled === "kk" ? "1" : undefined}>
            <Telefon ekran={ekran} setEkran={setEkran} kod={kod} setKod={setKod} otg={otg} setOtg={setOtg}
              sek={sek} setSek={setSek} primerno={primerno} kamBrif={otvori} />
            <p className={st.dreben}>▶ Симулация. Отговорите живеят само в този прозорец.</p>
            <DemoDiorama tema="apartament" kade="telefon" className={dk.podH1} />
          </div>
          <div className={st.brifKol} data-skrito={pogled === "klient" ? "1" : undefined}>
            <DemoDiorama tema="apartament" kade="desktop" className={dk.podH1} />
            <Brif otg={otg} analiz={analiz} setAnaliz={setAnaliz} otvori={otvori} dopalneno={dopalneno} />
          </div>
        </div>
      </div>
    </div>
  );
}
