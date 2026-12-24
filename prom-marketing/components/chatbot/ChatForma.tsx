"use client";
/* „Остави телефон“ в чата: име и телефон, и двете задължителни. Звъни човек, не AI
   (съобщението на лийда започва с CHAT_LIID, lib/leads/zvani-chovek.ts). */

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { LichniDanni } from "@/components/landing/v2/LichniDanni";
import type { FormaDanni } from "./chat-pamet";
import { telefonStava, type Liid } from "./chat-prati";

const POLE = "ph-no-capture mt-1 w-full rounded-[10px] border border-[#cfe5d3] bg-white px-4 py-3 text-base text-[#1c1917]";

export function ChatForma({
  danni,
  ime: nachalnoIme,
  prashta,
  naIzprati,
  naOtkaz,
}: {
  danni: FormaDanni;
  ime: string;
  prashta: boolean;
  naIzprati: (l: Liid) => void;
  naOtkaz: () => void;
}) {
  const id = useId();
  const imeRef = useRef<HTMLInputElement>(null);
  const telRef = useRef<HTMLInputElement>(null);
  const [ime, setIme] = useState(nachalnoIme);
  const [telefon, setTelefon] = useState(danni.telefon ?? "");
  const [greshki, setGreshki] = useState<{ ime?: string; telefon?: string }>({});

  useEffect(() => {
    // Фокусът влиза във формата само ако човекът вече е в чата. След презареждане на
    // страницата формата се връща тихо, без да дърпа екрана и клавиатурата.
    const pole = imeRef.current?.value ? telRef.current : imeRef.current;
    if (pole?.closest('[role="dialog"]')?.contains(document.activeElement)) pole.focus({ preventScroll: true });
  }, []);

  const izprati = (e: FormEvent) => {
    e.preventDefault();
    const g = {
      ...(ime.trim() ? {} : { ime: "Напиши името си." }),
      ...(telefonStava(telefon) ? {} : { telefon: "Провери номера: трябват поне 8 цифри." }),
    };
    setGreshki(g);
    if (g.ime) return imeRef.current?.focus();
    if (g.telefon) return telRef.current?.focus();
    naIzprati({ ime: ime.trim(), telefon: telefon.trim(), ...(danni.imeil ? { imeil: danni.imeil } : {}) });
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
        <label htmlFor={`${id}-ime`} className="text-[15px] font-semibold text-[#1c1917]">
          Име
        </label>
        <input
          ref={imeRef}
          id={`${id}-ime`}
          name="name"
          autoComplete="given-name"
          required
          maxLength={120}
          value={ime}
          onChange={(e) => setIme(e.target.value)}
          aria-invalid={!!greshki.ime}
          aria-describedby={greshki.ime ? `${id}-ime-g` : undefined}
          className={POLE}
        />
        {greshka("ime-g", greshki.ime)}
      </div>
      <div>
        <label htmlFor={`${id}-tel`} className="text-[15px] font-semibold text-[#1c1917]">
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
          value={telefon}
          onChange={(e) => setTelefon(e.target.value)}
          aria-invalid={!!greshki.telefon}
          aria-describedby={greshki.telefon ? `${id}-tel-g` : undefined}
          className={POLE}
        />
        {greshka("tel-g", greshki.telefon)}
      </div>
      <button
        type="submit"
        disabled={prashta}
        className="min-h-12 w-full rounded-[10px] bg-[#e3122a] px-4 py-2.5 text-base font-bold text-white transition-colors hover:bg-[#b90d20] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {prashta ? "Изпращам…" : "Обадете ми се"}
      </button>
      {/* Същото съгласие като в ConversionFloats.tsx: за обаждане от човек. */}
      <p className="text-[14px] leading-snug text-[#3f3b38]">
        С „Обадете ми се“ се съгласяваш да ти звъннем на този номер, за да ти запишем час.
      </p>
      <LichniDanni className="text-[14px] leading-snug text-[#3f3b38]" />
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
