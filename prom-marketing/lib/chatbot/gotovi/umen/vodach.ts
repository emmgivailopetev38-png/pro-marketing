/* Водачът „Кое е за мен?“: бранш → болка → обем → препоръка.
   Чиста функция от изборите: всяка стъпка е ключ („vodach:salon:telefon“), затова бутон от
   стар балон работи пак. Човекът може и да пише вместо да натиска (vodachOtTekst). */

import { branshOtZa, type DemoBransh } from "@/lib/site/priziv";
import type { Dvigatel } from "../dvigatel";
import { SIGURNO, type Kandidat } from "../razpoznai";
import { dumi, skelet } from "../skelet";
import type { Buton } from "../tipove";
import { CHAS, TELEFON } from "./butoni-kletki";
import { IMENA } from "./imena";
import { otAspektKluch, otVodachKluch, vodachKluch } from "./kluchove";
import type { Znaniya } from "./tipove";
import { DEMO_OBSHTO, DRUG_BRANSH, VODACH_DEMO } from "./vodach-danni";
import { zakachka } from "./zakachki";

export type VodachBolka = "telefon" | "saobshteniya" | "oferti" | "reklama";
export type VodachObem = "malko" | "sredno" | "mnogo";

export interface VodachIzbor {
  bransh?: string;
  bolka?: VodachBolka;
  obem?: VodachObem;
}

export interface VodachDanni {
  v1: { tekst: string; butoni: { tekst: string; bransh: string }[] };
  v2: { tekst: string; butoni: { tekst: string; bolka: VodachBolka }[] };
  v3: { tekst: string; butoni: { tekst: string; obem: VodachObem }[] };
  preporaka: Record<VodachBolka, { usluga: string; mnogo: string; malko: string }>;
  zaBransh: Record<string, string>;
}

export interface VodachStapka {
  tekst: string;
  butoni: Buton[];
  /** Ключът, който влиза в Sastoyanie.vodach, докато чакаме избор. */
  chaka?: string;
  bransh?: DemoBransh;
  tema?: string;
  kraina?: true;
}

const ima = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);

/** „advokati:demo“ има смисъл само ако клетката я има; иначе остава общото демо, ако и то е в базата. */
function demoto(bransh: string, z: Znaniya, yadro: Dvigatel): Buton[] {
  const b = ima(VODACH_DEMO, bransh) ? VODACH_DEMO[bransh] : DEMO_OBSHTO;
  if (!b.kam) return [b];
  const kletka = otAspektKluch(b.kam);
  const stava = kletka ? yadro.poKluch.has(kletka.tema) && z.aspekti[kletka.tema]?.[kletka.aspekt] !== undefined : yadro.poKluch.has(b.kam);
  if (stava) return [b];
  return yadro.poKluch.has(DEMO_OBSHTO.kam ?? "") ? [DEMO_OBSHTO] : [];
}

/** Следващият въпрос или препоръката. Непознат бранш връща на първия въпрос. */
export function vodachStapka(i: VodachIzbor, z: Znaniya, yadro: Dvigatel): VodachStapka {
  const { v1, v2, v3, preporaka, zaBransh } = z.vodach;
  const poznat = (b: string): boolean => ima(zaBransh, b) && (b === DRUG_BRANSH || yadro.poKluch.has(b));
  const { bransh, bolka, obem } = i;

  if (!bransh || !poznat(bransh)) {
    const butoni = v1.butoni.filter((b) => poznat(b.bransh)).map((b): Buton => ({ tekst: b.tekst, kam: vodachKluch({ bransh: b.bransh }) }));
    return { tekst: v1.tekst, butoni, chaka: vodachKluch({}) };
  }

  const demoBransh = branshOtZa(bransh);
  const zaDemo = demoBransh ? { bransh: demoBransh } : {};
  if (!bolka) {
    const butoni = v2.butoni.map((b): Buton => ({ tekst: b.tekst, kam: vodachKluch({ bransh, bolka: b.bolka }) }));
    return { tekst: v2.tekst, butoni, chaka: vodachKluch({ bransh }), ...zaDemo };
  }
  if (!obem) {
    const butoni = v3.butoni.map((b): Buton => ({ tekst: b.tekst, kam: vodachKluch({ bransh, bolka, obem: b.obem }) }));
    return { tekst: v3.tekst, butoni, chaka: vodachKluch({ bransh, bolka }), ...zaDemo };
  }

  const p = preporaka[bolka];
  const usluga = yadro.poKluch.get(p.usluga)?.n;
  return {
    // „още не ти трябва“ и веднага „заслужава си и…“ си противоречат: при „малко“ добавка няма
    tekst: obem === "malko" ? p.malko : [p.mnogo, zaBransh[bransh]].filter(Boolean).join(" "),
    butoni: [CHAS, ...demoto(bransh, z, yadro), ...(usluga ? [{ tekst: usluga.etiket, kam: usluga.kluch }] : []), TELEFON],
    ...zaDemo,
    ...(ima(z.temi, p.usluga) ? { tema: p.usluga } : {}),
    kraina: true,
  };
}

