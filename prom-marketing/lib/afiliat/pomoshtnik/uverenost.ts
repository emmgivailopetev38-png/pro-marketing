/* Кога познатата тема не стига за уверен отговор.

   Разпознаването (razpoznai.ts) казва дали признакът го има в съобщението. Дългият въпрос обаче
   носи и други думи: „евтини гуми за колата“ не е автосервиз, „мой клиент пак ми писа“ не е
   „писна ми“. Тук се преценява колко от въпроса обяснява темата. Малко ли е, помощникът пита
   „За това ли питаш?“, вместо да отговори уверено на друг въпрос.

   Второто мнение е от podobie.ts: ако речникът на познатата тема е далеч от думите във въпроса,
   помощникът също пита.

   Мерено на 332 нови изречения (27.12.2026), само с промяната тук, без нови признаци: уверено
   грешните падат от 15 на 7, верните направо стават от 219 на 228. */

import { razdeli, sila, SIGURNO, type Izrechenie, type Kandidat, type Podgotveno } from "@/lib/chatbot/gotovi/razpoznai";
import { razlika } from "@/lib/chatbot/gotovi/skelet";
import type { Podobie } from "./podobie";

type Priznaci = Podgotveno["priznaci"];
type Koren = Priznaci[number]["koreni"][number];

/** Фраза с дребна грешка до толкова точки („писа ми“ за „писна ми“) не доказва темата в дълъг въпрос. */
const SLABA_FRAZA = 3.7;
/** Точна фраза от две думи. */
const CYALA_FRAZA = 2.5;
/** Една-единствена дума („гуми“, „демо“) е под толкова точки. */
const EDNA_DUMA = 1.3;
/** От толкова думи нагоре въпросът казва повече от признака, по който го познахме. */
const DALAG_VAPROS = 8;
const DALAG_ZA_DVE_DUMI = 6;
/** В дума от толкова букви една грешка не прави друга дума („prisystvam“). */
const DALGA_DUMA = 9;
/** Под тази част от смисъла темата не обяснява въпроса. */
const MALKA_CHAST = 0.2;
/** Над толкова точки темата има дълга фраза или няколко признака: тя отговаря и в по-разхвърлян въпрос. */
const SILNA_TEMA = 3.1;
/** Толкова пъти повече от смисъла обяснява друга тема, за да мине отпред. Браншът обикновено е само обстановката. */
const PO_PALNO = 1.5;
const PO_PALNO_BRANSH = 2;
/** Общи думи („не ме пуска“, „на мое име“): толкова малко смисъл, а останалото във въпроса е много. */
const PRAZNI: { smisal: number; ostatak: number }[] = [
  { smisal: 4, ostatak: 12 },
  { smisal: 5, ostatak: 18 },
];
/** При шепа теми никоя дума не е рядка: проверките по смисъл нямат на какво да стъпят. */
const DOSTATACHNO_TEMI = 50;
/** Познатата тема е далеч от речника на въпроса (podobie.ts): част от най-близката, поне толкова други пред нея. */
const DALECH = { chast: 0.6, myasto: 2, tochki: 4.6, dumi: 5, smisal: 0.55 };
/** Темата, която е само поздрав. */
const POZDRAV = "zdravei";
/** По началото на думата „продажба“ и „продажбите“ са едно. */
const KOREN = 5;
const NAI_KASA_DUMA = 3;

const prilicha = (k: Koren, duma: string, prosteno: number): boolean => razlika(k.s, k.nachalo ? duma.slice(0, k.s.length) : duma, prosteno) <= prosteno;

