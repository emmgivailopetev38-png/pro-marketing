import { Suspense, cache } from "react";
import { zarediFuniyata } from "@/lib/uebinar/prisastvie";
import { IZDANIYA, activeZvaneneEdition } from "@/lib/uebinar/izdaniya";
import { UebinarFunia } from "./UebinarFunia";
import { ZvaneneSledUebinaraBlok } from "./ZvaneneSledUebinaraBlok";

/**
 * Кратката лента на уебинара за /ekip/prodazhbi и /ekip/ekipat (30.11.2026, „мега бърз“):
 * страницата пуска четенето в началото (preloadUebinarFunia), успоредно със своите данни,
 * но не го чака — заглавието, срещите и хората се виждат веднага, а фунията (най-дългото
 * четене там) се дорисува в Suspense, щом е готова. Грешка → лентата я няма.
 */
// 04.12.2026: по етикета на изданието (`?u=`; без него — последното минало). cache пази
// едно четене на издание за заявката — блокът „📞 Звънене след уебинара“ ползва същото.
export const zarediFuniyataZa = cache((label?: string) =>
  zarediFuniyata(new Date(), IZDANIYA.find((i) => i.label === label) ?? activeZvaneneEdition()).catch(() => null)
);

export function preloadUebinarFunia(label?: string): void {
  void zarediFuniyataZa(label);
}

export function UebinarFuniaLenta({ label }: { label?: string } = {}) {
  return (
    <Suspense fallback={null}>
      <Inner label={label} />
    </Suspense>
  );
}

/** „📞 Звънене след уебинара“ от същото (кеширано) четене на фунията — в Suspense, за да не бави страницата. */
export function ZvaneneSledUebinaraLenta({ label }: { label: string }) {
  return (
    <Suspense fallback={null}>
      <ZvaneneInner label={label} />
    </Suspense>
  );
}

async function ZvaneneInner({ label }: { label: string }) {
  const f = await zarediFuniyataZa(label);
  return f ? <ZvaneneSledUebinaraBlok label={f.label} grupi={f.sastoyanie === "sled" ? f.grupi : null} /> : null;
}

async function Inner({ label }: { label?: string }) {
  const f = await zarediFuniyataZa(label);
  return f ? <UebinarFunia f={f} kratka /> : null;
}
