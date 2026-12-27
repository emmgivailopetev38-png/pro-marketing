/* Име и канал, казани в чата. Удобното време е в koga.ts и се изнася оттук. */

import { skelet } from "../skelet";
import type { Kanal } from "../tipove";
import { IMENA } from "./imena";

export { izvadiKoga, kogaTekst, chistoKoga, type Koga } from "./koga";

const DUMA = /\p{L}+(?:-\p{L}+)*/gu;
const GLAGOL = new Set(["съм", "sum", "sam", "sym"]);
/* Поздрави и пълнеж в началото на изречението, преди самото представяне. */
const POZDRAV = new Set(
  "здравей здравейте здрасти привет хей добър добро добри ден утро вечер аз ами а и е та да ей zdravey zdraveite zdraveyte zdrasti privet hi hello dobar den az ami".split(" "),
);
const FAMILIYA = /^\p{L}{2,}(?:ов|ова|ев|ева|ски|ска|ин|ина|ич|ov|ova|ev|eva|ski|ska|in|ina)$/u;

/** Латиницата пише „Maria“, „Nikolai“, „Sergei“. */
function eIme(duma: string): boolean {
  return duma.split("-").every((chast) => {
    const s = skelet(chast);
    return IMENA.has(s) || IMENA.has(s.replace(/ia$/, "iya").replace(/([ae])i$/, "$1y"));
  });
}

const golyama = (duma: string) =>
  duma.split("-").map((c) => c.charAt(0).toUpperCase() + c.slice(1).toLowerCase()).join("-");

function sreshtiIme(d: string[]): string | null {
  const s = (i: number) => (d[i] === undefined ? "" : skelet(d[i]));
  // „казвам се X“, „името ми е X“, „викат ми X“
  for (let i = 0; i < d.length; i++) {
    let x = -1;
    if (s(i) === "kazvam") x = s(i + 1) === "se" ? i + 2 : s(i - 1) === "se" ? i + 1 : -1;
    else if (s(i) === "imeto" && s(i + 1) === "mi" && s(i + 2) === "e") x = i + 3;
    else if (s(i) === "vikat" && s(i + 1) === "mi") x = i + 2;
    if (x < 0 || d[x] === undefined) continue;
    const otricanie = d.slice(0, i).some((w) => skelet(w) === "ne");
    return !otricanie && eIme(d[x]) ? d[x] : null;
  }
  let n = 0;
  while (n < d.length && POZDRAV.has(d[n])) n++;
  const r = d.slice(n);
  if (!r.length) return null;
  // „съм X“: само в началото, за да не хване „доволен съм, Иван ми каза“
  if (GLAGOL.has(r[0])) return r[1] && eIme(r[1]) ? r[1] : null;
  if (s(n) === "tuk" && s(n + 1) === "e") return r[2] && r.length <= 4 && eIme(r[2]) ? r[2] : null;
  if (!eIme(r[0])) return null;
  let j = 1;
  if (r[j] && FAMILIYA.test(r[j])) j++;
  if (r[j] === "тук" || r[j] === "tuk") return r.length === j + 1 ? r[0] : null;
  if (!r[j] || !GLAGOL.has(r[j])) return null;
  // „Иван съм чувал“ не е представяне
  return /(?:л|ла|ло|ли|l|la|lo|li)$/u.test(r[j + 1] ?? "") ? null : r[0];
}

/** Само име от IMENA, до 60 знака. */
export function izvadiIme(tekst: string): string | null {
  for (const chast of tekst.split(/[.,;:!?\n()"„“]|\s[-–—]\s/)) {
    const d = (chast.match(DUMA) ?? []).map((w) => w.toLowerCase());
    const ime = d.length ? sreshtiIme(d) : null;
    if (ime) return ime.length <= 60 ? golyama(ime) : null;
  }
  return null;
}

/* Каналът. Всичко е върху скелета: „във вайбър“ и „vav viber“ са едно. */
const KANALI: [Kanal, string][] = [
  ["viber", "(?:vay?bar|vib[ae]r|vaib[ae]r)a?"],
  ["whatsapp", "(?:u[ao]cap|[vw]h?[ao]cap|[vw]ocap)a?"],
  ["imeil", "(?:imey?la?|imail|email|e mail|mey?la?|mail|ime[ij]l)"],
  ["obazhdane", "telefona?"],
];
const PREDLOG = "(?:v|vav|vuv|vyv|na|po|prez)";
/* Молба към нас. „Клиентите пишат във вайбър“ и „искам бот във вайбър“ не са молба. */
const MOLBA =
  /\b(?:pi6(?:ete|i|ite)|napi6(?:ete|i)|prat(?:ete|i|ite)|izprat(?:ete|i|ite)|zv[auy]n(?:ete|i)|obad(?:ete|i|ite)|(?:po)?t[auy]rs(?:ete|i)|svarjete|predpo4itam|udobno|po dobre|neka|moje|mojete)\b/;
const PALNEJ = new Set(
  "a i e mi me da moje mojete molya po dobre pak samo za na v vav vuv vyv prez udobno naj nay predpo4itam neka ok okey okei dobre stava tam li 6te bade".split(" "),
);

/** null и при отричане в същото просто изречение („не ми пишете във вайбър“). */
export function izvadiKanal(tekst: string): Kanal | null {
  const iz = tekst.split(/[.,;!?\n]|\s(?:а|но|ама)\s/);
  for (const chast of iz) {
    const s = skelet(chast);
    if (!s || /\b(?:ne|nedey(?:te)?|nito|bez)\b/.test(s)) continue;
    let nai: { kanal: Kanal; kade: number } | null = null;
    for (const [kanal, dum] of KANALI) {
      const m = new RegExp(`\\b${PREDLOG} ${dum}\\b`).exec(s);
      if (!m) continue;
      const ostatak = s.replace(m[0], " ").split(" ").filter((w) => w && !PALNEJ.has(w));
      if ((ostatak.length === 0 || MOLBA.test(s)) && (!nai || m.index < nai.kade)) nai = { kanal, kade: m.index };
    }
    if (nai) return nai.kanal;
  }
  return null;
}

/* Четенето от паметта на браузъра: приема само това, което горните функции биха върнали. */
export function chistoIme(v: unknown): string | null {
  return typeof v === "string" && v.length <= 60 && /^\p{L}+(?:-\p{L}+)*$/u.test(v) && golyama(v) === v && eIme(v) ? v : null;
}

export function chistoKanal(v: unknown): Kanal | null {
  return KANALI.some(([k]) => k === v) ? (v as Kanal) : null;
}
