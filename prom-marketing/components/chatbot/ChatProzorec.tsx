"use client";
/* Прозорецът на чата. Зарежда се при първото отваряне заедно с двигателя и готовите отговори
   (ChatWidget.tsx) и остава монтиран, когато е затворен: недописаното не се губи. */

import { useEffect, useRef, useState, type FormEvent } from "react";
import { MessageCircle, X } from "lucide-react";
import type { Buton } from "@/lib/chatbot/gotovi";
import { ChatButoni } from "./ChatButoni";
import { ChatForma, type Pole } from "./ChatForma";
import { chetiPosetitel, type FormaDanni } from "./chat-pamet";
import { useChat } from "./useChat";
import { useVidimEkran } from "./useVidimEkran";

export interface ProzorecProps {
  id: string;
  otvoren: boolean;
  /** Отворил ли го е човекът. След презареждане чатът се връща, без да взима фокуса. */
  fokus: boolean;
  naZatvori: () => void;
}

/** Горната част на формата: етикетът и полето „Име“. Толкова трябва да се вижда, щом се отвори. */
const NACHALO_NA_FORMATA_PX = 96;
const FORMATA = 'form[aria-label="Остави телефон"]';

export function ChatProzorec({ id, otvoren, fokus, naZatvori }: ProzorecProps) {
  const { razgovor, pishe, prashta, neuspeh, kazhi, deistvai, zatvoriForma, ostaviTelefon } = useChat();
  const [chernova, setChernova] = useState("");
  const prozorecRef = useRef<HTMLDivElement>(null);
  const spisakRef = useRef<HTMLDivElement>(null);
  const poleRef = useRef<HTMLInputElement>(null);
  useVidimEkran(prozorecRef, otvoren);

  const { saobshteniya, butoni, sastoyanie, forma } = razgovor;
  const vidimi = pishe ? saobshteniya.slice(0, -1) : saobshteniya;
  const posledno = saobshteniya.at(-1)?.id;

  // Написаното във формата живее тук: прозорецът остава монтиран, а формата може да се скрие
  // и върне (нов въпрос, „Не сега“, после пак „Остави телефон“), без да се пише отначало.
  const [pole, setPole] = useState<Pole>(() => ({
    ime: chetiPosetitel().name ?? "",
    telefon: forma?.telefon ?? "",
    imeil: forma?.imeil ?? "",
  }));
  // Нов номер или имейл, написан в чата, влиза във формата. Останалото в нея не се пипа.
  const [otChata, setOtChata] = useState<FormaDanni>({ telefon: forma?.telefon, imeil: forma?.imeil });
  if (forma && (forma.telefon !== otChata.telefon || forma.imeil !== otChata.imeil)) {
    setOtChata({ telefon: forma.telefon, imeil: forma.imeil });
    setPole({
      ...pole,
      ...(forma.telefon && forma.telefon !== otChata.telefon ? { telefon: forma.telefon } : {}),
      ...(forma.imeil && forma.imeil !== otChata.imeil ? { imeil: forma.imeil } : {}),
    });
  }
  // Нова форма излиза заедно с отговора си; вече отворената стои и докато се „пише“.
  const [vidima, setVidima] = useState(forma !== null);
  const imaForma = forma !== null && (!pishe || vidima);
  if (imaForma !== vidima) setVidima(imaForma);

  useEffect(() => {
    if (!otvoren || !fokus) return;
    // С пръст фокусът отива в списъка, а не в полето: иначе клавиатурата закрива готовите въпроси.
    const sPrast = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    (sPrast ? spisakRef.current : poleRef.current)?.focus({ preventScroll: true });
  }, [otvoren, fokus]);

  useEffect(() => {
    const el = spisakRef.current;
    if (!otvoren || !el) return;
    // Последният въпрос отива най-горе: дългият отговор се чете от началото, късият се вижда цял.
    const vaprosi = el.querySelectorAll<HTMLElement>('[data-ot="chovek"]');
    const balon = vaprosi[vaprosi.length - 1];
    if (balon) el.scrollTop = Math.max(0, balon.offsetTop - 12);
  }, [otvoren, posledno, pishe]);

  useEffect(() => {
    const el = spisakRef.current;
    const f = el?.querySelector<HTMLElement>(FORMATA);
    if (!otvoren || !imaForma || !el || !f) return;
    // Току-що отворена форма: полето „Име“ трябва да се вижда и на нисък екран. Преди списъкът
    // отиваше на дъното си и фокусът влизаше в поле над видимото.
    const vizhdaSe = f.offsetTop >= el.scrollTop && f.offsetTop + NACHALO_NA_FORMATA_PX <= el.scrollTop + el.clientHeight;
    if (!vizhdaSe) el.scrollTop = Math.max(0, f.offsetTop - 12);
  }, [otvoren, imaForma]);

  useEffect(() => {
    const el = spisakRef.current;
    const g = el?.querySelector<HTMLElement>("[data-neuspeh]");
    if (!neuspeh || !el || !g) return;
    // „Не се изпрати“ стои под бутона: показваме го, ако е останало под видимото.
    const dolu = g.offsetTop + g.offsetHeight + 12;
    if (dolu > el.scrollTop + el.clientHeight) el.scrollTop = dolu - el.clientHeight;
  }, [neuspeh]);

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
      // На широк екран отстоянието отдолу (--chat-otstap) се свива, когато видимото е малко:
      // телефон настрани, таблет с клавиатура, увеличение 200%. Иначе за разговора не оставаше място.
      className={`${otvoren ? "flex" : ""} pm-chat-prozorec fixed inset-x-0 bottom-[var(--chat-dolu,0px)] z-[60] h-[min(85dvh,calc(var(--chat-vis,100dvh)-8px))] flex-col overflow-hidden rounded-t-2xl border border-[#cfe5d3] bg-white text-[#1c1917] md:inset-x-auto md:right-5 md:[--chat-otstap:clamp(0.5rem,calc(var(--chat-vis,100dvh)-27rem),6rem)] md:bottom-[calc(var(--chat-otstap)+var(--chat-dolu,0px))] md:h-[min(620px,calc(var(--chat-vis,100dvh)-var(--chat-otstap)-0.5rem))] md:w-[400px] md:rounded-2xl`}
    >
      <div className="flex shrink-0 items-center gap-3 border-b border-[#cfe5d3] bg-[#f0f7f1] py-2 pl-4 pr-2 [[data-nisko]_&]:hidden">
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

      {/* В реда на Tab и с видим контур: тук идва фокусът след натиснат бърз бутон, а с клавиатура
          списъкът се скролва само ако може да се стигне до него. */}
      <div
        ref={spisakRef}
        tabIndex={0}
        role="region"
        aria-label="Съобщения и бързи отговори"
        className="relative min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-[#0f4d2a] [[data-nisko]_&]:py-0"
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
            pole={pole}
            sImeil={Boolean(forma.imeil)}
            otChata={`${forma.telefon ?? ""}|${forma.imeil ?? ""}`}
            prashta={prashta}
            neuspeh={neuspeh}
            naPromyana={(p) => setPole((staro) => ({ ...staro, ...p }))}
            naIzprati={(l) => {
              void ostaviTelefon(l).then((stana) => {
                // Формата си отива с благодарността. Ако фокусът е бил в нея, остава в чата;
                // ако човекът вече пише нов въпрос, не му го взимаме.
                const f = document.activeElement;
                if (stana && (!f || f === document.body || f.closest(FORMATA))) zadrazhFokusa();
              });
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
          className="ph-no-capture min-w-0 flex-1 rounded-[10px] border border-[#6b8f75] bg-white px-4 py-3 text-base"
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
        /* Отвореното мобилно меню е най-отгоре. zeleno.css крие плаващото, но прескача role="dialog",
           а прозорецът е такъв: без това менюто се отваряше под чата. Разговорът остава, само не се вижда. */
        .pm-zeleno:has([role="dialog"][aria-label="Мобилна навигация"]) .pm-chat-prozorec { display: none !important }
        /* Рамката на полетата: общата за сайта (#cfe5d3) е 1.33:1 върху бяло, а за граница на поле
           трябват 3:1. Тук е #6b8f75 (3.61:1). Селекторът е по-силен от правилото в zeleno.css. */
        .pm-zeleno .pm-chat-prozorec input:not([type="range"]):not([type="checkbox"]):not([type="radio"]) { border-color: #6b8f75 !important }
        .pm-zeleno .pm-chat-prozorec input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):focus { border-color: #17693a !important }
      `}</style>
    </div>
  );
}
