/* Второ мрежесто сито пред слоевете, след закона (zakon.ts): думи, с които човек си тръгва, а нито ядрото,
   нито намекът ги познава. Хванатото получава дословно ядрото: без предложения, без водач, без търсене.
   Грешка тук струва само един по-общ отговор. Влязат ли думите в namek.ts, този файл отпада. */

import { dumi, razlika, skelet } from "../skelet";

const SAOB = "(?:s[auy]ob6teni|obajdani|zv[auy]nene|pisma|imeyli|spam)";
const SI_TRAGVA = new RegExp(
  `(?:^| )(?:${[
    `(?:bez|nikakvi) (?:pove4e )?${SAOB}[a-z]*`,
    "n(?:ya|ia|a|q)mame? interes",
    "ne proyavyavame? interes",
    "otkazvame?",
    "otkaj(?:i|ete)",
    "(?:izklu4|izklyu4|octran|izvad)[a-z]* (?:me|ni)",
    "zabravena?",
    "zabranyava[a-z]*",
    "(?:dosajda|tormozi)(?:6|te)",
    "omr[auy]zna[a-z]*",
    "umori(?:h|hme) se",
    "prikl(?:yu|iu|u)4i(?:h|hme)",
    "kray na razgovora",
    "zareje?(?:te|i)? (?:me|ni)",
    "mani(?:te)? (?:me|ni|se)",
    "otka4[a-z]* se",
    "kzp",
    "ni (?:mi|me) (?:zv[auy]n|pi6|t[auy]rs)[a-z]*",
    "ne(?:mi|me)?pi6(?:ete|i|ite)",
    "go avay",
    "go away",
    "enough",
  ].join("|")})(?= |$)|(?:^| )(?:kray|dostat[auy]4no|dosta|basta|nikoe 4ao)$`,
);

/** „cпpeтe“: латински букви с вид на български, вмъкнати между българските. */
const DVOYNICI: Record<string, string> = { a: "а", b: "в", c: "с", e: "е", h: "н", k: "к", m: "м", o: "о", p: "р", t: "т", x: "х", y: "у" };
const SMESENA = /[а-я][a-z]|[a-z][а-я]/i;
const bezDvoynici = (tekst: string): string =>
  tekst.toLowerCase().split(/\s+/).map((d) => (SMESENA.test(d) ? d.replace(/[a-z]/g, (b) => DVOYNICI[b] ?? b) : d)).join(" ");

/** „Спрете“ и сродните: сгрешени с една буква пак са отказ. */
const OSNOVI = ["sprete", "prestanete", "prestani", "ostavete", "iztriyte", "otpi6ete"];

export function siTragva(tekst: string): boolean {
  const chist = bezDvoynici(tekst);
  // точно написаните ги е прочел законът: „спрете рекламата ми“ не е тръгване
  const skrita = chist !== tekst.toLowerCase().split(/\s+/).join(" ");
  const sgreshena = (d: string, o: string): boolean => {
    if (Math.abs(o.length - d.length) > 1) return false;
    const r = razlika(o, d, 1);
    return r <= 1 && (r > 0 || skrita);
  };
  return SI_TRAGVA.test(skelet(chist)) || dumi(chist).some((d) => OSNOVI.some((o) => sgreshena(d, o)));
}
