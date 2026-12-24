/** Подреждането на сглобения договор за екрана (24.12.2026). Чисти правила. */
import type { GotovBlok } from "@/lib/dogovori/tipove";

export type Tochka = Extract<GotovBlok, { vid: "tochka" }>;
export type ZaEkrana = Exclude<GotovBlok, Tochka> | { vid: "spisak"; tochki: Tochka[] };

/** Поредните точки стават един списък, за да ги брои екранният четец. */
export function zaEkrana(blokove: readonly GotovBlok[]): ZaEkrana[] {
  const r: ZaEkrana[] = [];
  for (const b of blokove) {
    if (b.vid !== "tochka") {
      r.push(b);
      continue;
    }
    const p = r.at(-1);
    if (p?.vid === "spisak") p.tochki.push(b);
    else r.push({ vid: "spisak", tochki: [b] });
  }
  return r;
}

/**
 * „Важното накратко“ на потребителския договор: характеристиките, крайната цена, срокът и
 * прекратяването. По чл. 49, ал. 2 ЗЗП стоят непосредствено до бутона за подпис. Това е първото
 * подзаглавие преди чл. 1, без самото заглавие. Няма ли го: празно.
 */
export function vazhnotoNakratko(blokove: readonly GotovBlok[]): GotovBlok[] {
  const predi = blokove.slice(0, Math.max(0, blokove.findIndex((b) => b.vid === "chlen")));
  const i = predi.findIndex((b) => b.vid === "zaglavie" && b.nivo === 2);
  if (i < 0) return [];
  const ost = predi.slice(i + 1);
  const kray = ost.findIndex((b) => b.vid !== "tochka" && b.vid !== "abzac");
  return kray < 0 ? ost : ost.slice(0, kray);
}
