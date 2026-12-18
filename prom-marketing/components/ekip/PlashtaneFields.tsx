"use client";
import { useState } from "react";
import { PLASHTANE_LABEL, SROK_MAX, SROK_MIN, type Plashtane } from "@/lib/team/zatvoren-rules";

/**
 * Начинът на плащане при затваряне (18.12.2026, Сезер): „💶 Цялата сума“ / „📆 Разсрочено“.
 * При разсрочено — депозит (€) и срок (месеци) задължителни, брой вноски по желание.
 * Полетата: plashtane, depozit_eur, srok_meseci, vnoski (проверката е в zatvoren-rules.ts).
 */

const FIELD =
  "w-full min-h-11 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-tertiary)]";
const BTN = "inline-flex min-h-11 items-center rounded-xl border px-3 py-2 text-xs font-semibold";

export function PlashtaneFields() {
  const [p, setP] = useState<Plashtane>("cyalo");
  return (
    <div className="space-y-2">
      <span className="block text-xs font-semibold text-emerald-100">Как плаща</span>
      <div className="flex flex-wrap gap-1.5">
        {(["cyalo", "razsrocheno"] as const).map((k) => (
          <label
            key={k}
            className={`${BTN} cursor-pointer ${p === k ? "border-emerald-300 bg-emerald-500/15 text-emerald-100" : "border-white/15 text-[var(--color-text-secondary)]"}`}
          >
            <input type="radio" name="plashtane" value={k} checked={p === k} onChange={() => setP(k)} className="sr-only" />
            {PLASHTANE_LABEL[k]}
          </label>
        ))}
      </div>
      {p === "razsrocheno" && (
        <div className="grid gap-2 sm:grid-cols-3">
          <input name="depozit_eur" required inputMode="decimal" placeholder="депозит, взет сега (€)" aria-label="Депозит в евро" className={FIELD} />
          <input
            name="srok_meseci"
            required
            type="number"
            min={SROK_MIN}
            max={SROK_MAX}
            placeholder={`срок в месеци (${SROK_MIN}–${SROK_MAX})`}
            aria-label="Срок на разсрочването в месеци"
            className={FIELD}
          />
          <input name="vnoski" type="number" min={1} max={SROK_MAX} placeholder="брой вноски (по желание)" aria-label="Брой вноски" className={FIELD} />
        </div>
      )}
    </div>
  );
}
