/* ---------------------------------------------------------------------------
   Тема × аспект: „гласов агент“, после „а колко струва“ е въпрос за цената на
   гласовия агент, а „колко струва логото“ не е.

     R1  темата и аспектът са в едно съобщение
     R2  темата е от разговора, в съобщението е само аспектът
     R3  аспектът е от разговора, в съобщението е само новата тема („а за хотел?“)
     R4  болка на бранш, която услугата решава („в салона губим обаждания“)

   При съмнение правилата мълчат и важи общият отговор на ядрото. Темата в състоянието
   я пише и старее викащият (sledvashto); null тук не значи, че темата се забравя.
--------------------------------------------------------------------------- */

import { PRIZIV, type DemoBransh } from "@/lib/site/priziv";
import type { Dvigatel } from "../dvigatel";
import { razdeli, sila, SIGURNO, type Izrechenie, type Kandidat, type Podgotveno, type Priznak } from "../razpoznai";
import { dumi, razlika } from "../skelet";
import type { Aspekt, Buton, Sastoyanie } from "../tipove";
import { NAI_TEMA_NA } from "./sastoyanie";
import type { Tema } from "./temi";
import type { Znaniya } from "./tipove";

/** Готов отговор за една тема и един аспект (или за бранш и услуга). */
export interface Kletka {
  otgovor: string;
  /** Без тях бутоните са по подразбиране (butoniZaKletka). */
  butoni?: Buton[];
}

/**
 * Помощни думи в скелетна форма, които не сменят темата („а“, „за“, „него“).
 * „Не“, „изобщо“ и „общо“ нарочно ги няма: „какви са цените изобщо“ пита за всичко.
 */
export const POMOSHTNI: ReadonlySet<string> = new Set(
  dumi(
    "а ами ама абе и е са ли да за на в във с със от до по при ще ми ни ме се си го я " +
      "това онова то той тя те него нея тях му й тук там така такова такъв такава такива този тази тоя тая един една едно " +
      "ви вас пак още все всъщност значи само точно горе долу приблизително примерно около средно ориентировъчно " +
      "какво какъв каква какви как колко кога моля кажи кажете питам попитам искам бих искал искала знам разбера " +
      "може мога става имате имаш има имали видя покажи покажете дай дайте трябва нужно направите пуснете ако ок добре здравей здравейте здрасти привет благодаря мерси " +
      "въпрос въпросът въпроса система системата нещо нещото услуга услугата месец година",
  ),
);

/* ── Доуточнението ─────────────────────────────────────────────────────────── */

const DO_DOUTOCHNENIE = 5;
const UVOD = new Set(dumi("а ами ама абе и"));
const ZA = "za";
const AKO = "ako";
/** С някоя от тях съобщението е нов въпрос или нова молба, а не „същото, но за…“. */
const NOV_VAPROS = new Set(
  dumi(
    "какво какъв каква какви как колко кога кой коя кое кои къде защо дали ли не нямам няма без ти аз ние " +
      "правите правиш прави имате имаш има може можете можеш работи работите работят струва трябва искам искаме търся " +
      "знам мисля разбирам покажи покажете кажи кажете дай дайте звъннете обадете пишете жалост съжаление момента сега после",
  ),
);
/** Стават само след „ако“: „а ако имам хотел“ доуточнява, „а имам хотел“ разказва. */
const SAMO_SLED_AKO = new Set(dumi("имам имаме съм сме"));

/** „А за хотел?“, „ами сайт?“, „за салон“: същият въпрос за друго нещо. */
export function eDoutochnenie(tekst: string): boolean {
  const d = dumi(tekst);
  if (d.length === 0 || d.length > DO_DOUTOCHNENIE) return false;
  const ot = d.findIndex((x) => !UVOD.has(x));
  if (ot < 0) return false;
  if (ot === 0 && d[0] !== ZA) return false;
  const ostatak = d.slice(ot);
  if (ostatak.length === 1 && ostatak[0] === ZA) return false;
  const sledAko = ostatak[0] === AKO;
  return !ostatak.some((x) => NOV_VAPROS.has(x) || (!sledAko && SAMO_SLED_AKO.has(x)));
}

/* ── Думите на съобщението ─────────────────────────────────────────────────── */

type Koren = Priznak["koreni"][number];

/** Дума от признака, точно или с една дребна грешка при думите от пет букви нагоре. */
function eDumata(k: Koren, duma: string): boolean {
  if (k.nachalo ? duma.startsWith(k.s) : duma === k.s) return true;
  if (k.tochno || k.s.length < 5 || k.s[0] !== duma[0]) return false;
  return razlika(k.s, k.nachalo ? duma.slice(0, k.s.length) : duma, 1) <= 1;
}

/** Множественото с „ви“ пита за всички услуги: „какви са ви цените“. */
const VSICHKI = /^(?:ceni(?:te)?|cenorazpis\w*|tarif(?:i|ite|ata)|srokove(?:te)?)$/;
const VI = "vi";