/* ── Написаният отговор ────────────────────────────────────────────────────── */

/** „Не ми трябва реклама“, „без чатбот“: не е избор. „Не вдигам телефона“ е. */
const NE_GO_ISKA = /(?:^| )(?:ne (?:(?:mi|ni|me|go|ya|se) )*(?:tr(?:ya|ia|a)bva|iska|jela|interesuva|zanimava)\w*|nyamame? nujda|bez|nito)(?: |$)/;
const DRUGO = /^(?:ne6to |v )?drug(?:o|oto|a|i|iya)?(?: (?:bran6|sfera|deynost|biznes|ne6to))?$/;
/** Въпрос, любезност или изход вместо дейност: „какво“, „защо питаш“, „назад“. */
const NE_E_DEYNOST = new Set(dumi("не няма нямам какво какъв каква какви как колко кога кой коя кое кои къде защо дали ли да ок и а но ти вие ме ми изход назад затвори затвориш стоп начало много малко"));
const NAI_MNOGO_ZA_DEYNOST = 3;
const IMAM = /^(?:(?:az|nie) )?(?:imame?|rabotya|rabotim|pravya|pravim|dar?ja|prodavame?|zanimavame? se)(?: |$)/;

/** „Отменете обаждането“, „отказ от обаждане“, „откажете“: не избира нищо. */
const OTMENYA = /(?:^| )(?:otmen|otkaz|otkaj)/;
/** Работата му е за оплакване или за нас, а не отговор на водача. */
const ZA_NAS = new Set(["klient-problem", "imam-chas", "kontakt"]);
/** „Имейл“, „вайбър“, „на кой номер да звънна“, „писах ви“: пита за нашия контакт. „Телефона“ и „пишат ми във viber“ са болка. */
const NASHIYAT_KONTAKT = /^(?:imeyla?|meyla?|email|viber|vayb[auy]r|whatsapp|[uv]atsap|nomer|adres|ofis)$|(?:^| )(?:vi|vas|na ko[iy] (?:nomer|telefon|imeyl)|da (?:vi )?(?:zv[auy]nna|zv[auy]na|pi6a))(?: |$)/;

function pitaZaNas(s: string, parvi: Kandidat | undefined): boolean {
  if (!parvi) return false;
  const { kluch } = parvi.p.n;
  return (parvi.tochki >= SIGURNO && ZA_NAS.has(kluch)) || (kluch === "telefon" && NASHIYAT_KONTAKT.test(s));
}

/** Кратка дума, която базата не познава („пералня“, „имам пералня“), е отговор на „с какво се занимаваш“. */
function eNepoznataDeynost(tekst: string, d: string[], z: Znaniya): boolean {
  if (tekst.includes("?") || zakachka(tekst, z.zakachki) !== null || d.some((x) => NE_E_DEYNOST.has(x)) || IMENA.has(d[0])) return false;
  return IMAM.test(d.join(" ")) ? d.length > 1 && d.length <= 2 * NAI_MNOGO_ZA_DEYNOST : d.length <= NAI_MNOGO_ZA_DEYNOST && d.every((x) => /^[a-z]{4,}$/.test(x));
}

function branshOtTekst(tekst: string, red: Kandidat[], z: Znaniya): string | null {
  const siguren = red.find((k) => k.tochki >= SIGURNO && ima(z.vodach.zaBransh, k.p.n.kluch));
  if (siguren) return siguren.p.n.kluch;
  if (!ima(z.vodach.zaBransh, DRUG_BRANSH)) return null;
  const d = dumi(tekst);
  if (DRUGO.test(d.join(" ")) || red.some((k) => k.p.n.kluch === "moyat-biznes")) return DRUG_BRANSH;
  return red.length === 0 && d.length > 0 && eNepoznataDeynost(tekst, d, z) ? DRUG_BRANSH : null;
}

/** Редът има значение: „клиентите звънят, а не вдигам“ е за телефона, а не за рекламата. */
const BOLKI_PO_DUMI: [VodachBolka, RegExp][] = [
  ["oferti", /(?:^| )(?:ofert|ofetr|kotirovk)/],
  ["telefon", /(?:^| )(?:telefon|obajdan|zv[auy]n|vdiga|propuskam?e? (?:klient|razgovor))/],
  ["saobshteniya", /(?:^| )(?:s[auy]ob6ten|4at|vayb[auy]r|viber|me[sc]en[dj]j?[auy]?r|instagram|imeyl|email|meyl|pi6at|otgovaryam|otgovori)/],
  ["reklama", /(?:^| )(?:reklam|(?:pove4e|novi|nyamame?|nyama|malko|lipsva\w*|privli4\w*|nami\w*|t[auy]rsya) (?:\w+ )?(?:klient|zapitvan|pora4k)|marketing)|^klienti(?:te)?$/],
  ["saobshteniya", /(?:^| )zapitvan/],
];

function bolkaOtTekst(s: string): VodachBolka | null {
  return BOLKI_PO_DUMI.find(([, r]) => r.test(s))?.[0] ?? null;
}

