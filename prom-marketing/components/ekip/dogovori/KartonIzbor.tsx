"use client";
import { useId, useState } from "react";
import { tarsiKartoniAction } from "@/app/ekip/dogovori/actions";
import type { KartonZaForma } from "@/lib/dogovori/kartoni";
import { DE_BUTON_2, DE_GRESHKA, DE_POLE, DE_SIVO, NYAMA_VRAZKA } from "./vid";

/** Картонът от CRM-а, по желание: попълва името и контактите, а договорът се вижда в хронологията му. */
export function KartonIzbor({ izbran, izberi }: { izbran: KartonZaForma | null; izberi: (k: KartonZaForma | null) => void }) {
  const id = useId();
  const [q, setQ] = useState("");
  const [hora, setHora] = useState<KartonZaForma[] | null>(null);
  const [zaet, setZaet] = useState(false);
  const [greshka, setGreshka] = useState<string | null>(null);

  async function tarsi() {
    if (zaet) return;
    if (q.trim().length < 2) return setGreshka("Впиши поне 2 букви");
    setZaet(true);
    setGreshka(null);
    try {
      const r = await tarsiKartoniAction(q);
      if (r.ok) setHora(r.hora);
      else setGreshka(r.greshka);
    } catch {
      setGreshka(NYAMA_VRAZKA);
    }
    setZaet(false);
  }

  if (izbran)
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>
          Картон: <strong>{izbran.ime || izbran.firma || izbran.imeil}</strong>
          {izbran.ime && izbran.firma && `, ${izbran.firma}`}
        </span>
        <button type="button" onClick={() => izberi(null)} className={DE_BUTON_2}>
          Откачи
        </button>
      </div>
    );
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">
        Картон от CRM-а <span className={`font-normal ${DE_SIVO}`}>(по желание)</span>
      </label>
      <div className="flex items-end gap-2">
        <input
          id={id}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            void tarsi();
          }}
          placeholder="Име или фирма"
          maxLength={60}
          className={DE_POLE}
        />
        <button type="button" onClick={() => void tarsi()} disabled={zaet} className={DE_BUTON_2}>
          {zaet ? "Търси…" : "Търси"}
        </button>
      </div>
      <p role="status" className={greshka ? DE_GRESHKA : hora ? `mt-1 text-xs ${DE_SIVO}` : "sr-only"}>
        {greshka ?? (hora ? (hora.length ? `Намерени: ${hora.length}` : "Няма такъв картон. Попълни данните на ръка.") : "")}
      </p>
      {!!hora?.length && (
        <ul className="mt-2 divide-y divide-white/10 rounded-xl border border-white/10">
          {hora.map((k) => (
            <li key={k.id}>
              <button
                type="button"
                onClick={() => {
                  izberi(k);
                  setHora(null);
                  setQ("");
                }}
                className="min-h-11 w-full px-3 py-2 text-left text-sm"
              >
                <span className="font-semibold">{k.ime || k.firma || k.imeil}</span>
                <span className={DE_SIVO}>{[k.ime ? k.firma : "", k.telefon || k.imeil].filter(Boolean).map((x) => `, ${x}`)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