export function napraviUverenost(podgotveni: Podgotveno[], podobie: (tokeni: string[]) => Podobie) {
  const dostatachno = podgotveni.length >= DOSTATACHNO_TEMI;
  /** В колко теми се среща думата: „клиент“ не казва нищо, непознатата дума казва най-много. */
  const vKolko = new Map<string, number>();
  for (const p of podgotveni) {
    for (const d of new Set(p.priznaci.flatMap((x) => x.koreni.map((k) => k.s.slice(0, KOREN))))) vKolko.set(d, (vKolko.get(d) ?? 0) + 1);
  }
  const tezhi = (d: string): number => Math.log(podgotveni.length / (vKolko.get(d.slice(0, KOREN)) ?? 1));

  const namereni = (k: Kandidat, izr: Izrechenie) =>
    k.p.priznaci
      .filter((pr) => !pr.slab)
      .map((pr) => ({ koreni: pr.koreni, tochki: sila(pr, izr, false) }))
      .filter((x) => x.tochki > 0);

  /** Познахме ли въпроса само по една дума от име на бранш или по фраза, която съвпада с грешка. */
  function poDrebno(k: Kandidat, izr: Izrechenie, imaGi: ReturnType<typeof namereni>): boolean {
    const n = izr.tokeni.length;
    const nai = imaGi.reduce<(typeof imaGi)[number] | null>((a, b) => (a && a.tochki >= b.tochki ? a : b), null);
    if (!nai || n < DALAG_ZA_DVE_DUMI) return false;
    if (nai.koreni.length === 1) return n >= DALAG_VAPROS && k.p.n.tezhest === 1 && k.tochki < EDNA_DUMA;
    if (imaGi.length > 2 || nai.tochki >= SLABA_FRAZA || n < (nai.koreni.length === 2 ? DALAG_ZA_DVE_DUMI : DALAG_VAPROS)) return false;
    // „й“ на латиница и грешка в дълга дума не правят от една дума друга
    return !nai.koreni.every((x) => izr.tokeni.some((d) => prilicha(x, d, x.s.length >= DALGA_DUMA ? 1 : 0.5)));
  }

  /**
   * Смисълът на въпроса според темата: колко е в признаците, по които я познахме, колко остава извън тях
   * и каква част е обясненото от думите с тежест (0 до 1).
   */
  function smisal(izr: Izrechenie, imaGi: ReturnType<typeof namereni>): { obyasneno: number; ostatak: number; chast: number } {
    const koreni = imaGi.flatMap((x) => x.koreni);
    let obyasneno = 0;
    let ostatak = 0;
    let kasi = 0;
    for (const d of izr.tokeni) {
      if (koreni.some((k) => prilicha(k, d, k.s.length > 4 ? 1 : 0))) obyasneno += tezhi(d);
      else {
        ostatak += tezhi(d);
        if (d.length < NAI_KASA_DUMA) kasi += tezhi(d);
      }
    }
    const vsichko = obyasneno + ostatak - kasi;
    return { obyasneno, ostatak, chast: vsichko > 0 ? obyasneno / vsichko : 1 };
  }

  /** Стига ли познатото за уверен отговор. Любезностите и „извън програмата“ не се проверяват. */
  function uveren(k: Kandidat, izr: Izrechenie, blizo: Podobie): boolean {
    if (k.p.n.tezhest === 0) return true;
    const imaGi = namereni(k, izr);
    const m = smisal(izr, imaGi);
    if (dostatachno && k.tochki < DALECH.tochki && izr.tokeni.length >= DALECH.dumi && m.chast < DALECH.smisal) {
      const { chast, myasto } = blizo.na(k.p.n.kluch);
      if (chast < DALECH.chast && myasto >= DALECH.myasto) return false;
    }
    if (izr.tokeni.length < DALAG_ZA_DVE_DUMI) return true;
    if (dostatachno && imaGi.length <= 2 && PRAZNI.some((x) => m.obyasneno < x.smisal && m.ostatak > x.ostatak)) return false;
    return !poDrebno(k, izr, imaGi) && (k.tochki > SILNA_TEMA || m.chast >= MALKA_CHAST);
  }

  /**
   * „Къде да си пиша ибана“: „къде да пиша“ носи повече точки, но въпросът е за ибана. Обяснява ли друга
   * сигурна тема много повече от смисъла, отпред минава тя.
   */
  function poPalna(red: Kandidat[], izr: Izrechenie, blizo: Podobie): Kandidat[] {
    if (red.length < 2 || red[0].p.n.tezhest === 0) return red;
    const na = (k: Kandidat): number => smisal(izr, namereni(k, izr)).obyasneno;
    const parva = na(red[0]);
    let nai: Kandidat | null = null;
    let naiMnogo = 0;
    for (const k of red.slice(1)) {
      if (k.tochki < SIGURNO || k.p.n.tezhest === 0) continue;
      // по-тежката е минала назад нарочно („имам познат с хотел, става ли“ пита за бранша)
      if (k.p.n.tezhest > red[0].p.n.tezhest) continue;
      const bransh = k.p.n.tezhest === 1 && red[0].p.n.tezhest > 1;
      if (bransh && izr.tokeni.length < DALAG_ZA_DVE_DUMI) continue;
      const n = na(k);
      if (n > naiMnogo && n > parva * (bransh ? PO_PALNO_BRANSH : PO_PALNO) && blizo.na(k.p.n.kluch).chast > blizo.na(red[0].p.n.kluch).chast) [nai, naiMnogo] = [k, n];
    }
    return nai ? [nai, ...red.filter((x) => x !== nai)] : red;
  }

  /**
   * Подредените теми и може ли първата да отговори уверено. Победи ли тема, познала въпроса по дребно,
   * а друга го познава по цяла фраза, отпред минава другата.
   */
  function preceni(podredeni: Kandidat[], tekst: string): { red: Kandidat[]; uveren: boolean } {
    if (podredeni.length === 0 || podredeni[0].tochki < SIGURNO) return { red: podredeni, uveren: false };
    const izr = razdeli(tekst);
    const blizo = podobie(izr.tokeni);
    const red = poPalna(podredeni, izr, blizo);
    // по-тежка тема, минала назад нарочно, вече е решила спора в полза на първата
    const narochno = red.some((k) => k.tochki >= SIGURNO && k.p.n.tezhest > red[0].p.n.tezhest);
    if (narochno || uveren(red[0], izr, blizo)) return { red, uveren: true };
    // поздравът в началото („добро утро, искам да пробвам“) не е отговор на въпроса след него
    const zdrava = red.find((k) => k.p.n.kluch !== POZDRAV && k.tochki >= CYALA_FRAZA && uveren(k, izr, blizo));
    return zdrava ? { red: [zdrava, ...red.filter((x) => x !== zdrava)], uveren: true } : { red, uveren: false };
  }

  return { preceni };
}
