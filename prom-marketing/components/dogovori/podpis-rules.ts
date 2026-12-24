/** Проверката на формата за подпис в браузъра (24.12.2026). Последната дума е на сървъра. */
import { lipsvashtiSaglasia } from "@/lib/dogovori/sglobi-rules";
import { KACHESTVO_IZBOR, sashtotoIme } from "@/lib/dogovori/kachestvo-rules";
import type { GotovoSaglasie } from "@/lib/dogovori/tipove";

export interface PodpisDanni {
  ime: string;
  dlazhnost: string;
  saglasia: Record<string, boolean>;
  kachestvo?: { vid: string; data?: string } | null;
}

/** Пита се само когато подписва друг човек, а не вписаният в договора. */
export const iskaKachestvo = (ime: string, a: { organizacia: boolean; vpisan: string }) => a.organizacia && imaDveImena(ime) && !!a.vpisan && !sashtotoIme(ime, a.vpisan);
const imaDveImena = (s: string) => s.trim().length >= 5 && /\p{L}.*\s.*\p{L}/u.test(s.trim());
export { KACHESTVO_IZBOR };

/** ключ на поле → какво да се оправи; отметките са с ключа си. */
export function greshkiPodpis(d: PodpisDanni, a: { organizacia: boolean; vpisan?: string; saglasia: readonly GotovoSaglasie[] }): Record<string, string> {
  const g: Record<string, string> = {};
  if (!imaDveImena(d.ime)) g.ime = "Впишете име и фамилия";
  if (a.organizacia && !d.dlazhnost.trim()) g.dlazhnost = "Впишете длъжността си";
  if (iskaKachestvo(d.ime, { organizacia: a.organizacia, vpisan: a.vpisan ?? "" })) {
    const k = d.kachestvo;
    if (!k?.vid) g.kachestvo = "Изберете в какво качество подписвате";
    else if (k.vid === "drugo") g.kachestvo = "Договорът се подписва от законен представител или от пълномощник. Свържете се с нас.";
    else if (k.vid === "palnomoshtnik" && !k.data) g.kachestvo = "Впишете датата на пълномощното";
  }
  for (const s of lipsvashtiSaglasia(a.saglasia, d.saglasia)) g[s.klyuch] = "Отбележете, за да продължите";
  return g;
}

export const chistKodVhod = (s: string) => s.replace(/\D/g, "").slice(0, 6);
