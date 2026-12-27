/* ---------------------------------------------------------------------------
   Двигателят на чата: съобщение + състояние → готов отговор + ново състояние.

   Чиста функция: без мрежа, без часовник, без случайност. Затова един и същ
   код отговаря мигновено в браузъра и записва същия отговор на сървъра.
--------------------------------------------------------------------------- */

import { bezKontakti, izvadiKontakt } from "./kontakt";
import { vikaNi } from "./pokana";
import { pecheliPrediKontakta, podgotviPredi, type PrediKontakta } from "./predi-kontakta";
import { klasirai, podgotvi, SIGURNO, type Kandidat, type Podgotveno } from "./razpoznai";
import { dumi, skelet } from "./skelet";
import {
  KLUCH_KONTAKT,
  KLUCH_NERAZBRAN,
  NACHALO,
  type Baza,
  type Buton,
  type Gotov,
  type Namerenie,
  type Rezultat,
  type Sastoyanie,
  type Vhod,
} from "./tipove";

/** Повече от това не четем: никой истински въпрос не е по-дълъг. */
export const NAI_DALAG_TEKST = 600;
/** Телефонът обикновено е накрая на дългото съобщение, затова него го търсим в целия текст. */
export const NAI_DALAG_ZA_KONTAKT = 4000;
const NAI_MNOGO_BUTONI = 4;

export { edinVid, izvadiKontakt } from "./kontakt";

/**
 * Цялото съобщение ли е от едносложните признаци на това намерение: „ок“, „добре“, „ок супер“.
 * „Ок, после“ и „добре, недей“ не са съгласие, колкото и да са къси.
 */
function samoOtPriznaci(p: Podgotveno, tekst: string): boolean {
  return dumi(tekst).every((d) => p.priznaci.some((pr) => !pr.slab && pr.koreni.length === 1 && pr.koreni[0].s === d));
}

/* „Не, звъннете ми“, „не. пишете на ivan@firma.bg“, „не, искам оферта“: това „не“ отговаря на
   предишното, а след знака идва ново изречение. В скелета няма препинателни знаци, а „звъннете“ и
   „звънете“ са едно и също, затова без знака се чете „не ми звънете“ и „не искам оферта“.
   Гледа се суровият текст. Знак е и новият ред; наклонената черта не е: „не/звънете“ е отказ. */
const ZNACI = String.raw`,.;:!?…()\n–—-`;
const KRAY = String.raw`(?![\p{L}\d])`;
/** „Ами не, звъннете ми“. */
const UVOD = String.raw`(?:(?:ами|ама|абе|ami|ama|abe)[\s,]+)?`;
/** „Не, не ми звънете“: първото „не“ само подсилва второто. */
const NE_I_NE = new RegExp(String.raw`^(\s*)${UVOD}(?:не|ne)[^\S\n]*[${ZNACI}][\s${ZNACI}]*(?=(?:не|ne)${KRAY})`, "iu");
/**
 * „Не“ и знак в началото. Кратките „ми“, „ме“, „ни“, „се“, „ви“, „го“ не започват изречение:
 * „не, ми звънете“ е „не ми звънете“ с излишна запетая.
 */
const NE_SAMO = new RegExp(String.raw`^\s*${UVOD}(?:не|ne)[^\S\n]*[${ZNACI}](?![\s${ZNACI}]*(?:ми|ме|ни|се|ви|го|я|mi|me|ni|se|vi|go)${KRAY})[\s${ZNACI}]*`, "iu");
/** Покана веднага след „не“: важи и без намерение зад нея („не, звъннете на 0888…“). */
const POKANA = new RegExp(
  String.raw`^(?:(?:моля|по-добре|просто|направо|molya|po-dobre|prosto|napravo)[\s,]+)?(?:(?:ми|ме|ни|mi|me|ni)\s+)?(?:звънн?ете|звънни|пишете|пиши|обадете|обади|потърсете|потърси|търсете|наберете|набери|zv[auy]nn?ete|zv[auy]nni|pi(?:sh|6|s)ete|pi(?:sh|6|s)i|obadete|obadi|pot[auy]rsete|pot[auy]rsi|t[auy]rsete|naberete|naberi)${KRAY}`,
  "iu",
);
/** „Не, искам да ме търсите на 0888…“. Без „искам да“ отпред „търсите ме всеки ден“ е оплакване. */
const ISKA_DA = new RegExp(
  String.raw`^(?:искам|желая|може|iskam|jelaya|zhelaya|moje|mozhe)\s+(?:да|da)\s+(?:ми|ме|ни|mi|me|ni)\s+(?:търсите|потърсите|пишете|t[auy]rsite|pot[auy]rsite|pi(?:sh|6|s)ete)${KRAY}`,
  "iu",
);
/** „Не, интересува ме“ не е „не ме интересува“. */
const INTERESUVA = new RegExp(String.raw`^(?:интересува\s+(?:ме|ни)|interesuva\s+(?:me|ni))${KRAY}`, "iu");
/**
 * „Не, звънете ми не искам“, „не, обаждания не желая“: отричането е накрая, веднага след обаждането, без знак
 * помежду им. „Не, звъннете ми, имейли не искам“ не е такова. Гледа се в скелет.
 */
