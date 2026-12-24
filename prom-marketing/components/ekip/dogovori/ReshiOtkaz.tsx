"use client";
import { useState } from "react";
import { reshiOtkazAction } from "@/app/ekip/dogovori/actions";
import { DE_BUTON, DE_BUTON_2, DE_GRESHKA, NYAMA_VRAZKA } from "./vid";

/** Само за Ивайло (24.12.2026): приема заявен отказ или връща погрешно записан. Всяко пита веднъж. */
export function ReshiOtkaz({ id, zapisan }: { id: string; zapisan: boolean }) {
  const [koe, setKoe] = useState<null | "priemi" | "varni">(null);
  const [zaet, setZaet] = useState(false);
  const [greshka, setGreshka] = useState<string | null>(null);

  async function pusni() {
    if (zaet || !koe) return;
    setZaet(true);
    setGreshka(null);
    try {
      const r = await reshiOtkazAction(id, koe === "priemi");
      if (r.ok) setKoe(null);
      else setGreshka(r.greshka);
    } catch {
      setGreshka(NYAMA_VRAZKA);
    }
    setZaet(false);
  }

  return (
    <div className="space-y-3">
      {koe ? (
        <>
          <p className="text-sm">
            {koe === "priemi"
              ? "Договорът се прекратява от деня на изявлението. Клиентът получава потвърждение, а платеното се връща в срока по договора."
              : "Договорът пак важи. Клиентът не получава писмо, обади му се."}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={zaet} onClick={() => void pusni()} className={DE_BUTON}>
              {zaet ? "Записва…" : koe === "priemi" ? "Да, приемам отказа" : "Да, договорът важи"}
            </button>
            <button type="button" disabled={zaet} onClick={() => setKoe(null)} className={DE_BUTON_2}>
              Назад
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          {!zapisan && (
            <button type="button" onClick={() => setKoe("priemi")} className={DE_BUTON}>
              Приемам отказа
            </button>
          )}
          <button type="button" onClick={() => setKoe("varni")} className={DE_BUTON_2}>
            Не е от клиента, договорът важи
          </button>
        </div>
      )}
      <p role="alert" className={greshka ? DE_GRESHKA : "sr-only"}>
        {greshka}
      </p>
    </div>
  );
}
