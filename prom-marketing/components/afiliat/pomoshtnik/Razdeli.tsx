"use client";

import { pomoshtnik, type Grupa } from "@/lib/afiliat/pomoshtnik";

/** Под поздрава: какво има вътре, раздел по раздел. Щом човекът попита нещо, отстъпва място на разговора. */
export function Razdeli({ naRazdel }: { naRazdel: (grupa: Grupa) => void }) {
  return (
    <div role="group" aria-labelledby="pmh-razdeli" className="pmh-razdeli">
      <p id="pmh-razdeli">Или разгледай по раздел</p>
      <div>
        {pomoshtnik.vsichkiTemi.map((g) => (
          <button key={g.grupa} type="button" onClick={() => naRazdel(g.grupa)}>
            {g.ime}
          </button>
        ))}
      </div>
    </div>
  );
}
