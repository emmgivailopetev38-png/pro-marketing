"use client";
/* „Остави телефон“ в чата: име и телефон, и двете задължителни. Звъни човек, не AI
   (съобщението на лийда започва с CHAT_LIID, lib/leads/zvani-chovek.ts).
   Написаното живее в прозореца (ChatProzorec), а не тук: формата може да се скрие и върне,
   без човекът да пише отначало. */

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { LichniDanni } from "@/components/landing/v2/LichniDanni";
import { SAIT_TEL_DISPLAY, SAIT_TEL_HREF } from "@/lib/site/kontakt";
import { imeilStava } from "./chat-pamet";
import { telefonStava, type Liid } from "./chat-prati";

const POLE = "ph-no-capture mt-1 w-full rounded-[10px] border border-[#6b8f75] bg-white px-4 py-3 text-base text-[#1c1917]";
const ETIKET = "text-[15px] font-semibold text-[#1c1917]";
const DREBNO = "text-[14px] leading-snug text-[#3f3b38]";

export interface Pole {
  ime: string;
  telefon: string;
  imeil: string;
}

export function ChatForma({
  pole,
  sImeil,
  otChata,
  prashta,
  neuspeh,
  naPromyana,
  naIzprati,
  naOtkaz,
}: {
  pole: Pole;
  /** Чатът е хванал имейл: показваме го, за да го види и да го махне, ако не иска писма. */
  sImeil: boolean;
  /** Сменя се, когато чатът донесе нов номер или имейл: тогава фокусът влиза във формата. */
  otChata: string;
  prashta: boolean;
  /** Последното изпращане не е стигнало. */
  neuspeh: boolean;
  naPromyana: (p: Partial<Pole>) => void;
  naIzprati: (l: Liid) => void;
  naOtkaz: () => void;
}) {
  const id = useId();
  const imeRef = useRef<HTMLInputElement>(null);
  const telRef = useRef<HTMLInputElement>(null);
  const imeilRef = useRef<HTMLInputElement>(null);
  const [greshki, setGreshki] = useState<{ ime?: string; telefon?: string; imeil?: string }>({});

  useEffect(() => {
    // Фокусът влиза във формата само ако човекът вече е в чата. След презареждане на
    // страницата формата се връща тихо, без да дърпа екрана и клавиатурата.
    const kade = imeRef.current?.value ? telRef.current : imeRef.current;
    if (kade?.closest('[role="dialog"]')?.contains(document.activeElement)) kade.focus({ preventScroll: true });
  }, [otChata]);

  const izprati = (e: FormEvent) => {
    e.preventDefault();
    // бутонът е aria-disabled, а не disabled, за да не губи фокуса; затова пазим тук
    if (prashta) return;
    const imeil = sImeil ? pole.imeil.trim() : "";
    const g = {
      ...(pole.ime.trim() ? {} : { ime: "Напиши името си." }),
      ...(telefonStava(pole.telefon) ? {} : { telefon: "Провери номера: трябват поне 8 цифри." }),
      ...(!imeil || imeilStava(imeil) ? {} : { imeil: "Провери имейла или го изтрий." }),
    };
    setGreshki(g);
    if (g.ime) return imeRef.current?.focus();
    if (g.telefon) return telRef.current?.focus();
    if (g.imeil) return imeilRef.current?.focus();
    naIzprati({ ime: pole.ime.trim(), telefon: pole.telefon.trim(), ...(imeil ? { imeil } : {}) });
  };

  const greshka = (kluch: string, tekst?: string) =>
    tekst ? (
      <p id={`${id}-${kluch}`} role="alert" className="mt-1 text-[14px] font-medium text-[#b90d20]">
        {tekst}
      </p>
    ) : null;

  return (
    <form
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
          maxLength={120}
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
          maxLength={40}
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
            maxLength={200}
            value={pole.imeil}
            onChange={(e) => naPromyana({ imeil: e.target.value })}
            aria-invalid={!!greshki.imeil}
            aria-describedby={`${id}-imeil-p${greshki.imeil ? ` ${id}-imeil-g` : ""}`}
            className={POLE}
          />
          {/* Имейлът е написан в чата, а по него тръгват и писма: човекът го вижда и решава. */}
          <p id={`${id}-imeil-p`} className={`mt-1 ${DREBNO}`}>
            Ако го оставиш, ще ти пишем и на него. Изтрий го, ако не искаш писма.
          </p>
          {greshka("imeil-g", greshki.imeil)}
        </div>
      )}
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