const OTREKA_NAKRAYA =
  /^(?:(?:da|mi|me|ni|se) )*(?:zv[auy]n(?:[ei]te|i)|zv[auy]nene|(?:po)?t[auy]rs[ei]te|pi6[ei]te|obad[ei]te|obajda(?:[yi]?te|ni(?:ya|a))|s[auy]ob6teni(?:ya|a))(?: (?:mi|me|ni|se))* (?:nede[yi](?:te)?|ne(?: (?:iskame?|jela(?:ya|ia|em)))?)(?: (?:molya|blagodarya))?$/;
const BEZ_ZNAK = /^[^,.;:!?…()\n–—]*[\s.!]*$/;
/** С някоя от тези думи началното „не“ се маха само ако и остатъкът е отказ: „не, звънете ми повече не искам“ остава цяло. */
const POVECHE_INFO = /(?:повече|pove(?:che|4e))\s+(?:информация|инфо|подробности|детайли|клиенти|informaci|info|podrobnosti|detaili|detayli|klienti)/giu;
const IMA_NE = new RegExp(String.raw`(?:^|[^\p{L}])(?:не|ne)${KRAY}`, "iu");
const DUMA_ZA_OTKAZ = /повече|никога|спрете|престан|изтри|залич|отпиш|pove(?:che|4e)|nikoga|sprete|prestan|iztri|zali(?:ch|4)|otpi(?:sh|6|s)/iu;

/**
 * „Не искам имейли, 0888…“: дава телефон и отказва само писмата. С имейл вместо телефон си е отказ,
 * а „не искам повече имейли“ казва, че вече му пишем, и също остава отказ.
 */
const BEZ_PISMA = /^(?:molya )?ne (?:iskame?|jela(?:ya|ia|em)) i?me[yi]li(?: molya)?$/;
const otkazvaSamoPismata = (kontakt: { telefon?: string; imeil?: string }, tekst: string): boolean =>
  !!kontakt.telefon && !kontakt.imeil && BEZ_PISMA.test(skelet(tekst));

/** Отговорът заедно с всичко, по което е решен. */
export interface Razbor {
  /** Точно това, което връща `otgovori`. */
  rezultat: Rezultat;
  /** По кой път е дошъл. Бутон с непознат ключ е „nerazbran“. */
  kak: "buton" | "kontakt" | "nerazbran" | "saglasie" | "namerenie";
  /** Цялото класиране; празно при бутон. */
  red: Kandidat[];
  /** Текстът, по който се е търсило: без контактите и без началното „не,“, ако то отговаря на предишното. */
  tekst: string;
  kontakt: { telefon?: string; imeil?: string } | null;
  /** Има контакт, но важи намерението (predKontakt), а не формата. */
  predi: boolean;
  /** Цялото съобщение е от едносложните признаци на победителя: „ок“, „да“. */
  chisto: boolean;
}