const CHISLA: Record<string, number> = {
  edin: 1, edna: 1, edno: 1, dva: 2, dve: 2, tri: 3, "4etiri": 4, pet: 5, "6est": 6, sedem: 7, osem: 8, devet: 9, deset: 10,
  petnayset: 15, petnadeset: 15, dvayset: 20, dvadeset: 20, triyset: 30, trideset: 30, petdeset: 50, sto: 100,
};
/** Оттук нагоре са „десетки на ден“; под едно на ден са „няколко на седмица“. */
const MNOGO_NA_DEN = 10;

function obemOtTekst(s: string): VodachObem | null {
  const d = s.split(" ");
  const chisla = d.flatMap((x) => (/^\d{1,4}$/.test(x) ? [Number(x)] : ima(CHISLA, x) ? [CHISLA[x]] : []));
  if (chisla.length > 0) {
    const period = /(?:^| )(?:sedmi|sedmic)/.test(s) ? 7 : /(?:^| )mese[c4]/.test(s) ? 30 : /(?:^| )godi/.test(s) ? 365 : 1;
    // „5 до 10“ е десет: гледа се горният край
    const naDen = Math.max(...chisla) / period;
    return naDen >= MNOGO_NA_DEN ? "mnogo" : naDen >= 1 ? "sredno" : "malko";
  }
  if (/(?:^| )nyama zna4eni/.test(s)) return "sredno";
  if (/(?:^| )ne ?(?:sa |e )?malko/.test(s)) return "mnogo";
  if (/(?:^| )(?:malko|malka|ryadko|slabo|po4ti|nikakvi|nyama|ne (?:\w+ )?mnogo)(?: |$)|(?:sedmica|mesec\w*)(?: |$)/.test(s)) return /(?:desetk|mnogo na)/.test(s) ? "sredno" : "malko";
  if (/(?:^| )(?:mnogo|desetk\w*|stotic\w*|dosta|postoyan+o|neprek[auy]snato|nonstop|ne smogvame?)(?: |$)/.test(s)) return "mnogo";
  if (/(?:^| )(?:nyakolko|sredno|vseki den|zavisi|razli4no|ne znam|normalno)(?: |$)/.test(s)) return "sredno";
  return null;
}

/** Повече думи значат, че човекът разказва или пита друго, а не отговаря за обема. */
const NAI_MNOGO_ZA_OBEM = 8;

/** Етикетът на бутон от чаканата стъпка, написан дословно. */
function otEtiket(s: string, i: VodachIzbor, z: Znaniya): string | null {
  const { v1, v2, v3 } = z.vodach;
  const e = (b: { tekst: string }): boolean => skelet(b.tekst) === s;
  if (!i.bransh) {
    const b = v1.butoni.find(e);
    return b ? vodachKluch({ bransh: b.bransh }) : null;
  }
  if (!i.bolka) {
    const b = v2.butoni.find(e);
    return b ? vodachKluch({ ...i, bolka: b.bolka }) : null;
  }
  const b = v3.butoni.find(e);
  return b ? vodachKluch({ ...i, obem: b.obem }) : null;
}

/** Написан отговор във водача → ключът на следващата стъпка или null (човекът пита друго). */
export function vodachOtTekst(tekst: string, chaka: string, red: Kandidat[], z: Znaniya): string | null {
  const i = otVodachKluch(chaka);
  const s = skelet(tekst);
  if (!i || i.obem || !s || z.vodach.v1.butoni.length === 0) return null;
  const { bransh, bolka } = i;
  const etiket = otEtiket(s, i, z);
  if (etiket) return etiket;

  // голото „офертите“ за ядрото е молба за оферта, но тук отговаря на „какво да оправим“
  if (bransh && !bolka && /^oferti(?:te)?$/.test(s)) return vodachKluch({ bransh, bolka: "oferti" });

  // въпрос („колко струва“), действие или отказ: отговаря ядрото, а водачът чака зад бутона „Към въпросите“
  const parvi = red[0];
  if (parvi && (parvi.p.n.tezhest === 3 || parvi.p.n.spri || parvi.p.n.bezForma || (parvi.p.n.tezhest === 2 && parvi.tochki >= SIGURNO))) return null;
  if (NE_GO_ISKA.test(s) || OTMENYA.test(s) || pitaZaNas(s, parvi)) return null;

  if (!bransh) {
    const b = branshOtTekst(tekst, red, z);
    return b ? vodachKluch({ bransh: b }) : null;
  }
  if (!bolka) {
    const b = bolkaOtTekst(s);
    return b ? vodachKluch({ bransh, bolka: b }) : null;
  }
  // „благодаря много“ е любезност
  if (parvi && parvi.p.n.tezhest === 0 && parvi.tochki >= SIGURNO) return null;
  const obem = s.split(" ").length <= NAI_MNOGO_ZA_OBEM ? obemOtTekst(s) : null;
  return obem ? vodachKluch({ bransh, bolka, obem }) : null;
}
