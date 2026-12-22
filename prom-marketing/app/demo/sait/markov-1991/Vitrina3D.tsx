"use client";

import { useContext, useEffect, useRef } from "react";
import { PRODUKTI } from "./danni";
import { Greshka3D } from "./Lenivo3D";
import { napraviVitrina, STAPKA } from "./_tri/vitrina";
import st from "./vitrina.module.css";

/* 3D витрината: истинска хладилна витрина с продуктите на дъски и тави, цените на рафта и колбасите
   на релсата. Плъзгаш с пръст наляво-надясно; натиснеш продукт, той се вдига и се отваря картата му. */

const IZBOR = PRODUKTI.filter((p) => p.snimka && !["rumanski-shpek", "srabski-shpek", "susheno-file"].includes(p.id));

export default function Vitrina3D({ onIzberi }: { onIzberi: (id: string) => void }) {
  const kont = useRef<HTMLDivElement>(null);
  const kontrol = useRef<ReturnType<typeof napraviVitrina> | null>(null);
  const izberiRef = useRef(onIzberi);
  const greshka = useContext(Greshka3D);
  useEffect(() => {
    izberiRef.current = onIzberi;
  }, [onIzberi]);

  useEffect(() => {
    if (!kont.current) return;
    let v: ReturnType<typeof napraviVitrina>;
    try {
      v = napraviVitrina(kont.current, IZBOR, (id) => izberiRef.current(id), greshka);
    } catch {
      greshka(); // няма WebGL
      return;
    }
    kontrol.current = v;
    return () => {
      kontrol.current = null;
      v.osvobodi();
    };
  }, [greshka]);

  return (
    <div className={st.tri}>
      <div ref={kont} className={st.platno} role="img" aria-label="3D витрината на месарницата с продуктите и цените. Плъзни наляво или надясно, натисни продукт за повече." />
      <div className={st.triBtnove}>
        <button type="button" onClick={() => kontrol.current?.mesti(-STAPKA * 2)} aria-label="Плъзни витрината наляво">
          ◀
        </button>
        <span>Плъзни с пръст · натисни продукт</span>
        <button type="button" onClick={() => kontrol.current?.mesti(STAPKA * 2)} aria-label="Плъзни витрината надясно">
          ▶
        </button>
      </div>
    </div>
  );
}
