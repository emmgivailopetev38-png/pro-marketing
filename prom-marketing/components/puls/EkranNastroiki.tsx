"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PULS_TEMA_INFO, PULS_TEMI, type PulsNastroiki, type PulsUstroistvo } from "@/lib/puls/types";
import { greshkaTekst, pulsApi } from "./api";
import { BlokIzvestia } from "./BlokIzvestia";
import { Spodeli } from "./Spodeli";

interface Props { nastroiki: PulsNastroiki; ustroistva: PulsUstroistvo[]; zaredeni: boolean; vapidKey: string | null; qrSvg: string | null; saobshti: (t: string) => void }

const CHASOVE = Array.from({ length: 24 }, (_, i) => i);

export function EkranNastroiki({ nastroiki, ustroistva, zaredeni, vapidKey, qrSvg, saobshti }: Props) {
  const [n, setN] = useState(nastroiki);
  const [zapazeno, setZapazeno] = useState(false);
  const zapisano = useRef(nastroiki);
  const nomer = useRef(0);
  const [ustr, setUstr] = useState(ustroistva);
  const [gotovi, setGotovi] = useState(zaredeni);

  // Сървърът не ги е подал при отварянето: взимаме истинските, преди да дадем да се пипат,
  // за да не презапишем запазеното с началните стойности.
  useEffect(() => {
    if (zaredeni) return;
    let zhiv = true;
    pulsApi.nastroiki().then((r) => {
      if (!zhiv) return;
      zapisano.current = r.nastroiki;
      setN(r.nastroiki);
      setUstr(r.ustroistva);
      setGotovi(true);
    }).catch(() => undefined);
    return () => { zhiv = false; };
  }, [zaredeni]);

  const smeni = async (novo: PulsNastroiki) => {
    const moi = ++nomer.current;
    setN(novo);
    setZapazeno(false);
    try {
      await pulsApi.zapisNastroiki(novo);
      zapisano.current = novo;
      if (moi === nomer.current) setZapazeno(true);
    } catch (e) {
      if (moi === nomer.current) setN(zapisano.current);
      saobshti(greshkaTekst(e, "Настройката не се запази."));
    }
  };
  const izborChas = (pole: "tih_ot" | "tih_do", etiket: string) => (
    <label>{etiket}
      <select disabled={!gotovi} value={n[pole]} onChange={(e) => void smeni({ ...n, [pole]: Number(e.target.value) })}>
        {CHASOVE.map((h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}
      </select>
    </label>
  );

  return (
    <>
      <header className="puls-glava"><h1>Настройки</h1><p role="status" className="puls-zapazeno">{zapazeno ? "Запазено" : ""}</p></header>
      <div className="puls-dve">
        <div>
          <BlokIzvestia key={String(gotovi)} nachalni={ustr} vapidKey={vapidKey} saobshti={saobshti} />
          <section className="puls-blok">
            <h2>На телефона</h2>
            {qrSvg && <><p>Насочи камерата на телефона към кода.</p><div className="puls-qr" role="img" aria-label="QR код към promarketing.pw/puls" dangerouslySetInnerHTML={{ __html: qrSvg }} /></>}
            <h3>iPhone</h3>
            <ol className="puls-stapki"><li>Отвори promarketing.pw/puls в Safari и влез.</li><li>Натисни Сподели, после „Добави към начален екран“.</li><li>Отвори „Пулс“ от иконата и включи известията тук.</li></ol>
            <h3>Android</h3>
            <ol className="puls-stapki"><li>Отвори promarketing.pw/puls в Chrome и влез.</li><li>От менюто с трите точки избери „Инсталиране на приложението“.</li><li>Отвори „Пулс“ от иконата и включи известията тук.</li></ol>
          </section>
        </div>
        <div>
          <section className="puls-blok">
            <h2>Какво да ми идва</h2>
            <p>Важното идва винаги, и в тихите часове. Изключената тема остава в Лентата, само без известие.</p>
            {!gotovi && <p className="puls-greshka">Настройките още не са заредени. Отвори приложението пак след малко.</p>}
            <ul className="puls-temi">
              {PULS_TEMI.map((k) => {
                const t = PULS_TEMA_INFO[k];
                const vkl = n.temi[k] !== false;
                return (
                  <li key={k} style={{ "--tema": t.cviat } as CSSProperties}>
                    <label>
                      <span className="puls-znak" aria-hidden="true">{t.emoji}</span>
                      <span><b>{t.ime}</b><small>{t.opisanie}</small></span>
                      <input type="checkbox" role="switch" disabled={!gotovi} checked={vkl} onChange={() => void smeni({ ...n, temi: { ...n.temi, [k]: !vkl } })} />
                    </label>
                  </li>
                );
              })}
            </ul>
            <h3>Тихи часове</h3>
            <div className="puls-chasove">{izborChas("tih_ot", "от")}{izborChas("tih_do", "до")}</div>
            {n.tih_ot === n.tih_do && <p>Часовете са еднакви, затова няма тихо време.</p>}
          </section>
          <section className="puls-blok">
            <h2>Покажи на клиент</h2>
            <p>Същото приложение с измислени данни. Твоите числа не се виждат.</p>
            <div className="puls-butoni"><a className="puls-buton" href="/puls/demo">Отвори демото</a><Spodeli saobshti={saobshti} /></div>
          </section>
        </div>
      </div>
    </>
  );
}