export function napraviDvigatel(baza: Baza) {
  const podgotveni = baza.namereniya.map(podgotvi);
  const poKluch = new Map<string, Podgotveno>(podgotveni.map((p) => [p.n.kluch, p]));
  // смята се чак при първото съобщение с телефон или имейл: повечето разговори стигат без него
  const prediKontakta = new Map<string, PrediKontakta | null>();
  function vazhiPredKontakta(p: Podgotveno, tekst: string): boolean {
    let predi = prediKontakta.get(p.n.kluch);
    if (predi === undefined) prediKontakta.set(p.n.kluch, (predi = podgotviPredi(p.n)));
    return !(p.n.predKontakt?.pokana && vikaNi(tekst)) && pecheliPrediKontakta(predi, tekst);
  }

  /**
   * Текстът, по който търсим намерение, и класирането му. Началното „не“ със знак се маха, ако след
   * него идва покана или изречение, което само има ясно намерение; „не, благодаря“ остава цяло.
   */
  function zaRazpoznavane(surov: string): { tekst: string; red: Kandidat[] } {
    const cyal = surov.replace(NE_I_NE, "$1");
    const nachaloto = NE_SAMO.exec(cyal);
    if (nachaloto) {
      const ostatak = cyal.slice(nachaloto[0].length);
      const red = klasirai(ostatak, podgotveni);
      const yasno = red.length > 0 && red[0].tochki >= SIGURNO && red[0].p.n.tezhest > 0;
      // „за повече информация“ не е „повече не“, стига в остатъка да няма друго „не“
      const zaOtkaz = DUMA_ZA_OTKAZ.test(IMA_NE.test(ostatak) ? cyal : cyal.replace(POVECHE_INFO, ""));
      const stava = zaOtkaz ? yasno && red[0].p.n.spri === true : yasno || POKANA.test(ostatak) || ISKA_DA.test(ostatak) || INTERESUVA.test(ostatak);
      const obarnato = BEZ_ZNAK.test(ostatak) && OTREKA_NAKRAYA.test(skelet(ostatak)) && klasirai(cyal, podgotveni)[0]?.p.n.spri === true;
      if (stava && !obarnato) return { tekst: ostatak, red };
    }
    return { tekst: cyal, red: klasirai(cyal, podgotveni) };
  }

  function nerazbran(s: Sastoyanie): Rezultat {
    const nerazbrani = s.nerazbrani + 1;
    const g: Gotov = nerazbrani >= 2 ? baza.nerazbranPak : baza.nerazbran;
    return {
      namerenie: KLUCH_NERAZBRAN,
      tekst: g.otgovor,
      butoni: g.butoni.slice(0, NAI_MNOGO_BUTONI),
      sastoyanie: { ...s, posledno: KLUCH_NERAZBRAN, nerazbrani },
      tochki: 0,
    };
  }

  function otNamerenie(p: Podgotveno, s: Sastoyanie, tochki: number, vtoro: Podgotveno | null, bransh: Sastoyanie["bransh"], otButon = false): Rezultat {
    const n = p.n;
    const pak = s.posledno === n.kluch && n.otgovorPak;
    let butoni: Buton[] = n.butoni;
    // втората тема от съобщението не се губи: става първи бутон
    if (vtoro && !butoni.some((b) => b.kam === vtoro.n.kluch)) {
      butoni = [{ tekst: vtoro.n.etiket, kam: vtoro.n.kluch }, ...butoni];
    }
    if (butoni.length > NAI_MNOGO_BUTONI) {
      // режем отзад, но главният бутон остава
      const glaven = butoni.find((b) => b.glaven);
      butoni = butoni.slice(0, NAI_MNOGO_BUTONI);
      if (glaven && !butoni.includes(glaven)) butoni[NAI_MNOGO_BUTONI - 1] = glaven;
    }
    return {
      namerenie: n.kluch,
      tekst: pak ? pak : n.otgovor,
      butoni,
      ...(n.deistvie ? { deistvie: n.deistvie } : {}),
      sastoyanie: {
        posledno: n.kluch,
        // „имам салон“, после „адвокат съм“: салонът не бива да стигне до записването
        bransh: n.bransh ?? bransh ?? (n.bezBransh && tochki >= SIGURNO ? null : s.bransh),
        nerazbrani: 0,
      },
      tochki,
      ...(n.bezForma ? { bezForma: true as const } : {}),
      ...(n.spri && (otButon || tochki >= SIGURNO) ? { spri: true as const } : {}),
    };
  }

  /** Бутоните на предишния отговор, за да знаем на какво казва „да“ човекът. */
  function predishniButoni(s: Sastoyanie): Buton[] {
    if (s.posledno === KLUCH_NERAZBRAN) return (s.nerazbrani >= 2 ? baza.nerazbranPak : baza.nerazbran).butoni;
    if (s.posledno === KLUCH_KONTAKT) return baza.ostavenKontakt.butoni;
    return (s.posledno ? poKluch.get(s.posledno)?.n.butoni : undefined) ?? [];
  }

  /**
   * „Да“ след отговор с главен бутон. Формата я отваряме направо, за календара даваме
   * отговора за записване. Никого не пренасочваме без клик; няма ли главен бутон, връща null.
   * Мекото съгласие („ок“, „добре“) само отваря формата, и то ако в съобщението няма нищо друго.
   */
  function sledSaglasie(s: Sastoyanie, n: Namerenie, chisto: boolean, predishni: Buton[]): Rezultat | null {
    const meko = n.saglasie === "forma";
    if (meko && !chisto) return null;
    const vid = predishni.find((b) => b.glaven)?.deistvie?.vid;
    if (vid === "forma") {
      return {
        namerenie: n.kluch,
        tekst: baza.ostavenKontakt.otgovor,
        butoni: baza.ostavenKontakt.butoni.slice(0, NAI_MNOGO_BUTONI),
        deistvie: { vid: "forma" },
        sastoyanie: { ...s, posledno: n.kluch, nerazbrani: 0 },
        tochki: 0,
      };
    }
    if (vid === "zapisvane" && !meko) {
      const zapisvane = podgotveni.find((p) => p.n.deistvie?.vid === "zapisvane");
      if (zapisvane) return otNamerenie(zapisvane, s, 0, null, null);
    }
    return null;
  }

  /** Отговорът и как се е стигнало до него. Обвивката (umen/) решава по това; `otgovori` връща само отговора. */
  function razbor(vhod: Vhod, s: Sastoyanie = NACHALO, opcii: { predishni?: Buton[] } = {}): Razbor {
    if ("kam" in vhod) {
      const p = poKluch.get(vhod.kam);
      return {
        rezultat: p ? otNamerenie(p, s, 0, null, null, true) : nerazbran(s),
        kak: p ? "buton" : "nerazbran",
        red: [],
        tekst: "",
        kontakt: null,
        predi: false,
        chisto: false,
      };
    }
    const kontakt = izvadiKontakt(vhod.tekst.slice(0, NAI_DALAG_ZA_KONTAKT));
    // номерът и имейлът не участват в разпознаването: „стоп 0888…“ е „стоп“
    const { tekst, red } = zaRazpoznavane((kontakt ? bezKontakti(vhod.tekst.slice(0, NAI_DALAG_ZA_KONTAKT)) : vhod.tekst).slice(0, NAI_DALAG_TEKST));

    // „не ми звънете на 0888…“ и „търся работа, тел. 0888…“: важи намерението, а не формата
    const sigurno = red.length > 0 && red[0].tochki >= SIGURNO ? red[0].p : null;
    const predi = kontakt && sigurno && vazhiPredKontakta(sigurno, tekst) && !otkazvaSamoPismata(kontakt, tekst) ? sigurno.n.predKontakt : undefined;
    const chisto = red.length > 0 && samoOtPriznaci(red[0].p, tekst);
    const izhod = (kak: Razbor["kak"], rezultat: Rezultat): Razbor => ({ rezultat, kak, red, tekst, kontakt, predi: predi !== undefined, chisto });
    if (kontakt && !predi) {
      return izhod("kontakt", {
        namerenie: KLUCH_KONTAKT,
        tekst: baza.ostavenKontakt.otgovor,
        butoni: baza.ostavenKontakt.butoni.slice(0, NAI_MNOGO_BUTONI),
        deistvie: { vid: "forma", ...kontakt },
        sastoyanie: { ...s, posledno: KLUCH_KONTAKT, nerazbrani: 0 },
        tochki: 0,
      });
    }

    if (red.length === 0) return izhod("nerazbran", nerazbran(s));
    const [parvi, ...drugi] = red;
    if (parvi.p.n.saglasie) {
      const sled = sledSaglasie(s, parvi.p.n, chisto, opcii.predishni ?? predishniButoni(s));
      if (sled) return izhod("saglasie", sled);
    }
    // втората тема: услуга или бранш, разпозната сигурно, различна от победителя
    const vtoro = drugi.find((k) => k.tochki >= SIGURNO && k.p.n.tezhest === 1)?.p ?? null;
    const bransh = red.find((k) => k.tochki >= SIGURNO && k.p.n.bransh)?.p.n.bransh ?? null;
    const otgovor = otNamerenie(parvi.p, s, parvi.tochki, vtoro, bransh);
    return izhod("namerenie", predi ? { ...otgovor, sKontakt: predi.izvestie } : otgovor);
  }

  const otgovori = (vhod: Vhod, s: Sastoyanie = NACHALO): Rezultat => razbor(vhod, s).rezultat;

  return {
    otgovori,
    razbor,
    pozdrav: baza.pozdrav,
    kluchove: [...poKluch.keys()],
    podgotveni,
    poKluch: poKluch as ReadonlyMap<string, Podgotveno>,
  };
}

export type Dvigatel = ReturnType<typeof napraviDvigatel>;