/** Носи ли съобщението само въпроса на победителя, без нищо ново извън него. */
export function samoPomoshtni(tekst: string, pobeditel: Podgotveno): boolean {
  return samoTeziDumi(dumi(tekst), pobeditel);
}

function samoTeziDumi(d: string[], pobeditel: Podgotveno): boolean {
  if (d.length === 0) return false;
  if (d.includes(VI) && d.some((x) => VSICHKI.test(x))) return false;
  const koreni = pobeditel.priznaci.flatMap((p) => p.koreni);
  return d.every((x) => POMOSHTNI.has(x) || koreni.some((k) => eDumata(k, x)));
}

/** Местата на думите от признака в съобщението; празно, ако той не участва в него. */
function mesta(pr: Priznak, izr: Izrechenie): number[] {
  if (sila(pr, izr, false) === 0) return [];
  const m: number[] = [];
  for (const k of pr.koreni) {
    const i = izr.tokeni.findIndex((t, j) => !m.includes(j) && eDumata(k, t));
    if (i >= 0) m.push(i);
  }
  return m.sort((a, b) => a - b);
}

/** „Не искам чатбот и …“, „нямам нужда от …“, „без …“ точно пред темата. */
const OTKAZVA_YA = /(?:^| )(?:ne (?:(?:mi|ni|me|ya|go) )?(?:iska|jela|tr(?:ya|ia|a)bva|interesuva|polzva)\w*|nyamame? nujda|otkazva\w*|bez|nito)(?: (?!da )[a-z0-9]+){0,2} $/;
/** След тях започва това, което човекът иска: „не ми трябва чатбот а сайт“. */
const OBRAT = new Set(dumi("а но ами само"));

function eOtrechena(p: Podgotveno, izr: Izrechenie): boolean {
  return p.priznaci.some((pr) => {
    const parvo = mesta(pr, izr)[0];
    if (parvo === undefined) return false;
    let ot = parvo;
    while (ot > 0 && izr.nomer[ot - 1] === izr.nomer[parvo] && !OBRAT.has(izr.tokeni[ot - 1])) ot--;
    const predi = izr.tokeni.slice(ot, parvo);
    return predi.length > 0 && OTKAZVA_YA.test(`${predi.join(" ")} `);
  });
}

/* ── Темите в класирането ──────────────────────────────────────────────────── */

const siguren = (k: Kandidat): boolean => k.tochki >= SIGURNO;
const ima = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);

const RED_VID: Record<Tema["vid"], number> = { usluga: 0, stapka: 2, bransh: 3 };
/** Общите услуги отстъпват на конкретната: „гласов AI агент“ е гласовият агент. */
const OBSHTI = new Set(["ai-agenti", "avtomatizacii"]);

/** „Работи ли с моя сайт“: сайтът тук е чуждата система, а не наша услуга. */
function samoVaprosatYa(tema: Podgotveno, vapros: Podgotveno, izr: Izrechenie): boolean {
  const zaeti = new Set(vapros.priznaci.filter((p) => p.koreni.length > 1).flatMap((p) => mesta(p, izr)));
  if (zaeti.size === 0) return false;
  const bez = (_: unknown, i: number): boolean => !zaeti.has(i);
  const ostatak: Izrechenie = { tokeni: izr.tokeni.filter(bez), nomer: izr.nomer.filter(bez) };
  return !tema.priznaci.some((p) => !p.slab && sila(p, ostatak, false) >= SIGURNO);
}

/** Темата от разговора, ако още важи. */
function temaOtRazgovora(s: Sastoyanie, temi: Record<string, Tema>): string | null {
  return s.tema && ima(temi, s.tema) && (s.temaNa ?? 0) <= NAI_TEMA_NA ? s.tema : null;
}

/** „Колко струва агентът“ след „гласов агент“ не е въпрос за AI агенти изобщо. */
const AGENTAT = /^agent(?:a|at|yt|ut)?$/;
const S_AGENT = new Set(["glasov-agent", "chat-agent"]);
const EY_AY = /(?:^| )(?:ai|ey ay)(?: |$)/;

/* ── Правилата ─────────────────────────────────────────────────────────────── */

/**
 * R1–R3. Гледа се само сигурен победител. `kletka: null` значи „знаем за какво питат, но нямаме
 * отделен отговор“: показва се ядрото, а темата и аспектът се запомнят.
 */
