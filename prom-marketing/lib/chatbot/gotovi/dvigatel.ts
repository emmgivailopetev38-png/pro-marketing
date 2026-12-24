/* ---------------------------------------------------------------------------
   Двигателят на чата: съобщение + състояние → готов отговор + ново състояние.

   Чиста функция: без мрежа, без часовник, без случайност. Затова един и същ
   код отговаря мигновено в браузъра и записва същия отговор на сървъра.
--------------------------------------------------------------------------- */

import { IVAILO_KONTAKT, SAIT_TEL } from "@/lib/site/kontakt";
import { klasirai, podgotvi, SIGURNO, type Podgotveno } from "./razpoznai";
import { dumi } from "./skelet";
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
const NAI_DALAG_TEKST = 600;
/** Телефонът обикновено е накрая на дългото съобщение, затова него го търсим в целия текст. */
export const NAI_DALAG_ZA_KONTAKT = 4000;
const NAI_MNOGO_BUTONI = 4;
/** „Ок“ и „добре“ са съгласие само като кратко съобщение. */
const KRATKO_DUMI = 2;
/** Номер не се пише на повече от толкова групи: „+359 (0) 888 12 34 56“ са шест. */
const NAI_MNOGO_GRUPI = 8;

const IMEIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
/** Дата като „28.12.2026“, „5/1/27“, „05-01-2027“ или „12 05 2026“: маха се, преди да търсим номер. */
const DATA =
  /(^|\D)(?:0?[1-9]|[12]\d|3[01])(?:[./](?:0?[1-9]|1[0-2])[./](?:20)?\d{2}|-(?:0?[1-9]|1[0-2])-20\d{2}| (?:0?[1-9]|1[0-2]) 20\d{2})(?!\d)/g;
