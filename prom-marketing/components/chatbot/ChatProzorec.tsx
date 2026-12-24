"use client";
/* Прозорецът на чата. Зарежда се при първото отваряне заедно с двигателя и готовите отговори
   (ChatWidget.tsx) и остава монтиран, когато е затворен: недописаното не се губи. */

import { useEffect, useRef, useState, type FormEvent } from "react";
import { MessageCircle, X } from "lucide-react";
import type { Buton } from "@/lib/chatbot/gotovi";
import { ChatButoni } from "./ChatButoni";
import { ChatForma } from "./ChatForma";
import { chetiPosetitel } from "./chat-pamet";
import { useChat } from "./useChat";
import { useVidimEkran } from "./useVidimEkran";

export interface ProzorecProps {
  id: string;
  otvoren: boolean;
  /** Отворил ли го е човекът. След презареждане чатът се връща, без да взима фокуса. */
  fokus: boolean;
  naZatvori: () => void;
}

export function ChatProzorec({ id, otvoren, fokus, naZatvori }: ProzorecProps) {
  const { razgovor, pishe, prashta, kazhi, deistvai, zatvoriForma, ostaviTelefon } = useChat();
  const [chernova, setChernova] = useState("");
  const prozorecRef = useRef<HTMLDivElement>(null);
  const spisakRef = useRef<HTMLDivElement>(null);
  const poleRef = useRef<HTMLInputElement>(null);
  useVidimEkran(prozorecRef, otvoren);

  const { saobshteniya, butoni, sastoyanie, forma } = razgovor;
  const vidimi = pishe ? saobshteniya.slice(0, -1) : saobshteniya;
  const posledno = saobshteniya.at(-1)?.id;
  const imaForma = forma !== null && !pishe;

  useEffect(() => {
    if (otvoren && fokus) poleRef.current?.focus({ preventScroll: true });
  }, [otvoren, fokus]);

  useEffect(() => {
    const el = spisakRef.current;
    if (!otvoren || !el) return;
    if (imaForma) {
      el.scrollTop = el.scrollHeight;
      return;
    }
    // Последният въпрос отива най-горе: дългият отговор се чете от началото, късият се вижда цял.
    const vaprosi = el.querySelectorAll<HTMLElement>('[data-ot="chovek"]');
    const balon = vaprosi[vaprosi.length - 1];
    if (balon) el.scrollTop = Math.max(0, balon.offsetTop - 12);
  }, [otvoren, posledno, pishe, imaForma]);

  useEffect(() => {
    if (!otvoren) return;
    const naKlavish = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      // Escape за друг модал или докато човек пише в друга форма на страницата не е за нас.
      if (document.querySelector('[aria-modal="true"]')) return;
      const f = document.activeElement;
      const vChata = !f || f === document.body || prozorecRef.current?.contains(f) || f.getAttribute("aria-controls") === id;
      if (vChata) naZatvori();
    };
    document.addEventListener("keydown", naKlavish);
    return () => document.removeEventListener("keydown", naKlavish);
  }, [otvoren, naZatvori, id]);

  /** Натиснатият бутон изчезва с новия отговор. Без това фокусът пада в началото на страницата;
   *  в списъка, а не в полето, за да не изскача клавиатурата на телефона. */
  const zadrazhFokusa = () => spisakRef.current?.focus({ preventScroll: true });

  const naVapros = (b: Buton) => {
    zadrazhFokusa();
    kazhi(b.tekst, "buton", b.kam);
  };

  const izprati = (e: FormEvent) => {
    e.preventDefault();
    if (!chernova.trim()) return;
    kazhi(chernova, "tekst");
    setChernova("");
    // след клик по стрелката човек продължава да пише
    poleRef.current?.focus({ preventScroll: true });
  };

  return (
    <div
      ref={prozorecRef}
      id={id}
      hidden={!otvoren}
      role="dialog"
      aria-label="Чат с ProMarketing, бързи отговори"
      className={`${otvoren ? "flex" : ""} pm-chat-prozorec fixed inset-x-0 bottom-[var(--chat-dolu,0px)] z-[60] h-[min(85dvh,calc(var(--chat-vis,100dvh)-8px))] flex-col overflow-hidden rounded-t-2xl border border-[#cfe5d3] bg-white text-[#1c1917] md:inset-x-auto md:right-5 md:bottom-[calc(6rem+var(--chat-dolu,0px))] md:h-[min(620px,calc(var(--chat-vis,100dvh)-8rem))] md:w-[400px] md:rounded-2xl`}
    >
      <div className="flex shrink-0 items-center gap-3 border-b border-[#cfe5d3] bg-[#f0f7f1] py-2 pl-4 pr-2">
        <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#17693a] text-white">
          <MessageCircle className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-bold leading-tight">ProMarketing · бързи отговори</p>
          <p className="text-[14px] leading-snug text-[#17693a]">отговаря веднага</p>
        </div>
        <button
          type="button"
          onClick={naZatvori}
          aria-label="Затвори"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#3f3b38] transition-colors hover:bg-[#cfe5d3]"
        >
          <X aria-hidden className="h-5 w-5" />
        </button>
      </div>

      <div
        ref={spisakRef}
        tabIndex={-1}
        className="relative min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 outline-none"
      >
        <div role="log" aria-live="polite" aria-label="Разговорът" className="space-y-3">
          {vidimi.map((m) => (
            <div key={m.id} data-ot={m.ot} className={`flex ${m.ot === "chovek" ? "justify-end" : "justify-start"}`}>
              <p
                className={`ph-no-capture max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[16px] leading-relaxed [overflow-wrap:anywhere] ${
                  m.ot === "chovek" ? "rounded-br-md bg-[#17693a] text-white" : "rounded-bl-md bg-[#f0f7f1]"
                }`}
              >
                <span className="sr-only">{m.ot === "chovek" ? "Ти: " : "Помощникът: "}</span>
                {m.tekst}
              </p>
            </div>
          ))}
        </div>
        {pishe && (
          <div aria-hidden data-testid="pishe" className="flex">
            <span className="flex gap-1 rounded-2xl rounded-bl-md bg-[#f0f7f1] px-3.5 py-3.5">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#17693a]" />
              ))}
            </span>
          </div>
        )}
        {!pishe && (
          <ChatButoni
            butoni={butoni}
            bransh={sastoyanie.bransh}
            naVapros={naVapros}
            naDeistvie={deistvai}
            naSekciya={() => {
              // на телефон прозорецът покрива страницата; на широк екран стои отстрани и не пречи
              if (window.matchMedia?.("(max-width: 767px)").matches) naZatvori();
            }}
          />
        )}
        {imaForma && (
          <ChatForma
            // нов номер в чата = нова, попълнена с него форма
            key={`${forma.telefon ?? ""}|${forma.imeil ?? ""}`}
            danni={forma}
            ime={chetiPosetitel().name ?? ""}
            prashta={prashta}
            naIzprati={(l) => {
              void ostaviTelefon(l);
            }}
            naOtkaz={() => {
              zadrazhFokusa();
              zatvoriForma();
            }}
          />
        )}
      </div>

      <form
        onSubmit={izprati}
        className="flex shrink-0 items-center gap-2 border-t border-[#cfe5d3] bg-white p-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <input
          ref={poleRef}
          value={chernova}
          onChange={(e) => setChernova(e.target.value)}
          aria-label="Напиши въпрос"
          placeholder="Напиши въпрос"
          autoComplete="off"
          enterKeyHint="send"
          maxLength={1000}
          className="ph-no-capture min-w-0 flex-1 rounded-[10px] border border-[#cfe5d3] bg-white px-4 py-3 text-base"
        />
        <button
          type="submit"
          aria-label="Изпрати"
          disabled={!chernova.trim()}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-[#17693a] text-xl font-bold text-white transition-colors hover:bg-[#0f4d2a] disabled:opacity-40"
        >
          <span aria-hidden>→</span>
        </button>
      </form>

      <style>{`
        @keyframes pm-chat-vlez { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: none } }
        .pm-chat-prozorec { animation: pm-chat-vlez 0.2s ease-out }
        @media (prefers-reduced-motion: reduce) { .pm-chat-prozorec, .pm-chat-prozorec * { animation: none !important } }
      `}</style>
    </div>
  );
}
