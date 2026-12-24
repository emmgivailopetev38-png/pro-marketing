"use client";
import { useState } from "react";
import { predaiAction } from "@/app/ekip/dogovori/actions";
import { DE_BUTON, DE_GRESHKA, NYAMA_VRAZKA } from "./vid";

/** Готов договор извън границите на търговеца (24.12.2026): едно натискане вместо „пиши му“. */
export function PredaiNaIvailo({ id, zashto, prichina, predaden_na }: { id: string; zashto: string; /** когато причината не личи от полетата */ prichina?: "zaedno"; predaden_na: string | null }) {
  const [zaet, setZaet] = useState(false);
  const [greshka, setGreshka] = useState<string | null>(null);
  return (
    <div className="space-y-3 rounded-xl border border-amber-400/45 bg-amber-400/10 p-3 text-sm text-amber-200">
      <p>{zashto}</p>
      {predaden_na ? (
        <p className="font-semibold">Предаден е на Ивайло на {predaden_na}. Щом го изпрати, ще видиш тук линка.</p>
      ) : (
        <button
          type="button"
          disabled={zaet}
          className={DE_BUTON}
          onClick={async () => {
            if (zaet) return;
            setZaet(true);
            setGreshka(null);
            try {
              const r = await predaiAction(id, prichina);
              if (!r.ok) setGreshka(r.greshka);
            } catch {
              setGreshka(NYAMA_VRAZKA);
            }
            setZaet(false);
          }}
        >
          {zaet ? "Предава…" : "Предай на Ивайло"}
        </button>
      )}
      <p role="alert" className={greshka ? DE_GRESHKA : "sr-only"}>
        {greshka}
      </p>
    </div>
  );
}
