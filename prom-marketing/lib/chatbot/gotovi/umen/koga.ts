/* ---------------------------------------------------------------------------
   Удобното време от чата: „утре след 14“, „довечера“, „в петък сутринта“.
   Хваща се само при молба за връзка или когато съобщението е почти само време:
   „звънят ни вечер“ и „работите ли в петък“ не са удобно време.
--------------------------------------------------------------------------- */

import { skelet } from "../skelet";

export interface Koga {
  den?: "dnes" | "utre" | "pon" | "vt" | "sr" | "chet" | "pet";
  chast?: "sutrin" | "obed" | "sledobed" | "vecher";
  /** Час: „след 14“, „преди 11“. */
  sled?: number;
  predi?: number;
}

const DNI: [NonNullable<Koga["den"]>, RegExp][] = [
  ["dnes", /\bdnes\b/],
  ["utre", /\butre\b/],
  ["pon", /\bponedelnik[a-z]?\b/],
  ["vt", /\bvtornik[a-z]?\b/],
  ["sr", /\bsr(?:ya|ia)da(?:ta)?\b/],
  ["chet", /\b4etv[auy]?rt[auy]ka?\b/],
  ["pet", /\bpet[auy]ka?\b/],
];
const CHASTI: [NonNullable<Koga["chast"]>, RegExp][] = [
  ["sledobed", /\b(?:sledobed|sledobyad|sled ob(?:ed|yad|iad))a?\b/],
  ["sutrin", /\b(?:sutrin(?:ta)?|sutrenta|predi ob(?:ed|yad|iad))\b/],
  ["obed", /\bob(?:ed|yad|iad)a?\b/],
  ["vecher", /\b(?:ve4er(?:ta)?|prive4er|dove4era)\b/],
];
/* Молба за връзка или казване на свободно време. Формите „звънят“, „пишат“ не влизат. */
const MOLBA =
  /\b(?:zv[auy]n(?:ete|i|ite)|obad(?:ete|i|ite)|(?:po)?t[auy]rs(?:ete|i)|pi6(?:ete|i)|(?:da se )?4uem|4uyte|4uete|udobno|udoben|svoboden|svobodna|svobodni|moga|predpo4itam|sre6ta|sre6tata|konsultaci\w*|zapi6\w*|ugovorim)\b/;
const PALNEJ = new Set(
  ("a i e v vav vuv vyv na za po k kam okolo ot do sled predi mi me nas da moje mojete molya moga 6te sam sum bada ok okey dobre stava li " +
    "dnes utre tazi tozi 4as 4asa h chas nqkade nyakade naj nay ili pak samo neka").split(" "),
);

const chas = (n: number, chast?: Koga["chast"]) => (n < 12 && (chast === "sledobed" || chast === "vecher" || n < 8) ? n + 12 : n);
/* „след 14 дни“ не е час. */
const NE_SLED_CHISLO = "(?! (?:dn|sedmic|mesec|godin|minut|den\\b|4oveka|du6i))";

export function izvadiKoga(tekst: string): Koga | null {
  const chist = tekst.replace(/(^|\D)(\d{1,2})[:.h]\d{2}(?!\d)/g, "$1$2").replace(/\S+@\S+/g, " ").replace(/\+?\d[\d ()-]{6,}\d/g, " ");
  const vsichko = skelet(chist);
  const chasti = chist
    .split(/[.,;!?\n]|\s(?:а|но|ама|a|no)\s/)
    .map(skelet)
    .filter((s) => s && !/\bne (?:mi |me |ni )?(?:zv[auy]n|obad|t[auy]rs|pi6|moga\b|sam\b|sum\b)/.test(s))
    .map((s) => s.replace(/\bne [a-z0-9]+/g, " "));
  const s = chasti.join(" ");
  const k: Koga = {};
  for (const [den, izraz] of DNI) if (izraz.test(s)) { k.den = den; break; }
  for (const [chast, izraz] of CHASTI) if (izraz.test(s)) { k.chast = chast; break; }
  if (/\bdove4era\b/.test(s)) k.den = "dnes";
  if (!k.den && /\btazi (?:sutrin|ve4er)\b/.test(s)) k.den = "dnes";
  const ot = new RegExp(`\\bot (\\d{1,2}) do (\\d{1,2})\\b${NE_SLED_CHISLO}`).exec(s);
  const sled = new RegExp(`\\bsled (\\d{1,2})\\b${NE_SLED_CHISLO}`).exec(s) ?? ot;
  const predi = new RegExp(`\\bpredi (\\d{1,2})\\b${NE_SLED_CHISLO}`).exec(s);
  if (sled && +sled[1] <= 23) k.sled = chas(+sled[1], k.chast);
  if (predi && +predi[1] <= 23) k.predi = chas(+predi[1], k.chast);
  else if (ot && +ot[2] <= 23) k.predi = chas(+ot[2], k.chast);
  if (!Object.keys(k).length) return null;
  if (MOLBA.test(vsichko)) return k;
  let ostatak = s;
  for (const [, izraz] of [...DNI, ...CHASTI]) ostatak = ostatak.replace(new RegExp(izraz.source, "g"), " ");
  return ostatak.split(" ").every((w) => !w || /^\d{1,2}$/.test(w) || PALNEJ.has(w)) ? k : null;
}

const DEN_TEKST = { dnes: "днес", utre: "утре", pon: "понеделник", vt: "вторник", sr: "сряда", chet: "четвъртък", pet: "петък" } as const;
const CHAST_TEKST = { sutrin: "сутринта", obed: "на обяд", sledobed: "следобед", vecher: "вечерта" } as const;

/** До 40 знака: „утре след 14:00“. */
export function kogaTekst(k: Koga): string {
  const sglobi = (sChast: boolean) => {
    const vecher = sChast && k.den === "dnes" && k.chast === "vecher";
    return [
      vecher ? "довечера" : k.den && DEN_TEKST[k.den],
      !vecher && sChast && k.chast && CHAST_TEKST[k.chast],
      k.sled !== undefined && `след ${k.sled}:00`,
      k.predi !== undefined && `преди ${k.predi}:00`,
    ].filter(Boolean).join(" ");
  };
  const t = sglobi(true);
  return t.length <= 40 ? t : sglobi(false);
}

export function chistoKoga(v: unknown): string | null {
  if (typeof v !== "string" || v.length > 40) return null;
  const k = izvadiKoga(v);
  return k && kogaTekst(k) === v ? v : null;
}
