/* „Колко струва и за колко време“: два кратки отговора в един. Рязането е в dve.ts, тук се решава
   дали всяка част е въпрос, който познаваме, и се сглобява отговорът. */

import type { Dvigatel, Razbor } from "../dvigatel";
import { SIGURNO } from "../razpoznai";
import type { Aspekt, Buton, Sastoyanie } from "../tipove";
import { CHAS, TELEFON } from "./butoni-kletki";
import { chasti, imaOtricanie, kratko, sglobi } from "./dve";
import { aspektKluch, dveKluch, otAspektKluch, otDveKluch } from "./kluchove";
import { reshiAspekt, reshiBolka } from "./kontekst";
import { zaYadroto } from "./sastoyanie";
import type { Znaniya } from "./tipove";
import { zakon } from "./zakon";

const ima = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);

/** С тях човек пише за проблем или работа, а не пита за услуга: два отговора наведнъж са неуместни. */
const NE_SE_SABIRA = new Set(["obida", "en", "rabota", "klient-problem", "haknat", "predlozhenie", "partnyorstvo"]);

interface Chast {
  kluch: string;
  /** Ключът на ядрото, по който е познат въпросът. */
  obshto: string;
  otgovor: string;
  tema?: string;
  aspekt?: Aspekt;
}

export interface Dve {
  kluch: string;
  tekst: string;
  butoni: Buton[];
  tema?: string;
  aspekt?: Aspekt;
}

/** Надписът към пълния отговор: по въпроса („Колко струва?“), а при еднакъв въпрос по темата. */
function nadpis(kluch: string, drug: string, yadro: Dvigatel, z: Znaniya): string {
  const a = otAspektKluch(kluch);
  if (!a) return yadro.poKluch.get(kluch)?.n.etiket ?? "";
  const obshto = Object.keys(z.aspektOt).find((k) => z.aspektOt[k] === a.aspekt);
  const poTema = otAspektKluch(drug)?.aspekt === a.aspekt || obshto === undefined || obshto === drug;
  return yadro.poKluch.get(poTema ? a.tema : obshto)?.n.etiket ?? "";
}

/** Час, двата пълни отговора и третата тема или телефон. */
export function butoniZaDve(a: string, b: string, yadro: Dvigatel, z: Znaniya, treti?: string): Buton[] {
  const kam = [
    { tekst: nadpis(a, b, yadro, z), kam: a },
    { tekst: nadpis(b, a, yadro, z), kam: b },
    ...(treti ? [{ tekst: nadpis(treti, a, yadro, z), kam: treti }] : []),
  ].filter((x, i, vsichki) => x.tekst !== "" && vsichki.findIndex((y) => y.tekst === x.tekst) === i);
  return [CHAS, ...kam, ...(kam.length < 3 ? [TELEFON] : [])];
}

/** Бутоните по ключа „a+b“ или null. */
export function butoniNaDve(kluch: string, yadro: Dvigatel, z: Znaniya): Buton[] | null {
  const d = otDveKluch(kluch);
  return d && butoniZaDve(d[0], d[1], yadro, z);
}

function razpoznaty(r: Razbor, s: Sastoyanie, yadro: Dvigatel, z: Znaniya): Chast[] | null {
  const izhod: Chast[] = [];
  // темата от едната част важи за следващата: „чатбот. колко струва и за колко време“
  let sega = s;
  for (const tekst of chasti(r.tekst)) {
    const c = yadro.razbor({ tekst }, zaYadroto(s));
    const n = c.red[0]?.p.n;
    if (!n || zakon(c) !== null || c.red[0].tochki < SIGURNO || (n.tezhest !== 1 && n.tezhest !== 2) || n.deistvie || NE_SE_SABIRA.has(n.kluch)) return null;
    const a = reshiAspekt({ red: c.red, s: sega, tekst: c.tekst }, z);
    const tema = a?.tema ?? (ima(z.temi, n.kluch) ? n.kluch : undefined);
    const aspekt = a?.aspekt ?? (ima(z.aspektOt, n.kluch) ? z.aspektOt[n.kluch] : undefined);
    izhod.push({
      kluch: a?.kletka ? aspektKluch(a.tema, a.aspekt) : n.kluch,
      obshto: n.kluch,
      otgovor: a?.kletka ? a.kletka.otgovor : n.otgovor,
      ...(tema ? { tema } : {}),
      ...(aspekt ? { aspekt } : {}),
    });
    if (tema) sega = { ...sega, tema, temaNa: undefined };
  }
  return izhod;
}

/** Двата отговора в едно или null: тогава съобщението се чете като един въпрос. `y` е ключът на ядрото. */
export function reshiDve(r: Razbor, s: Sastoyanie, y: string, yadro: Dvigatel, z: Znaniya): Dve | null {
  if (imaOtricanie(r.tekst) || chasti(r.tekst).length < 2) return null;
  const vsichki = razpoznaty(r, s, yadro, z);
  if (!vsichki) return null;
  // темата, за която пита друга част, не е отделен въпрос
  const vaprosi = vsichki
    .filter((c) => !vsichki.some((d) => d !== c && d.kluch.startsWith(`${c.kluch}:`)))
    .filter((c, i, red) => red.findIndex((d) => d.kluch === c.kluch) === i);
  if (vaprosi.length < 2) return null;

  // двете заедно вече имат точен отговор: „колко струва, за сайт питам“, „салон и чатбот“
  if (vaprosi.length === 2) {
    if (vaprosi.some((c) => !c.kluch.includes(":") && !c.tema) && reshiAspekt({ red: r.red, s, tekst: r.tekst }, z)?.kletka && vaprosi.some((c) => c.tema === c.kluch)) return null;
    const bolka = reshiBolka({ red: r.red }, z);
    if (bolka && vaprosi.some((c) => c.kluch === bolka.usluga)) return null;
  }

  // отговорът на ядрото винаги е сред двата
  const glaven = vaprosi.findIndex((c) => c.obshto === y);
  if (glaven < 0) return null;
  const [a, b] = glaven < 2 ? vaprosi : [vaprosi[0], vaprosi[glaven]];
  // „хотел и спа център“ е едно представяне
  if ([a, b].every((c) => c.tema === c.kluch && z.temi[c.kluch].vid === "bransh")) return null;
  const [x, w] = [kratko(a.otgovor), kratko(b.otgovor)];
  const tekst = x && w ? sglobi(x, w) : null;
  const kluch = dveKluch(a.kluch, b.kluch);
  if (!tekst || kluch === a.kluch) return null;
  const treti = vaprosi.find((c) => c !== a && c !== b)?.kluch;
  const tema = b.tema ?? a.tema;
  const aspekt = b.aspekt ?? a.aspekt;
  return { kluch, tekst, butoni: butoniZaDve(a.kluch, b.kluch, yadro, z, treti), ...(tema ? { tema } : {}), ...(aspekt ? { aspekt } : {}) };
}
