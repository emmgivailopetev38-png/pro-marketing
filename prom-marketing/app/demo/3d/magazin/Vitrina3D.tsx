"use client";

import { useEffect, useRef } from "react";
import { PRODUKTI } from "./danni";
import { napraviVitrina, STAPKA } from "./_tri/vitrina";
import st from "./stil.module.css";

/* 3D витрината: истинска хладилна витрина с продуктите на дъски и тави, цените на рафта и колбасите
   на релсата. Плъзгаш с пръст наляво-надясно; натиснеш продукт, той се вдига и се отваря картата му. */

export default function Vitrina3D({ onIzberi, onGotovo }: { onIzberi: (id: string) => void; onGotovo?: () => void }) {
  const kont = useRef<HTMLDivElement>(null);
  const kontrol = useRef<ReturnType<typeof napraviVitrina> | null>(null);
  const izberiRef = useRef(onIzberi);
  const gotovoRef = useRef(onGotovo);
  useEffect(() => {
    izberiRef.current = onIzberi;
    gotovoRef.current = onGotovo;
  }, [onIzberi, onGotovo]);

  useEffect(() => {
    if (!kont.current) return;
    const v = napraviVitrina(kont.current, PRODUKTI, (id) => izberiRef.current(id), () => gotovoRef.current?.());
    kontrol.current = v;
    return () => {
      kontrol.current = null;
      v.osvobodi();
    };
  }, []);

  return (
    <div className={st.tri}>
      <div ref={kont} className={st.platno} data-3d="vitrina" role="img" aria-label="3D витрината с примерните продукти и цени. Плъзни наляво или надясно, натисни продукт за повече." />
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