const TELEFON = /(?:\+|00)?\d[\d\s()./-]{6,}\d/g;
/** Така започва номер: 0888…, +359…, 00359…, 359… или мобилен без нулата отпред. */
const NACHALO_NA_NOMER = /^(?:\(?0[1-9]|\+|00[1-9]|359|8[789]|9[89])/;
const S_KOD_NA_DARZHAVA = /^(?:\+|00|359)/;
/** Български мобилен, залепен за друго число: „0888123456-0899123456“. */
const MOBILEN = /(?:^|\D)((?:(?:\+|00)359[\s()./-]*|0[\s()./-]?)(?:8[\s()./-]?[789]|9[\s()./-]?[89])(?:[\s()./-]{0,2}\d){7})(?!\d)/g;

/**
 * Нашите номера. Който ги цитира („звънях на 0877 399 963 и никой не вдига“), не оставя свой
 * телефон: иначе формата се отваряше, попълнена с нашия номер.
 */
const edinVid = (telefon: string): string => telefon.replace(/\D/g, "").replace(/^359/, "0");
const NASHI = new Set([SAIT_TEL, IVAILO_KONTAKT.href].map(edinVid));
const nash = (telefon: string): boolean => NASHI.has(edinVid(telefon));

/**
 * Номерът, записан чисто, или undefined, ако цифрите не са телефон. Само дължината не стига:
 * „бюджет 10 000 - 20 000“ и „на 28.12.2026 в 14“ също са десет цифри.
 */
function katoTelefon(surovo: string): string | undefined {
  let cifri = surovo.replace(/\D/g, "");
  let mezhdunaroden = surovo.trim().startsWith("+");
  if (!mezhdunaroden && cifri.startsWith("00")) {
    cifri = cifri.slice(2);
    mezhdunaroden = true;
  }
  if (mezhdunaroden) {
    // „в 10:00 0888 123 456“: двете нули са от часа, а не международен код
    if (cifri.startsWith("0")) return undefined;
    // „+359 (0) 888 123 456“: нулата в скобите не се набира
    cifri = cifri.replace(/^3590/, "359");
    // българският номер има точна дължина: „+359 888 123 456 14“ е номер и час
    if (cifri.startsWith("359")) return /^359[1-9]\d{7,8}$/.test(cifri) ? `+${cifri}` : undefined;
    return cifri.length >= 9 && cifri.length <= 15 ? `+${cifri}` : undefined;
  }
  // 0877 399 963 или 032 123 456
  if (/^0[1-9]\d{7,8}$/.test(cifri)) return cifri;
  // 359 877 399 963, без плюса
  if (/^359[1-9]\d{7,8}$/.test(cifri)) return `+${cifri}`;
  // мобилен без нулата отпред: 877 399 963
  if (/^(?:8[789]|9[89])\d{7}$/.test(cifri)) return `0${cifri}`;
  return undefined;
}

/**
 * От тази група може да тръгне номер. Написан на части, той започва с поне три цифри („0888“,
 * „032“) или с „02“: иначе „12 05 2026 14 00“ става телефон.
 */
function mozheDaZapochne(grupa: string): boolean {
  if (!NACHALO_NA_NOMER.test(grupa)) return false;
  if (S_KOD_NA_DARZHAVA.test(grupa)) return true;
  const cifri = grupa.replace(/\D/g, "");
  return cifri.length >= 3 || cifri === "02";
}

/**
 * „0888 123 456 14:00“ или „Иван 45 0888123456“: редицата от цифри е номер и още нещо.
 * Ако цялата не е номер, взимаме най-дългия номер, който започва от началото на някоя група.
 */
function telefonOt(surovo: string): string | undefined {
  const cyal = katoTelefon(surovo);
  if (cyal) return nash(cyal) ? undefined : cyal;
  const chasti = surovo.split(/[\s/]+/).filter(Boolean);
  for (let i = 0; i < chasti.length; i++) {
    if (!mozheDaZapochne(chasti[i])) continue;
    for (let j = Math.min(chasti.length, i + NAI_MNOGO_GRUPI); j > i; j--) {
      const t = katoTelefon(chasti.slice(i, j).join(" "));
      if (!t) continue;
      if (!nash(t)) return t;
      // нашият номер: продължаваме от следващата група, там може да е неговият
      break;
    }
  }
  return undefined;
}

/**
 * Телефон и имейл от свободен текст. Търсят се в суровия текст, преди скелета:
 * там цифрите 4 и 6 биха станали букви.
 */
export function izvadiKontakt(tekst: string): { telefon?: string; imeil?: string } | null {
  const imeil = tekst.match(IMEIL)?.[0].toLowerCase();
  const bezDrugoto = (imeil ? tekst.replace(IMEIL, " ") : tekst).replace(DATA, "$1 ");
  let telefon: string | undefined;
  for (const m of bezDrugoto.matchAll(TELEFON)) {
    telefon = telefonOt(m[0]);
    if (telefon) break;
  }
  if (!telefon) {
    for (const m of bezDrugoto.matchAll(MOBILEN)) {
      const t = katoTelefon(m[1]);
      if (t && !nash(t)) {
        telefon = t;
        break;
      }
    }
  }
  if (!telefon && !imeil) return null;
  return { ...(telefon ? { telefon } : {}), ...(imeil ? { imeil } : {}) };
}

export function napraviDvigatel(baza: Baza) {
  const podgotveni = baza.namereniya.map(podgotvi);
  const poKluch = new Map<string, Podgotveno>(podgotveni.map((p) => [p.n.kluch, p]));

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

  function otNamerenie(p: Podgotveno, s: Sastoyanie, tochki: number, vtoro: Podgotveno | null, bransh: Sastoyanie["bransh"]): Rezultat {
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
   * Мекото съгласие („ок“, „добре“) само отваря формата, и то като кратко съобщение.
   */
  function sledSaglasie(s: Sastoyanie, n: Namerenie, kratko: boolean): Rezultat | null {
    const meko = n.saglasie === "forma";
    if (meko && !kratko) return null;
    const vid = predishniButoni(s).find((b) => b.glaven)?.deistvie?.vid;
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

  function otgovori(vhod: Vhod, s: Sastoyanie = NACHALO): Rezultat {
    if ("kam" in vhod) {
      const p = poKluch.get(vhod.kam);
      return p ? otNamerenie(p, s, 0, null, null) : nerazbran(s);
    }
    const tekst = vhod.tekst.slice(0, NAI_DALAG_TEKST);

    const kontakt = izvadiKontakt(vhod.tekst.slice(0, NAI_DALAG_ZA_KONTAKT));
    if (kontakt) {
      return {
        namerenie: KLUCH_KONTAKT,
        tekst: baza.ostavenKontakt.otgovor,
        butoni: baza.ostavenKontakt.butoni.slice(0, NAI_MNOGO_BUTONI),
        deistvie: { vid: "forma", ...kontakt },
        sastoyanie: { ...s, posledno: KLUCH_KONTAKT, nerazbrani: 0 },
        tochki: 0,
      };
    }

    const red = klasirai(tekst, podgotveni);
    if (red.length === 0) return nerazbran(s);
    const [parvi, ...drugi] = red;
    if (parvi.p.n.saglasie) {
      const sled = sledSaglasie(s, parvi.p.n, dumi(tekst).length <= KRATKO_DUMI);
      if (sled) return sled;
    }
    // втората тема: услуга или бранш, разпозната сигурно, различна от победителя
    const vtoro = drugi.find((k) => k.tochki >= SIGURNO && k.p.n.tezhest === 1)?.p ?? null;
    const bransh = red.find((k) => k.tochki >= SIGURNO && k.p.n.bransh)?.p.n.bransh ?? null;
    return otNamerenie(parvi.p, s, parvi.tochki, vtoro, bransh);
  }

  return { otgovori, pozdrav: baza.pozdrav, kluchove: [...poKluch.keys()] };
}

export type Dvigatel = ReturnType<typeof napraviDvigatel>;