export function reshiAspekt(
  v: { red: Kandidat[]; s: Sastoyanie; tekst: string },
  z: Pick<Znaniya, "temi" | "aspektOt" | "aspekti">,
): { tema: string; aspekt: Aspekt; kletka: Kletka | null } | null {
  const parvi = v.red[0];
  if (!parvi || !siguren(parvi)) return null;
  const kluch = parvi.p.n.kluch;
  const drugi = v.red.slice(1).filter(siguren);
  const stara = temaOtRazgovora(v.s, z.temi);
  const izhod = (tema: string, aspekt: Aspekt) => ({ tema, aspekt, kletka: (ima(z.aspekti, tema) && z.aspekti[tema][aspekt]) || null });

  if (!ima(z.aspektOt, kluch)) {
    // R3: само новата тема, а въпросът е от предишното съобщение
    if (!ima(z.temi, kluch) || !v.s.aspekt || drugi.some((k) => ima(z.aspektOt, k.p.n.kluch))) return null;
    return eDoutochnenie(v.tekst) ? izhod(kluch, v.s.aspekt) : null;
  }

  const aspekt = z.aspektOt[kluch];
  const izr = razdeli(v.tekst);
  const d = izr.tokeni;
  const zaAgenta = stara !== null && S_AGENT.has(stara) && !EY_AY.test(d.join(" ")) && d.some((x) => AGENTAT.test(x));
  const vazhni = drugi.filter((k) => {
    if (k.p.n.tezhest < 1) return false;
    if (zaAgenta && k.p.n.kluch === "ai-agenti") return false;
    return !(aspekt === "integracii" && ima(z.temi, k.p.n.kluch) && samoVaprosatYa(k.p, parvi.p, izr));
  });

  // R1: темата е в същото съобщение
  const temi = vazhni.filter((k) => ima(z.temi, k.p.n.kluch));
  if (temi.length > 0) {
    const red = (k: Kandidat): number => (k.p.n.kluch === stara ? -0.5 : 0) + (OBSHTI.has(k.p.n.kluch) ? 1 : 0) + RED_VID[z.temi[k.p.n.kluch].vid];
    // сортирането пази реда на класирането при равни
    const nai = temi.filter((k) => !eOtrechena(k.p, izr)).sort((a, b) => red(a) - red(b))[0];
    return nai ? izhod(nai.p.n.kluch, aspekt) : null;
  }

  // R2: само въпросът, а темата е от разговора. „Искам демо“ след „демо“ няма какво да уточни.
  if (stara === null || stara === kluch || vazhni.length > 0) return null;
  return samoTeziDumi(zaAgenta ? d.filter((x) => !AGENTAT.test(x)) : d, parvi.p) ? izhod(stara, aspekt) : null;
}

/** R4. Услугата и браншът са в едно съобщение, който и да е пръв; без въпрос за цена, срок и т.н. */
export function reshiBolka(
  v: { red: Kandidat[] },
  z: Pick<Znaniya, "temi" | "aspektOt" | "bolki">,
): { bransh: DemoBransh; usluga: string; kletka: Kletka } | null {
  const red = v.red.filter(siguren);
  if (red.length < 2 || red[0] !== v.red[0] || red.some((k) => ima(z.aspektOt, k.p.n.kluch))) return null;
  const vid = (k: Kandidat): Tema["vid"] | null => (ima(z.temi, k.p.n.kluch) ? z.temi[k.p.n.kluch].vid : null);
  if (vid(red[0]) !== "usluga" && vid(red[0]) !== "bransh") return null;
  const usluga = red.find((k) => vid(k) === "usluga")?.p.n.kluch;
  const bransh = red.find((k) => k.p.n.bransh)?.p.n.bransh;
  if (!usluga || !bransh) return null;
  const kletki = z.bolki[bransh];
  return kletki && ima(kletki, usluga) ? { bransh, usluga, kletka: kletki[usluga] } : null;
}

/* ── Бутоните ──────────────────────────────────────────────────────────────── */

const CHAS: Buton = { tekst: PRIZIV.butonKas, deistvie: { vid: "zapisvane" }, glaven: true };
const TELEFON: Buton = { tekst: "Остави телефон", deistvie: { vid: "forma" } };

/** Общото намерение на клетката: „ceni“ за „glasov-agent:cena“, браншът за клетка от `bolki`. */
function obshtoto(tema: string, k: Kletka, yadro: Dvigatel, z: Znaniya): string | null {
  const kletki = ima(z.aspekti, tema) ? z.aspekti[tema] : {};
  const aspekt = (Object.keys(kletki) as Aspekt[]).find((a) => kletki[a] === k);
  if (aspekt) return Object.keys(z.aspektOt).find((n) => z.aspektOt[n] === aspekt && yadro.poKluch.has(n)) ?? null;
  const bransh = (Object.keys(z.bolki) as DemoBransh[]).find((b) => z.bolki[b]?.[tema] === k);
  return (bransh && yadro.podgotveni.find((p) => p.n.bransh === bransh)?.n.kluch) ?? null;
}

/** Бутоните на клетката или тези по подразбиране: час, темата, общият въпрос, телефон. */
export function butoniZaKletka(tema: string, k: Kletka, yadro: Dvigatel, z: Znaniya): Buton[] {
  if (k.butoni) return k.butoni;
  const kam = [...new Set([tema, obshtoto(tema, k, yadro, z)])].flatMap((kluch): Buton[] => {
    const p = kluch ? yadro.poKluch.get(kluch) : undefined;
    return p ? [{ tekst: p.n.etiket, kam: p.n.kluch }] : [];
  });
  return [CHAS, ...kam, TELEFON];
}
