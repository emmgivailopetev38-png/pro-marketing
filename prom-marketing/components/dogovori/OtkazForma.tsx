"use client";
import { useEffect, useId, useRef, useState } from "react";
import { otkazhiAction } from "@/app/dogovor/[token]/actions";
import { DG_BUTON, DG_BUTON_2, DG_GRESHKA, DG_NOTA, DG_POLE, NYAMA_VRAZKA } from "./vid";

/**
 * Онлайн отказът на потребителя (чл. 52а ЗЗП): видим бутон през целия срок → екран за потвърждение
 * → „Потвърждавам отказа“. Причина не се иска и никой не го разубеждава.
 */
export function OtkazForma({ token, nomer, posleden_den, ime: predlozheno, butoni }: { token: string; nomer: string; posleden_den: string | null; ime: string; butoni: { otvori: string; potvardi: string } }) {
  const id = useId();
  const zaglavie = useRef<HTMLHeadingElement>(null);
  const [otvoreno, setOtvoreno] = useState(false);
  const [ime, setIme] = useState(predlozheno);
  const [imeil, setImeil] = useState("");
  const [greshki, setGreshki] = useState<Record<string, string>>({});
  const [greshka, setGreshka] = useState<string | null>(null);
  const [zaet, setZaet] = useState(false);
  const [chaka, setChaka] = useState(false);
  useEffect(() => {
    if (otvoreno) zaglavie.current?.focus();
  }, [otvoreno]);

  async function potvardi() {
    if (zaet) return;
    setZaet(true);
    setGreshki({});
    setGreshka(null);
    try {
      const r = await otkazhiAction({ token, ime, imeil });
      if (r.ok) return setChaka(r.chaka); // записаният отказ сменя цялата страница
      setGreshki(r.poleta ?? {});
      setGreshka(r.greshka);
    } catch {
      setGreshka(NYAMA_VRAZKA);
    }
    setZaet(false);
  }

  if (chaka)
    return (
      <p role="status" className="font-medium">
        Получихме изявлението Ви. Ще го сверим и ще Ви отговорим. Датата и часът му са записани.
      </p>
    );
  // null: подписан на хартия, която още не е отбелязана в системата
  if (!otvoreno && posleden_den === null)
    return (
      <button type="button" onClick={() => setOtvoreno(true)} className="min-h-12 text-left font-semibold text-[#0e7490] underline">
        Подписали сте на хартия? {butoni.otvori}
      </button>
    );
  if (!otvoreno)
    return (
      <div className="space-y-3">
        <p>
          Имате право да се откажете без причина до <strong>{posleden_den}</strong> включително.
        </p>
        <button type="button" onClick={() => setOtvoreno(true)} className={DG_BUTON_2}>
          {butoni.otvori}
        </button>
      </div>
    );

  const pole = (k: string) => (greshki[k] ? { "aria-invalid": true as const, "aria-describedby": `${id}-${k}-g` } : {});
  const pod = (k: string) =>
    greshki[k] ? (
      <p id={`${id}-${k}-g`} className={DG_GRESHKA}>
        {greshki[k]}
      </p>
    ) : null;
  return (
    <form
      method="post"
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void potvardi();
      }}
    >
      <h3 ref={zaglavie} tabIndex={-1} className="text-lg font-bold">
        Отказ от договор № {nomer}
      </h3>
      <p>Уведомявам „ПроМаркетинг“ ЕООД, че се отказвам от договора.</p>
      <div>
        <label htmlFor={`${id}-ime`} className="font-semibold">
          Вашето име
        </label>
        <input id={`${id}-ime`} value={ime} onChange={(e) => setIme(e.target.value)} autoComplete="name" maxLength={120} required className={DG_POLE} {...pole("ime")} />
        {pod("ime")}
      </div>
      <div>
        <label htmlFor={`${id}-im`} className="font-semibold">
          Имейл за потвърждението
        </label>
        <input id={`${id}-im`} type="email" value={imeil} onChange={(e) => setImeil(e.target.value)} autoComplete="email" maxLength={160} required className={DG_POLE} {...pole("imeil")} />
        {pod("imeil")}
      </div>
      <p className={DG_NOTA}>Веднага ще изпратим имейл с датата и часа на отказа.</p>
      <p role="alert" className={greshka ? DG_GRESHKA : "sr-only"}>
        {greshka}
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={zaet} className={DG_BUTON}>
          {zaet ? "Записваме…" : butoni.potvardi}
        </button>
        <button type="button" onClick={() => setOtvoreno(false)} disabled={zaet} className="min-h-12 px-3 font-semibold text-[#0e7490] underline">
          Назад
        </button>
      </div>
    </form>
  );
}
