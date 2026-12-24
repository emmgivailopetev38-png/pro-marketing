"use client";
import { useId, useState } from "react";
import { nePodpisvamAction } from "@/app/dogovor/[token]/actions";
import { DG_BUTON_2, DG_GRESHKA, DG_NOTA, DG_POLE, NYAMA_VRAZKA } from "./vid";

/** „Има грешка в данните“: клиентът връща договора с причина, вместо да подпише сгрешен. */
export function GreshkaForma({ token }: { token: string }) {
  const id = useId();
  const [otvoreno, setOtvoreno] = useState(false);
  const [prichina, setPrichina] = useState("");
  const [greshka, setGreshka] = useState<string | null>(null);
  const [zaet, setZaet] = useState(false);

  async function prati() {
    if (zaet) return;
    if (prichina.trim().length < 3) return setGreshka("Напишете какво да поправим");
    setZaet(true);
    setGreshka(null);
    try {
      const r = await nePodpisvamAction({ token, prichina });
      if (r.ok) return; // страницата се обновява сама
      setGreshka(r.greshka);
    } catch {
      setGreshka(NYAMA_VRAZKA);
    }
    setZaet(false);
  }

  if (!otvoreno)
    return (
      <button type="button" onClick={() => setOtvoreno(true)} className={DG_BUTON_2}>
        Има грешка в данните
      </button>
    );
  return (
    <form
      method="post"
      noValidate
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        void prati();
      }}
    >
      <label htmlFor={id} className="font-semibold">
        Какво да поправим?
      </label>
      <textarea id={id} autoFocus value={prichina} onChange={(e) => setPrichina(e.target.value)} rows={4} maxLength={1000} required aria-invalid={!!greshka} aria-describedby={`${id}-n ${id}-g`} className={DG_POLE} />
      <p id={`${id}-n`} className={DG_NOTA}>
        Този договор няма да се подписва повече. Ще подготвим поправен и ще Ви изпратим нов линк.
      </p>
      <p id={`${id}-g`} role="alert" className={greshka ? DG_GRESHKA : "sr-only"}>
        {greshka}
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={zaet} className={DG_BUTON_2}>
          {zaet ? "Изпращаме…" : "Върнете договора за поправка"}
        </button>
        <button type="button" onClick={() => setOtvoreno(false)} disabled={zaet} className="min-h-12 px-3 font-semibold text-[#0e7490] underline">
          Назад
        </button>
      </div>
    </form>
  );
}
