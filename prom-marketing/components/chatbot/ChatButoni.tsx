"use client";
/* Бутоните под последния отговор: до 4, един от тях може да е червеният призив на сайта. */

import type { MouseEvent } from "react";
import { PrizivVrazka } from "@/components/landing/v2/PrizivRed";
import type { Buton, Deistvie, Sastoyanie } from "@/lib/chatbot/gotovi";
import { bookingAdres } from "@/lib/site/priziv";
import { pozvolenAdres } from "./chat-pamet";

const OBSHTI =
  "inline-flex min-h-11 items-center justify-center rounded-[10px] border px-3.5 py-2 text-left text-[15px] leading-snug transition-colors";
const SVETAL = `${OBSHTI} border-[#cfe5d3] bg-white font-medium text-[#0f4d2a] hover:border-[#17693a] hover:bg-[#f0f7f1]`;
const GLAVEN = `${OBSHTI} border-[#e3122a] bg-[#e3122a] font-bold text-white hover:border-[#b90d20] hover:bg-[#b90d20]`;

/**
 * Връзка към секция от началната („/#roi“). Ако сме на нея, скролваме дотам в същия раздел:
 * нов раздел за място от същата страница обърква, а смяна на адреса би изтрила utm етикетите.
 */
function kamSekciya(e: MouseEvent<HTMLAnchorElement>, adres: string): boolean {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  const cel = window.location.pathname === "/" ? document.getElementById(adres.slice(2)) : null;
  if (!cel) return false;
  e.preventDefault();
  const plavno = !(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
  cel.scrollIntoView({ behavior: plavno ? "smooth" : "auto", block: "start" });
  return true;
}

export function ChatButoni({
  butoni,
  bransh,
  naVapros,
  naDeistvie,
  naSekciya,
}: {
  butoni: Buton[];
  bransh: Sastoyanie["bransh"];
  naVapros: (b: Buton) => void;
  naDeistvie: (b: Buton, d: Deistvie) => void;
  /** След скрол до секция от същата страница: на телефон прозорецът се маха, за да се види. */
  naSekciya?: () => void;
}) {
  if (butoni.length === 0) return null;
  return (
    <div role="group" aria-label="Бързи отговори" className="flex flex-wrap gap-2">
      {butoni.map((b, i) => {
        const klas = b.glaven ? GLAVEN : SVETAL;
        const d = b.deistvie;
        const kluch = `${i}-${b.tekst}`;
        if (d?.vid === "zapisvane") {
          // capture: записваме клика, преди връзката да смени страницата
          return (
            <span key={kluch} className="contents" onClickCapture={() => naDeistvie(b, d)}>
              <PrizivVrazka location="chat" adres={bookingAdres(bransh)} className={klas}>
                {b.tekst}
              </PrizivVrazka>
            </span>
          );
        }
        if (d?.vid === "vrazka") {
          if (!pozvolenAdres(d.adres)) return null;
          const sekciya = d.adres.startsWith("/#");
          // другите страници се отварят в нов раздел, за да не се губи разговорът
          const stranica = d.adres.startsWith("/") && !sekciya;
          return (
            <a
              key={kluch}
              href={d.adres}
              {...(stranica ? { target: "_blank", rel: "noopener" } : {})}
              onClick={(e) => {
                naDeistvie(b, d);
                if (sekciya && kamSekciya(e, d.adres)) naSekciya?.();
              }}
              className={klas}
            >
              {b.tekst}
              {stranica && <span className="sr-only"> (отваря се в нов раздел)</span>}
            </a>
          );
        }
        return (
          <button key={kluch} type="button" onClick={() => (d ? naDeistvie(b, d) : naVapros(b))} className={klas}>
            {b.tekst}
          </button>
        );
      })}
    </div>
  );
}
