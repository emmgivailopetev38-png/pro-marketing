"use client";
/* „Остави телефон“ в чата: име и телефон, и двете задължителни. Звъни човек, не AI
   (съобщението на лийда започва с CHAT_LIID, lib/leads/zvani-chovek.ts).
   Написаното живее в прозореца (ChatProzorec), а не тук: формата може да се скрие и върне,
   без човекът да пише отначало. */

import { useEffect, useId, useRef, useState, type FormEvent, type RefObject } from "react";
import type { ZaFormata } from "@/lib/chatbot/gotovi/tipove";
import { TEKSTOVE } from "@/lib/chatbot/gotovi/umen/tekstove";
import { LichniDanni } from "@/components/landing/v2/LichniDanni";
import { SAIT_TEL_DISPLAY, SAIT_TEL_HREF } from "@/lib/site/kontakt";
import { NAI_DALGO, type Pole } from "./chat-chernova";
import { imeilStava } from "./chat-pamet";
import { greshkaTelefon, KANAL_IME, type Liid } from "./chat-prati";
import { poleZaFokus } from "./useSkrol";

const POLE = "ph-no-capture mt-1 w-full rounded-[10px] border border-[#6b8f75] bg-white px-4 py-3 text-base text-[#1c1917]";
const ETIKET = "text-[15px] font-semibold text-[#1c1917]";
const DREBNO = "text-[14px] leading-snug text-[#3f3b38]";

/** Какво да се поправи в полетата, както са написани в момента. */
const greshkiV = (p: Pole, sImeil: boolean) => {
  const imeil = sImeil ? p.imeil.trim() : "";
  return {
    ime: p.ime.trim() ? undefined : "Напиши името си.",
    telefon: greshkaTelefon(p.telefon),
    imeil: !imeil || imeilStava(imeil) ? undefined : "Провери имейла или го изтрий.",
  };
};

