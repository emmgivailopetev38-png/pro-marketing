/* ---------------------------------------------------------------------------
   Двигателят на чата: съобщение + състояние → готов отговор + ново състояние.

   Чиста функция: без мрежа, без часовник, без случайност. Затова един и същ
   код отговаря мигновено в браузъра и записва същия отговор на сървъра.
--------------------------------------------------------------------------- */

import { klasirai, podgotvi, SIGURNO, type Podgotveno } from "./razpoznai";
import {
  KLUCH_KONTAKT,
  KLUCH_NERAZBRAN,
  NACHALO,
  type Baza,
  type Buton,
  type Gotov,
  type Rezultat,
  type Sastoyanie,
  type Vhod,
} from "./tipove";

/** Повече от това не четем: никой истински въпрос не е по-дълъг. */
const NAI_DALAG_TEKST = 600;
const NAI_MNOGO_BUTONI = 4;

const IMEIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
/** Дата като „28.12.2026“ или „5/1/27“: маха се, преди да търсим номер. */
const DATA = /(^|\D)(?:0?[1-9]|[12]\d|3[01])[./](?:0?[1-9]|1[0-2])[./](?:20)?\d{2}(?!\d)/g;
const TELEFON = /(?:\+|00)?\d[\d\s()./-]{6,}\d/g;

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
  if (mezhdunaroden) return cifri.length >= 9 && cifri.length <= 15 ? `+${cifri}` : undefined;
  // 0877 399 963 или 032 123 456
  if (/^0[1-9]\d{7,8}$/.test(cifri)) return cifri;
  // 359 877 399 963, без плюса
  if (/^359[1-9]\d{7,8}$/.test(cifri)) return `+${cifri}`;
  // мобилен без нулата отпред: 877 399 963
  if (/^(?:8[789]|9[89])\d{7}$/.test(cifri)) return `0${cifri}`;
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
    telefon = katoTelefon(m[0]);
    if (telefon) break;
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
      sastoyanie: { posledno: n.kluch, bransh: n.bransh ?? bransh ?? s.bransh, nerazbrani: 0 },
      tochki,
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
   */
  function sledSaglasie(s: Sastoyanie, kluch: string): Rezultat | null {
    const vid = predishniButoni(s).find((b) => b.glaven)?.deistvie?.vid;
    if (vid === "forma") {
      return {
        namerenie: kluch,
        tekst: baza.ostavenKontakt.otgovor,
        butoni: baza.ostavenKontakt.butoni.slice(0, NAI_MNOGO_BUTONI),
        deistvie: { vid: "forma" },
        sastoyanie: { ...s, posledno: kluch, nerazbrani: 0 },
        tochki: 0,
      };
    }
    if (vid === "zapisvane") {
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

    const kontakt = izvadiKontakt(tekst);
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
      const sled = sledSaglasie(s, parvi.p.n.kluch);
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
