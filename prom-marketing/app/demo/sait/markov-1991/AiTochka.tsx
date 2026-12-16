"use client";

import { useState, type CSSProperties } from "react";
import st from "./osnova.module.css";
import { useKolichka } from "./sklad";

/** Светеща точка „🤖 AI“, която се вижда само при включен ключ в горната лента. */
export function AiTochka({ etiket, tekst, style, desno }: { etiket: string; tekst: string; style?: CSSProperties; desno?: boolean }) {
  const { ai } = useKolichka();
  const [otvoreno, setOtvoreno] = useState(false);
  if (!ai) return null;
  return (
    <div className={st.aiTochka} style={style ?? { top: 12, left: 12 }}>
      <button type="button" className={st.aiTochkaBtn} aria-expanded={otvoreno} onClick={() => setOtvoreno(!otvoreno)}>
        🤖 AI · {etiket}
      </button>
      {otvoreno && (
        <div className={`${st.aiBalon} ${desno ? st.aiBalonDesno : ""}`} role="note">
          {tekst}
        </div>
      )}
    </div>
  );
}
