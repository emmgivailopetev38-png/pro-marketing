"use client";

import { useContext, useEffect, useRef } from "react";
import { PRODUKTI } from "./danni";
import { Greshka3D } from "./Lenivo3D";
import { napraviVitrina, STAPKA } from "./_tri/vitrina";
import st from "./stil.module.css";

/* 3D витрината: истинска хладилна витрина с продуктите на дъски и тави, цените на рафта и колбасите
   на релсата. Плъзгаш с пръст наляво-надясно; натиснеш продукт, той се вдига и се отваря картата му. */

type Props = {
  onIzberi: (id: string) => void;
  onGotovo?: () => void;
  /** Извън Lenivo3D (началната) грешката отива при този, който показва резервата. */
  onGreshka?: () => void;
};

export default function Vitrina3D({ onIzberi, onGotovo, onGreshka }: Props) {
  const kont = useRef<HTMLDivElement>(null);
  const kontrol = useRef<ReturnType<typeof napraviVitrina> | null>(null);
  const izberiRef = useRef(onIzberi);
  const gotovoRef = useRef(onGotovo);
  const lenivo = useContext(Greshka3D);
  const greshkaRef = useRef(onGreshka ?? lenivo);
  useEffect(() => {
    izberiRef.current = onIzberi;
    gotovoRef.current = onGotovo;
    greshkaRef.current = onGreshka ?? lenivo;
  }, [onIzberi, onGotovo, onGreshka, lenivo]);

  useEffect(() => {
    if (!kont.current) return;
    let v: ReturnType<typeof napraviVitrina>;
    try {
      v = napraviVitrina(kont.current, PRODUKTI, (id) => izberiRef.current(id), () => greshkaRef.current(), () => gotovoRef.current?.());
    } catch {
      greshkaRef.current(); // няма WebGL
      return;
    }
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
