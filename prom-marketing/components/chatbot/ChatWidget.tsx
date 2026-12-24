"use client";
/* ---------------------------------------------------------------------------
   Бутонът на чата с готови отговори (24.12.2026, без AI).

   На първия екран идва само този малък файл. Прозорецът, двигателят и текстовете
   се теглят при първото отваряне и се подгряват, щом човек посочи или докосне бутона.
   import() вместо next/dynamic: падне ли частта (стар раздел след нов деплой),
   човек вижда телефона, а не счупена страница.
--------------------------------------------------------------------------- */

import { useCallback, useEffect, useId, useRef, useState, type ComponentType } from "react";
import { MessageCircle, X } from "lucide-react";
import { track } from "@/lib/analytics/track";
import { SAIT_TEL_DISPLAY, SAIT_TEL_HREF } from "@/lib/site/kontakt";
import { daSeOtvoriSam, zapomniOtvoren } from "./chat-klyuchove";
import type { ProzorecProps } from "./ChatProzorec";

const chast = () => import("./ChatProzorec").then((m) => m.ChatProzorec);

export function ChatWidget() {
  const [otvoren, setOtvoren] = useState(false);
  const [fokus, setFokus] = useState(false);
  const [Prozorec, setProzorec] = useState<ComponentType<ProzorecProps> | null>(null);
  const [greshka, setGreshka] = useState(false);
  const butonRef = useRef<HTMLButtonElement>(null);
  const varniFokus = useRef(false);
  const id = useId();

  const zaredi = useCallback(() => {
    chast().then(
      (C) => {
        setProzorec(() => C);
        setGreshka(false);
      },
      () => setGreshka(true),
    );
  }, []);

  const otvori = () => {
    zaredi();
    setFokus(true);
    setOtvoren(true);
    zapomniOtvoren(true);
    track("chat_opened");
  };

  const zatvori = useCallback(() => {
    varniFokus.current = true;
    setOtvoren(false);
    zapomniOtvoren(false);
  }, []);

  // След първото рисуване, а не в useState: сървърът не знае какво помни браузърът.
  // Отваря се чак когато частта е готова; не дойде ли, страницата остава, както си е.
  useEffect(() => {
    if (!daSeOtvoriSam()) return;
    chast().then(
      (C) => {
        setProzorec(() => C);
        setOtvoren(true);
      },
      () => {},
    );
  }, []);

  // Чак след прерисуването: на телефон бутонът е скрит, докато прозорецът е отворен.
  useEffect(() => {
    if (otvoren || !varniFokus.current) return;
    varniFokus.current = false;
    butonRef.current?.focus({ preventScroll: true });
  }, [otvoren]);

  // Подгряване: само тегли частта. Грешката тук е без значение, отварянето опитва пак.
  const podgrei = () => {
    if (!Prozorec) chast().catch(() => {});
  };

  return (
    <>
      {/* ⛔ „Отвори чата“ не се сменя: по него zhivo.css и CookieConsent.tsx крият бутона на телефон. */}
      <button
        ref={butonRef}
        type="button"
        aria-label={otvoren ? "Затвори чата" : "Отвори чата"}
        aria-expanded={otvoren}
        aria-haspopup="dialog"
        aria-controls={Prozorec ? id : undefined}
        onClick={otvoren ? zatvori : otvori}
        onPointerEnter={podgrei}
        onTouchStart={podgrei}
        onFocus={podgrei}
        className={`fixed bottom-[88px] right-5 z-[60] flex h-14 w-14 items-center justify-center rounded-full border border-[#0f4d2a] bg-[#17693a] text-2xl text-white transition hover:bg-[#0f4d2a] md:bottom-5 ${
          otvoren && Prozorec ? "max-md:hidden" : ""
        }`}
      >
        {otvoren ? <X aria-hidden className="h-6 w-6" /> : <MessageCircle aria-hidden className="h-6 w-6" />}
      </button>

      {Prozorec && <Prozorec id={id} otvoren={otvoren} fokus={fokus} naZatvori={zatvori} />}

      {otvoren && !Prozorec && (
        <div
          role="status"
          className="fixed bottom-[156px] right-5 z-[60] max-w-[calc(100vw-2.5rem)] rounded-2xl border border-[#cfe5d3] bg-white px-4 py-3 text-[16px] text-[#1c1917] md:bottom-24"
        >
          {greshka ? (
            <>
              Чатът не се зареди. Звънни ни на{" "}
              <a href={SAIT_TEL_HREF} className="font-bold text-[#17693a] underline underline-offset-2">
                {SAIT_TEL_DISPLAY}
              </a>
              .
            </>
          ) : (
            "Отваряме чата…"
          )}
        </div>
      )}
    </>
  );
}
