"use client";

import { useEffect, useRef, useState } from "react";
import { OBEKTI } from "./danni";
import { Kadar } from "./Kadar";
import { VAPROSI_CLAUDE, otgovor, type VaprosId } from "./otgovori";
import { broi, itog, pari } from "./smetki";
import type { Den } from "./useKameri";
import c from "./chat.module.css";

/* Стъпка 5: един и същ разговор на телефона и на компютъра. */

export function EkranClaude({ d }: { d: Den }) {
  const [pishe, setPishe] = useState<VaprosId | null>(null);
  const [ustroistvo, setUstroistvo] = useState<"telefon" | "kompyutar">("telefon");

  useEffect(() => {
    if (!pishe) return;
    const t = window.setTimeout(() => setPishe(null), 800);
    return () => window.clearTimeout(t);
  }, [pishe]);

  const pitai = (v: VaprosId) => {
    d.pitai(v);
    if (!d.malko) setPishe(v);
  };

  return (
    <div className={c.claude}>
      <div className={c.prevkl} role="group" aria-label="Устройство">
        {(["telefon", "kompyutar"] as const).map((u) => (
          <button key={u} type="button" aria-pressed={ustroistvo === u} className={ustroistvo === u ? c.prevklAkt : ""} onClick={() => setUstroistvo(u)}>
            {u === "telefon" ? "Телефон" : "Компютър"}
          </button>
        ))}
      </div>
      <div className={c.ustroistva}>
        <div className={`${c.telefon} ${ustroistvo === "telefon" ? "" : c.skritNaTelefon}`}>
          <Glava />
          <Chat d={d} pishe={pishe} vizhda={ustroistvo} />
          <Vaprosi d={d} pitai={pitai} />
        </div>
        <div className={`${c.kompyutar} ${ustroistvo === "kompyutar" ? "" : c.skritNaTelefon}`}>
          <Glava />
          <div className={c.kompTyalo}>
            <aside className={c.kompStrana}>
              <b>Денят, 10:00–20:00</b>
              <ul>
                {OBEKTI.map((o) => {
                  const i = itog(o);
                  return (
                    <li key={o.id}>
                      {o.kratko}
                      <span>
                        {broi(i.minali)} минали, {pari(i.oborot)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </aside>
            <div className={c.kompChat}>
              <Chat d={d} pishe={pishe} vizhda={ustroistvo} />
              <Vaprosi d={d} pitai={pitai} />
            </div>
          </div>
        </div>
      </div>
      <p className={c.znak}>🤖 AI отговор · симулация</p>
    </div>
  );
}

const Glava = () => (
  <p className={c.glava}>
    <b>Claude</b>
    <span>вързан с трите ти обекта</span>
  </p>
);

function Chat({ d, pishe, vizhda }: { d: Den; pishe: VaprosId | null; vizhda: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || d.vaprosi.length === 0) return;
    const posleden = el.querySelector<HTMLElement>("[data-posleden]");
    el.scrollTo({ top: posleden ? posleden.offsetTop - 8 : el.scrollHeight, behavior: d.malko ? "auto" : "smooth" });
  }, [d.vaprosi, pishe, d.malko, vizhda]);

  return (
    <div ref={ref} className={c.chat} aria-live="polite" tabIndex={0} role="log" aria-label="Разговор с Claude">
      <p className={c.ot}>Обектите затвориха в 20:00. Питай за хората, касите или камерите.</p>
      {d.vaprosi.map((v, i) => {
        const q = VAPROSI_CLAUDE.find((x) => x.id === v);
        const a = otgovor(v, d.pregledani);
        const posleden = i === d.vaprosi.length - 1;
        return (
          <div key={v} className={c.dvoika} data-posleden={posleden || undefined}>
            <p className={c.kam}>{q?.tekst}</p>
            {posleden && pishe === v ? (
              <p className={c.pishe}>Пише…</p>
            ) : (
              <div className={c.ot} data-otgovor={v}>
                {a.kadar ? <Kadar opis={a.kadar} samoRamki alt="Рисуван кадър от щанда в 19:58" /> : null}
                {a.redove.map((r) => (
                  <p key={r}>{r}</p>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Vaprosi({ d, pitai }: { d: Den; pitai: (v: VaprosId) => void }) {
  return (
    <div className={c.vaprosi}>
      {VAPROSI_CLAUDE.map((q) => (
        <button key={q.id} type="button" className={d.vaprosi.includes(q.id) ? c.pitano : ""} onClick={() => pitai(q.id)}>
          {q.tekst}
        </button>
      ))}
    </div>
  );
}
