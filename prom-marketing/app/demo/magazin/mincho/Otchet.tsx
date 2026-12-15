"use client";

import { useEffect, useState } from "react";
import st from "./mincho.module.css";
import { OTCHET_DEN, SEDMICA, SEO, evro, otchet, type Sastoyanie } from "./danni";

/* Отчетът в понеделник, 8:00, като съобщение на телефона. */
export function OtchetChat({ s, pishe }: { s: Sastoyanie; pishe?: boolean }) {
  const o = otchet(s);
  const [gotov, setGotov] = useState(!pishe);
  useEffect(() => {
    if (!pishe) return;
    const malo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => setGotov(true), malo ? 0 : 900);
    return () => window.clearTimeout(t);
  }, [pishe]);

  if (!gotov)
    return (
      <div className={st.chat}>
        <p className={st.pishe}>Фитнес добавки бг пише…</p>
      </div>
    );
  const parvi = o.iz[0];
  const fb = o.iz.find((x) => x.id === "fb")!;
  return (
    <div className={st.chat} aria-live="polite">
      <div className={st.balon}>
        <b>
          📊 Седмицата {SEDMICA} <span className={st.primerno}>примерно</span>
        </b>
        <span>
          🛒 Поръчки: {o.o.porachki} · оборот {evro(o.o.oborot)}
        </span>
        <span>
          🥇 Най-много донесе: {parvi.ime} · {evro(parvi.oborot)}
        </span>
        <span>📣 {fb.izrechenie}</span>
        <span>
          🔧 Оправени страници: {o.opraveni} от {o.stranici} · статия: {o.statiaKachena ? "качена" : "чака теб"}
        </span>
        <span>🎬 Видеа за одобрение: {o.ch.video}</span>
      </div>
      <div className={st.balon}>
        <b>💡 Предложение за седмицата</b>
        <span>
          Премести {o.p.suma} € от рекламата на {o.p.ot} (от 10 € се върнаха {o.p.otNa10}) към {o.p.kam} (от 10 € се върнаха {o.p.kamNa10}).
        </span>
        <small>Само предложение. Бюджетът не се пипа без твоето „да“.</small>
      </div>
      <p className={st.gotovo}>Готово за седмицата ✓</p>
    </div>
  );
}

/* Лентата „Какво стана“: кое направи асистентът и кое ти. */
export function Lenta({ s }: { s: Sastoyanie }) {
  const o = otchet(s);
  const redove: { koi: "ai" | "ti"; t: string }[] = [
    { koi: "ai", t: `Свърза ${o.o.porachki} поръчки с източника им` },
    { koi: "ai", t: `Подготви ${o.stranici} страници и 1 статия` },
    { koi: "ai", t: "Спря „лекува“ от текста за Articular Drink" },
    ...s.odobreniSeo.map((id) => ({ koi: "ti" as const, t: `Одобри: ${SEO.find((r) => r.id === id)!.kade === "Блог" ? "статията" : SEO.find((r) => r.id === id)!.kade}` })),
    { koi: "ai", t: "Направи 1 видео от снимката на Pump 3G" },
    ...(s.videoOdobreno ? [{ koi: "ti" as const, t: "Одобри видеото за качване" }] : []),
  ];
  return (
    <div className={st.lentaSt}>
      <b className={st.lentaStZ}>Какво стана до {OTCHET_DEN}</b>
      <ol>
        {redove.map((r) => (
          <li key={r.t} data-koi={r.koi}>
            <span>{r.koi === "ai" ? "✦ Асистентът" : "Ти"}</span>
            {r.t}
          </li>
        ))}
      </ol>
    </div>
  );
}
