"use client";
import { useId, useState } from "react";
import { potvardiHartiAction } from "@/app/ekip/dogovori/actions";
import { DE_BUTON, DE_GRESHKA, DE_POLE, NYAMA_VRAZKA } from "./vid";

/** Ивайло сверява датата със скана: от нея тече срокът за отказ на потребителя. */
export function PotvardiHarti({ id, data: vpisana, dnes }: { id: string; data: string; dnes: string }) {
  const uid = useId();
  const [data, setData] = useState(vpisana);
  const [zaet, setZaet] = useState(false);
  const [greshka, setGreshka] = useState<string | null>(null);
  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (zaet) return;
        setZaet(true);
        setGreshka(null);
        try {
          const r = await potvardiHartiAction(id, data);
          if (!r.ok) setGreshka(r.greshka);
        } catch {
          setGreshka(NYAMA_VRAZKA);
        }
        setZaet(false);
      }}
    >
      <label htmlFor={uid} className="text-sm font-semibold">
        Датата на хартията, както е на скана
      </label>
      <div className="flex flex-wrap items-end gap-2">
        <input id={uid} type="date" value={data} max={dnes} onChange={(e) => setData(e.target.value)} required className={`${DE_POLE} max-w-52`} />
        <button type="submit" disabled={zaet} className={DE_BUTON}>
          {zaet ? "Записва…" : "Потвърждавам датата"}
        </button>
      </div>
      <p role="alert" className={greshka ? DE_GRESHKA : "sr-only"}>
        {greshka}
      </p>
    </form>
  );
}
