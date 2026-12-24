import { Suspense, type CSSProperties } from "react";

import { imeNaMrezha, kalendar, type Akaunt } from "@/lib/admin/viz-marketing/social";
import { nasrocheniPostove } from "@/lib/admin/viz-marketing/social-zarezhdane";

import { SocialniKalendar } from "./SocialniKalendar";

/*
 * Мястото на календара се пази още докато се четат постовете, за да не подскочат числата и
 * формата под него. Височината е на готовия календар (мерена на 1440, 768 и 390 px):
 * 197 px без редовете + 35 px за всяка мрежа; на телефон заглавието и редът под него са на два реда.
 */
const BEZ_REDOVE = 197;
const NA_RED = 35;
const NA_TELEFON = 40;

async function Zaredi({ akaunti }: { akaunti: Akaunt[] }) {
  const nasrocheni = await nasrocheniPostove();
  if (!nasrocheni) {
    return (
      <section className="cc-panel grid place-items-center p-5 text-center">
        <p className="text-sm text-[var(--color-text-tertiary)]">Насрочените постове не се виждат сега: Post for Me не отговори.</p>
      </section>
    );
  }
  return <SocialniKalendar k={kalendar(nasrocheni, akaunti, new Date())} />;
}

/** Насрочените се четат отделно, за да не чака формата за нов пост. */
export function SocialniKalendarZhivo({ akaunti }: { akaunti: Akaunt[] }) {
  const mrezhi = Math.max(1, new Set(akaunti.map((a) => imeNaMrezha(a.platform))).size);
  const visochina = BEZ_REDOVE + NA_RED * mrezhi;
  return (
    <div
      className="min-h-[var(--mk-v)] max-sm:min-h-[var(--mk-v-tel)] [&>section]:min-h-[inherit]"
      style={{ "--mk-v": `${visochina}px`, "--mk-v-tel": `${visochina + NA_TELEFON}px` } as CSSProperties}
    >
      <Suspense
        fallback={
          <section className="cc-panel grid place-items-center p-5 text-center" aria-busy>
            <p className="text-sm text-[var(--color-text-tertiary)]">Чета насрочените постове…</p>
          </section>
        }
      >
        <Zaredi akaunti={akaunti} />
      </Suspense>
    </div>
  );
}
