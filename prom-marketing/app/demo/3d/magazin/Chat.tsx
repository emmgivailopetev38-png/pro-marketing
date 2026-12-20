"use client";

import { useState } from "react";
import st from "./stil.module.css";

/* Кратък AI чат като симулация: готови въпроси и отговори по примерните данни. Нищо не се изпраща. */

const VAPROSI: { v: string; o: string }[] = [
  { v: "Какво да взема за скара за 6 души?", o: "За 6 души ти препоръчвам Кутия „Скара“ и още 500 г кебапчета. Да я добавя ли в количката?" },
  { v: "Работите ли в неделя?", o: "Магазинът (Обект 1) работи всеки ден от 8:00 до 19:00, а щандът на пазара е до 14:00." },
  { v: "Доставяте ли до вкъщи?", o: "Да. Доставката е 5 €, а над 50 € е безплатна. Поръчваш от количката и избираш „Доставка до вратата“." },
  { v: "Имате ли нещо за подарък?", o: "Кутия „Мезе“ е най-честият избор за подарък: луканка, суджук, пастърма, сланина и салам в кутия със златен кант." },
];

export function Chat() {
  const [istoriya, setIstoriya] = useState<{ ot: "ti" | "ai"; tekst: string }[]>([
    { ot: "ai", tekst: "Здравей! Аз съм AI асистентът на магазина. Питай ме за продуктите, часовете или доставката." },
  ]);
  const [pishe, setPishe] = useState(false);

  function pitai(i: number) {
    if (pishe) return;
    setIstoriya((h) => [...h, { ot: "ti", tekst: VAPROSI[i].v }]);
    setPishe(true);
    setTimeout(() => {
      setIstoriya((h) => [...h, { ot: "ai", tekst: VAPROSI[i].o }]);
      setPishe(false);
    }, 700);
  }

  return (
    <section id="chat" className={st.sekciya} aria-labelledby="chat-h">
      <div className={st.vatreshno}>
        <p className={st.znak}>AI асистент · симулация</p>
        <h2 id="chat-h" className={st.h2}>Отговаря денонощно</h2>
        <p className={st.vavod}>Асистентът знае продуктите, цените и часовете на магазина. Натисни въпрос и виж отговора.</p>
        <div className={st.chat}>
          <ol className={st.chatSpisak} aria-live="polite">
            {istoriya.map((m, i) => (
              <li key={i} className={m.ot === "ai" ? st.chatAi : st.chatTi}>
                {m.tekst}
              </li>
            ))}
            {pishe && <li className={st.chatAi}>…</li>}
          </ol>
          <div className={st.chipove}>
            {VAPROSI.map((q, i) => (
              <button key={q.v} type="button" className={st.chip} onClick={() => pitai(i)} disabled={pishe}>
                {q.v}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