export function ChatForma({
  pole,
  zaFormata,
  sImeil,
  pokazhi,
  pishe,
  vaprosRef,
  prashta,
  neuspeh,
  naPromyana,
  naIzprati,
  naOtkaz,
  naMahni,
}: {
  pole: Pole;
  /** Удобното време и каналът, казани в чата. Тръгват с бележката на лийда, затова стоят пред очите му. */
  zaFormata?: ZaFormata;
  /** Имаме имейл (от чата или запомнен): показваме го, за да го види и да го махне, ако не иска писма. */
  sImeil: boolean;
  /** Расте, когато формата е поискана или чатът донесе нов номер или имейл: тогава фокусът влиза в нея. */
  pokazhi: number;
  /** Чатът още „пише“: формата изчаква отговора, преди да вземе фокуса. */
  pishe: boolean;
  /** Полето за въпрос. Докато човекът пише в него, фокусът остава там. */
  vaprosRef: RefObject<HTMLInputElement | null>;
  /** Докато се изпраща, полетата са само за четене: промяна в тях вече не би стигнала до никого. */
  prashta: boolean;
  /** Последното изпращане не е стигнало. */
  neuspeh: boolean;
  naPromyana: (p: Partial<Pole>) => void;
  naIzprati: (l: Liid) => void;
  naOtkaz: () => void;
  naMahni: (koe: "koga" | "kanal") => void;
}) {
  const id = useId();
  const formaRef = useRef<HTMLFormElement>(null);
  const imeRef = useRef<HTMLInputElement>(null);
  const telRef = useRef<HTMLInputElement>(null);
  const imeilRef = useRef<HTMLInputElement>(null);
  /** Кои полета бяха сгрешени при последното „Обадете ми се“. */
  const [greshni, setGreshni] = useState<Partial<Record<keyof Pole, boolean>>>({});
  // Грешката стои само докато е вярна: поправен номер, на ръка или от чата, я маха веднага.
  const sega = greshkiV(pole, sImeil);
  const greshki = {
    ime: greshni.ime ? sega.ime : undefined,
    telefon: greshni.telefon ? sega.telefon : undefined,
    imeil: greshni.imeil ? sega.imeil : undefined,
  };

  const pokazana = useRef<number | null>(null);
  useEffect(() => {
    if (pishe || pokazana.current === pokazhi) return;
    pokazana.current = pokazhi;
    // Човекът вече пише следващото съобщение: буквите му не бива да отидат в името.
    const vapros = vaprosRef.current;
    if (vapros && vapros === document.activeElement && vapros.value.trim()) return;
    // Фокусът влиза във формата само ако човекът вече е в чата. След презареждане на
    // страницата формата се връща тихо, без да дърпа екрана и клавиатурата.
    const kade = formaRef.current && poleZaFokus(formaRef.current);
    if (kade?.closest('[role="dialog"]')?.contains(document.activeElement)) kade.focus({ preventScroll: true });
  }, [pokazhi, pishe, vaprosRef]);

  const izprati = (e: FormEvent) => {
    e.preventDefault();
    // бутонът е aria-disabled, а не disabled, за да не губи фокуса; затова пазим тук
    if (prashta) return;
    setGreshni({ ime: !!sega.ime, telefon: !!sega.telefon, imeil: !!sega.imeil });
    if (sega.ime) return imeRef.current?.focus();
    if (sega.telefon) return telRef.current?.focus();
    if (sega.imeil) return imeilRef.current?.focus();
    const imeil = sImeil ? pole.imeil.trim() : "";
    naIzprati({ ime: pole.ime.trim(), telefon: pole.telefon.trim(), ...(imeil ? { imeil } : {}) });
  };

  const greshka = (kluch: string, tekst?: string) =>
    tekst ? (
      <p id={`${id}-${kluch}`} role="alert" className="mt-1 text-[14px] font-medium text-[#b90d20]">
        {tekst}
      </p>
    ) : null;

  /** Казаното в чата с „Махни“ до него. Докато се изпраща, вече е тръгнало и не се маха. */
  const kazano = (koe: "koga" | "kanal", etiket: string, stoinost: string | undefined, mahni: string) =>
    stoinost ? (
      <div data-kazano={koe} className="flex items-center justify-between gap-2">
        <p className="ph-no-capture min-w-0 text-[15px] leading-snug text-[#1c1917] [overflow-wrap:anywhere]">
          <span className="font-semibold">{etiket}:</span> {stoinost}
        </p>
        <button
          type="button"
          onClick={() => naMahni(koe)}
          disabled={prashta}
          aria-label={mahni}
          className="min-h-11 min-w-11 shrink-0 rounded-[10px] px-2 text-[15px] text-[#3f3b38] underline underline-offset-2 disabled:opacity-60"
        >
          Махни
        </button>
      </div>
    ) : null;

  return (
    <form
      ref={formaRef}
      noValidate
      onSubmit={izprati}
      aria-label="Остави телефон"
      className="space-y-3 rounded-[10px] border border-[#cfe5d3] bg-[#f0f7f1] p-3.5"
    >
      <div>
        <label htmlFor={`${id}-ime`} className={ETIKET}>
          Име
        </label>
        <input
          ref={imeRef}
          id={`${id}-ime`}
          name="name"
          autoComplete="given-name"
          required
          readOnly={prashta}
          maxLength={NAI_DALGO.ime}
          value={pole.ime}
          onChange={(e) => naPromyana({ ime: e.target.value })}
          aria-invalid={!!greshki.ime}
          aria-describedby={greshki.ime ? `${id}-ime-g` : undefined}
          className={POLE}
        />
        {greshka("ime-g", greshki.ime)}
      </div>
      <div>
        <label htmlFor={`${id}-tel`} className={ETIKET}>
          Телефон
        </label>
        <input
          ref={telRef}
          id={`${id}-tel`}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          readOnly={prashta}
          maxLength={NAI_DALGO.telefon}
          value={pole.telefon}
          onChange={(e) => naPromyana({ telefon: e.target.value })}
          aria-invalid={!!greshki.telefon}
          aria-describedby={greshki.telefon ? `${id}-tel-g` : undefined}
          className={POLE}
        />
        {greshka("tel-g", greshki.telefon)}
      </div>
      {sImeil && (
        <div>
          <label htmlFor={`${id}-imeil`} className={ETIKET}>
            Имейл (по желание)
          </label>
          <input
            ref={imeilRef}
            id={`${id}-imeil`}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            readOnly={prashta}
            maxLength={NAI_DALGO.imeil}
            value={pole.imeil}
            onChange={(e) => naPromyana({ imeil: e.target.value })}
            aria-invalid={!!greshki.imeil}
            aria-describedby={`${id}-imeil-p${greshki.imeil ? ` ${id}-imeil-g` : ""}`}
            className={POLE}
          />
          {/* Имейлът е от чата или запомнен, а по него тръгват и писма: човекът го вижда и решава. */}
          <p id={`${id}-imeil-p`} className={`mt-1 ${DREBNO}`}>
            Ако го оставиш, ще ти пишем и на него. Изтрий го, ако не искаш писма.
          </p>
          {greshka("imeil-g", greshki.imeil)}
        </div>
      )}
      {kazano("koga", TEKSTOVE.udobnoVreme, zaFormata?.koga, "Махни удобното време")}
      {kazano("kanal", TEKSTOVE.kanal, zaFormata?.kanal && KANAL_IME[zaFormata.kanal], "Махни канала за връзка")}
      <button
        type="submit"
        aria-disabled={prashta}
        className="min-h-12 w-full rounded-[10px] bg-[#e3122a] px-4 py-2.5 text-base font-bold text-white transition-colors hover:bg-[#b90d20] aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
      >
        {prashta ? "Изпращам…" : "Обадете ми се"}
      </button>
      {neuspeh && (
        <p role="alert" data-neuspeh className="text-[15px] font-medium text-[#b90d20]">
          Не се изпрати. Опитай пак или ни звънни на{" "}
          <a href={SAIT_TEL_HREF} className="font-bold underline underline-offset-2">
            {SAIT_TEL_DISPLAY}
          </a>
          .
        </p>
      )}
      {/* Съгласие за обаждане от човек, както в ConversionFloats.tsx. В чата хората оставят номер
          и за въпрос, не само за час, затова текстът казва и двете. */}
      <p className={DREBNO}>С „Обадете ми се“ се съгласяваш да ти звъннем на този номер по въпроса ти или за да ти запишем час.</p>
      <LichniDanni className={DREBNO} />
      <button
        type="button"
        onClick={naOtkaz}
        disabled={prashta}
        className="min-h-11 w-full rounded-[10px] text-[15px] text-[#3f3b38] underline-offset-2 hover:underline"
      >
        Не сега
      </button>
    </form>
  );
}
