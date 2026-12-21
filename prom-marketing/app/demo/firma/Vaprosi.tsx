"use client";

import { useEffect, useRef, useState } from "react";
import { namiChip } from "@/lib/demo-firma/lica";
import type { Lice, Sastoyanie } from "@/lib/demo-firma/tipove";
import { useNamalenoDvizhenie } from "./hooks";
import { Glava } from "./obshto";
import st from "./stil";

/* Стъпка 4: въпросите. Чип или свободен текст → отговор. Непознатото се предава на човек.
   Докато AI „пише“, второ изпращане (и Enter) се пренебрегва. */

type Saobshtenie = { id: number; ot: "klient" | "ai"; tekst: string; predadeno?: boolean };

export function Vaprosi({ lice, firma, glava, s, dnes }: { lice: Lice; firma: string; glava?: string; s: Sastoyanie; dnes: Date }) {
  const v = lice.vaprosi;
  const namaleno = useNamalenoDvizhenie();
  const [saob, setSaob] = useState<Saobshtenie[]>([
    { id: 0, ot: "ai", tekst: `Здравейте! Аз съм AI асистентът на ${firma}. С какво да помогна?` },
  ]);
  const [tekst, setTekst] = useState("");
  const [pishe, setPishe] = useState(false);
  const zaet = useRef(false);
  const broyach = useRef(1);
  const chat = useRef<HTMLDivElement>(null);
  const tim = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const el = chat.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [saob, pishe]);
  useEffect(() => () => {
    if (tim.current) clearTimeout(tim.current);
  }, []);

  function pitai(vapros: string) {
    const chist = vapros.trim().slice(0, 200);
    if (!chist || zaet.current) return;
    zaet.current = true;
    const chip = namiChip(lice, chist);
    const otgovor = chip ? chip.otgovor(s, dnes) : v.rezerven;
    const predadeno = chip ? Boolean(chip.predava) : true;
    const nov = (ot: Saobshtenie["ot"], t: string, p?: boolean): Saobshtenie => ({ id: broyach.current++, ot, tekst: t, predadeno: p });
    setSaob((x) => [...x, nov("klient", chist)].slice(-7));
    setTekst("");
    const kraj = () => {
      setSaob((x) => [...x, nov("ai", otgovor, predadeno)].slice(-7));
      setPishe(false);
      zaet.current = false;
    };
    if (namaleno) {
      kraj();
      return;
    }
    setPishe(true);
    tim.current = setTimeout(kraj, 1000);
  }

  return (
    <section className={st.sekciya} aria-labelledby="vap-z">
      <Glava nomer={4} zaKogo={v.zaKogo} id="vap-z" zaglavie="Въпросите, които идват всеки ден" />
      <p className={st.uvod}>{v.uvod}</p>
      <div className={st.chatProzorec}>
        <p className={st.chatGlava}>
          <span>Чат · {glava ?? firma}</span>
          <span className={st.aiZnachka}>🤖 AI асистент</span>
        </p>
        <div className={st.chatSabitiya} ref={chat} aria-live="polite">
          {saob.map((m) => (
            <div key={m.id} className={`${st.balon} ${m.ot === "ai" ? st.balonAi : st.balonKlient}`}>
              <p>{m.tekst}</p>
              {m.predadeno && <span className={st.predadeno}>↪ предадено на човек от екипа</span>}
            </div>
          ))}
          {pishe && <p className={st.pishe}>🤖 AI пише…</p>}
        </div>
        <div className={st.chipove}>
          {v.chipove.map((c) => (
            <button key={c.vapros} type="button" className={st.chip} onClick={() => pitai(c.vapros)} disabled={pishe}>
              {c.vapros}
            </button>
          ))}
        </div>
        <form
          className={st.pole}
          onSubmit={(e) => {
            e.preventDefault();
            pitai(tekst);
          }}
        >
          <label htmlFor={`vapros-${lice.bransh}`} className={st.skrito}>
            Вашият въпрос
          </label>
          <input
            id={`vapros-${lice.bransh}`}
            value={tekst}
            maxLength={200}
            autoComplete="off"
            placeholder="Напишете въпрос…"
            onChange={(e) => setTekst(e.target.value)}
          />
          <button type="submit" className={st.btnVtori} disabled={pishe || !tekst.trim()}>
            Изпрати
          </button>
        </form>
      </div>
      <p className={st.belezhka}>Каквото AI не знае, го предава на човек от екипа. Отговорите тук са примерни.</p>
    </section>
  );
}
