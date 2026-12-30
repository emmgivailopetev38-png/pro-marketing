/* Общото за продълженията: какво знае правилото за разговора и какво може да върне. */

import type { Blok, Buton, Kontekst, Otgovor, Sastoyanie } from "./tipove";

export interface Razgovor {
  /** Въпросът в скелет. */
  s: string;
  /** Същото без „а“, „ами“, „добре“ отпред: по него се познават кратките продължения. */
  c: string;
  dumi: number;
  /** Последната истинска тема и групата ѝ; null в началото. */
  L: string | null;
  grupa: string | null;
  /** Темата, която въпросът сам по себе си познава сигурно. */
  sigurna: string | null;
  /** Всички сигурни теми от въпроса. */
  sigurni: string[];
  st: Sastoyanie;
  k: Kontekst;
  imaTema: (kluch: string) => boolean;
  /** Отговорът на тема, както излиза при натиснат бутон. */
  otg: (kluch: string) => Otgovor | null;
  etiket: (kluch: string) => string;
}

/**
 * Или отваряме тема (`nachisto`: пълния ѝ отговор, `kato`: все едно последната тема е била тази),
 * или казваме нещо свое; `tema` е темата, при която оставаме.
 */
export type Hod = { kam: string; uvod?: string; vapros?: string; bransh?: string; nachisto?: true; kato?: string } | { otg: Otgovor; tema: string };
export type Pravilo = (v: Razgovor) => Hod | null;

/** „А после“, „ами добре, кога“: без думите, които само свързват. */
export const yadro = (s: string): string => s.replace(/^(?:(?:a|ami|ama|i|e|ok|okey|dobre|togava|hm|da be) )+/, "").replace(/^(?:a|ami|ama|i|ok|dobre)$/, "");

/** Бутоните към други теми, без главен: главният би станал „да“ на друг въпрос. */
export const kamove = (otg: Otgovor | null, n = 3): Buton[] => (otg?.butoni ?? []).filter((b) => b.kam).slice(0, n).map((b) => ({ tekst: b.tekst, kam: b.kam }));

export const gotoviyat = (otg: Otgovor | null): Extract<Blok, { vid: "gotov" }> | null => {
  const b = otg?.blokove.find((x) => x.vid === "gotov");
  return b?.vid === "gotov" ? b : null;
};

/** „Честито!“ само по себе си не казва нищо: взимаме и следващото изречение. */
const NAI_KASO_IZRECHENIE = 25;

/** Началото на отговора: първото изречение, а ако то само въвежда списък или карта, и тях. */
export function nakratko(otg: Otgovor | null): Blok[] | null {
  const i = otg?.blokove.findIndex((x) => x.vid === "tekst") ?? -1;
  const b = otg?.blokove[i];
  if (!otg || b?.vid !== "tekst") return null;
  const izrecheniya = (b.tekst.match(/[^\n]+?(?:[.!?:]+“?(?=\s+[\p{Lu}„]|\s*$)|$|(?=\n))\s*/gu) ?? [b.tekst]).map((x) => x.trim());
  let tekst = izrecheniya[0];
  for (let j = 1; j < izrecheniya.length && tekst.length < NAI_KASO_IZRECHENIE; j++) tekst += ` ${izrecheniya[j]}`;
  const sled = otg.blokove[i + 1];
  return tekst.endsWith(":") && sled ? [{ vid: "tekst", tekst }, sled] : [{ vid: "tekst", tekst }];
}

/** Името на темата в изречение; кавичките вътре в него отпадат. */
export const vKavichki = (etiket: string): string => `„${etiket.replace(/[„“]/g, "")}“`;

export const SA_REDE = ["sa-poznat", "sa-poznat-sreshta", "sa-sled-da-prezentacia", "sa-pokana-sreshta", "sa-sled-razgovor", "sa-sled-video", "sa-napomnyane"];
export const POST_REDE = ["post-obazhdania", "post-oferti", "post-marketing"];
export const eSaob = (x: string | null): boolean => !!x && (x === "saobshtenia" || x.startsWith("sa-"));
export const ePost = (x: string | null): boolean => !!x && (x === "postove" || x.startsWith("post-"));
export const eBransh = (x: string | null): boolean => !!x && x.startsWith("bransh-");
export const eProdukt = (x: string | null): boolean => !!x && x.startsWith("pr-");
export const eVazrazhenie = (x: string | null): boolean => !!x && x.startsWith("kp-");
export const CENI_NA_KLIENTA = ["klient-pita-cena", "kp-kolko-struva", "ceni", "kp-skapo"];
