import { Suspense } from "react";

import { kalendar, type Akaunt } from "@/lib/admin/viz-marketing/social";
import { nasrocheniPostove } from "@/lib/admin/viz-marketing/social-zarezhdane";

import { SocialniKalendar } from "./SocialniKalendar";

async function Zaredi({ akaunti }: { akaunti: Akaunt[] }) {
  const nasrocheni = await nasrocheniPostove();
  if (!nasrocheni) return <p className="px-1 text-sm text-[var(--color-text-tertiary)]">Насрочените постове не се виждат сега: Post for Me не отговори.</p>;
  return <SocialniKalendar k={kalendar(nasrocheni, akaunti, new Date())} />;
}

/** Насрочените се четат отделно, за да не чака формата за нов пост. Не дойдат ли, остава само един ред. */
export function SocialniKalendarZhivo({ akaunti }: { akaunti: Akaunt[] }) {
  return (
    <Suspense
      fallback={
        <section className="cc-panel p-5">
          <p className="text-sm text-[var(--color-text-tertiary)]">Чета насрочените постове…</p>
        </section>
      }
    >
      <Zaredi akaunti={akaunti} />
    </Suspense>
  );
}
