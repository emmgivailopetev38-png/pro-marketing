import { Suspense, cache } from "react";
import { zarediFuniyata } from "@/lib/uebinar/prisastvie";
import { UebinarFunia } from "./UebinarFunia";

/**
 * Кратката лента на уебинара за /ekip/prodazhbi и /ekip/ekipat (30.11.2026, „мега бърз“):
 * страницата пуска четенето в началото (preloadUebinarFunia), успоредно със своите данни,
 * но не го чака — заглавието, срещите и хората се виждат веднага, а фунията (най-дългото
 * четене там) се дорисува в Suspense, щом е готова. Грешка → лентата я няма.
 */
const zaredi = cache(() => zarediFuniyata().catch(() => null));

export function preloadUebinarFunia(): void {
  void zaredi();
}

export function UebinarFuniaLenta() {
  return (
    <Suspense fallback={null}>
      <Inner />
    </Suspense>
  );
}

async function Inner() {
  const f = await zaredi();
  return f ? <UebinarFunia f={f} kratka /> : null;
}
