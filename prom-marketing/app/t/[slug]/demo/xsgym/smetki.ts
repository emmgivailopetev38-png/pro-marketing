import { DNI, KLIPOVE, MIN_ODOBRENIE, MIN_PREDADEN, RAZGOVOR, SEDMICA, type KlipId, type KogaVika, type Razgovor, type Sabitie, type Tema, type Ton } from "./danni";

/* Всичко се смята от SEDMICA (+ какво сте пратили, одобрили и настроили в демото). */

export const min = (chas: string) => {
  const [h, m] = chas.split(":").map(Number);
  return h * 60 + m;
};

/** Залата е затворена: след 23:00 и преди 06:30. */
export const zatvoreno = (chas: string) => min(chas) >= min("23:00") || min(chas) < min("06:30");

/** Отива ли въпросът при Вас: персоналните и непознатите винаги, цените по избор. */
export function predava(tema: Tema, koga: KogaVika, nepoznat = false): boolean {
  if (nepoznat || tema === "trenior" || tema === "drugo") return true;
  return tema === "cena" && koga === "cena";
}

export type Sastoyanie = { prateni: KlipId[]; odobreno: boolean; koga: KogaVika };

/** Отчетът в понеделник, 11.01, за седмицата 04–10.01. */
export function otchet(s: Sastoyanie) {
  const reels = SEDMICA.filter((x): x is Extract<Sabitie, { tip: "reel" }> => x.tip === "reel" && s.odobreno && s.prateni.includes(x.klip));
  const vaprosi = SEDMICA.filter((x): x is Extract<Sabitie, { tip: "vapros" }> => x.tip === "vapros");
  const predadeni = vaprosi.filter((q) => predava(q.tema, s.koga, q.nepoznat)).length;
  return {
    reels: reels.length,
    vidyali: reels.reduce((a, r) => a + r.vidyali, 0),
    vaprosi: vaprosi.length,
    sam: vaprosi.length - predadeni,
    predadeni,
    proba: vaprosi.filter((q) => q.proba).length,
    nosht: vaprosi.filter((q) => zatvoreno(q.chas)).length,
    nauchi: vaprosi.filter((q) => q.nepoznat).length,
    minuti: (reels.length ? MIN_ODOBRENIE : 0) + predadeni * MIN_PREDADEN,
  };
}

export type StatusKlip = "chaka" | "gotvi" | "gotov" | "odobren";

/** Календарът на седмицата: по ден, с рийла от клипа (ако има). */
export function kalendar(prateni: KlipId[], gotovi: KlipId[], odobreno: boolean) {
  return DNI.map((ime, den) => {
    const k = KLIPOVE.find((x) => x.den === den);
    if (!k) return { den, ime, klip: null, status: null };
    const status: StatusKlip = !prateni.includes(k.id) ? "chaka" : !gotovi.includes(k.id) ? "gotvi" : odobreno ? "odobren" : "gotov";
    return { den, ime, klip: k, status };
  });
}

/** Отговаря ли асистентът сам на разговора, или го предава на Вас. */
export const razgovorPredava = (r: Razgovor, koga: KogaVika) => Boolean(r.predava) && predava(r.tema, koga);

/** Броячите на екрана с асистента, за започнатите разговори. */
export function broyachi(zapochnati: number, koga: KogaVika) {
  const r = RAZGOVOR.slice(0, zapochnati);
  const predadeni = r.filter((x) => razgovorPredava(x, koga) || Boolean(x.nepoznat)).length;
  return {
    sam: r.length - predadeni,
    predadeni,
    proba: r.filter((x) => x.tema === "proba").length,
  };
}

export type Red = { conv: number; koi: "klient" | "ai" | "vie"; t: string; predadeno?: boolean };

const tekstNa = (t: string | Record<Ton, string>, ton: Ton, otgovor: string) => (typeof t === "string" ? t : t[ton]).replace("{otgovor}", otgovor);

/** Всички редове на екрана с асистента, един след друг. „vie“ е картата за Вас (там демото чака отговора Ви). */
export function redove(koga: KogaVika, ton: Ton, otgovor: string): Red[] {
  const r: Red[] = [];
  RAZGOVOR.forEach((c, conv) => {
    const pred = razgovorPredava(c, koga);
    for (const x of c.repliki) {
      if (pred && x.koi === "ai") continue;
      r.push({ conv, koi: x.koi, t: tekstNa(x.t, ton, otgovor) });
    }
    if (pred && c.predava) r.push({ conv, koi: "ai", t: c.predava[ton], predadeno: true });
    if (c.nepoznat) {
      r.push({ conv, koi: "vie", t: c.repliki[0].t as string });
      r.push({ conv, koi: "ai", t: tekstNa(c.nepoznat, ton, otgovor) });
    }
  });
  return r;
}

/** Колко разговора са започнати, когато са показани n реда. */
export const zapochnati = (r: Red[], n: number) => (n <= 0 ? 0 : r[Math.min(n, r.length) - 1].conv + 1);

/** Колко разговора са с показан отговор (или са стигнали до картата за Вас), когато са показани n реда. */
export function otgovoreni(r: Red[], n: number) {
  let k = 0;
  while (k < RAZGOVOR.length) {
    const red = r.map((x, i) => ({ x, i })).filter(({ x }) => x.conv === k);
    const kraen = red.find(({ x }) => x.koi === "vie") ?? red[red.length - 1];
    if (!kraen || kraen.i >= n) break;
    k++;
  }
  return k;
}
