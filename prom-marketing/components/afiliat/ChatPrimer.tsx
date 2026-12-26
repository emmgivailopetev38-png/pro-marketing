"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { PISANE_CHAT } from "@/lib/afiliat/tekstove";

const KOI = { ti: "Ти: ", toy: "Собственикът: ", sistema: "" } as const;

/** Примерният чат със собственик. С `zhiv` редовете влизат един по един, щом чатът стигне екрана. */
export function ChatPrimer({ zhiv = false }: { zhiv?: boolean }) {
  const ref = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!zhiv || !el || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Вече е на екрана при зареждане: остава както е, за да не мига.
    if (el.getBoundingClientRect().top < window.innerHeight * 0.8) return;
    el.dataset.faza = "chaka";
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        el.dataset.faza = "varvi";
        io.disconnect();
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [zhiv]);

  return (
    <figure className="afp-chat">
      <div className="afp-chat-glava">
        <span className="afp-avatar" aria-hidden>
          🔧
        </span>
        <span>
          <b>Автосервиз</b>
          <small>собственикът, в чата</small>
        </span>
      </div>
      <ol ref={ref} className="afp-chat-tyalo">
        {PISANE_CHAT.map((r, i) => (
          <li key={r.tekst} className={`afp-red afp-${r.ot}${r.ot === "sistema" && r.kray ? " afp-kray" : ""}`} style={{ "--i": i } as CSSProperties}>
            <span className="sr-only">{KOI[r.ot]}</span>
            {r.tekst}
            {r.ot !== "sistema" && r.link ? <span className="afp-link">promarketing.pw/r/твоят-код</span> : null}
          </li>
        ))}
      </ol>
      <figcaption>Пример как върви един разговор</figcaption>
    </figure>
  );
}
