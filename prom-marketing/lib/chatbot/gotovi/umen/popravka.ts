/* ---------------------------------------------------------------------------
   „Не това питах“, „не ме разбра“, „имам предвид сайт“: човекът поправя чата.

   Шаблоните гледат скелета, а остатъкът се реже от написаното, за да му останат знаците:
   по тях ядрото дели изреченията („не това питах, спрете“ → „спрете“). Знакът между думите
   е „|“: „не това ме интересува“ е поправка, а „не, това ме интересува“ е съгласие.
--------------------------------------------------------------------------- */

import { skelet } from "../skelet";

const PITA = "pita(?:h|hme|m|me|l|la|li)";
const PREDVID = "pred ?vi[dt]";
const IMA = "ima(?:m|h|me|hme)";
/** Казаното след „не те питах за“ е отречено: „не те питах за цената, а за срока“. */
const OTRECHENO = "(?: (?!\\||a(?: |$))[^ ]+)+";
const KRAY = "(?= \\||$)";
const VAPROS = "v[auy]pros[a-z]*(?: mi)?";

/** Думите, с които почва възражението. „Не“ е тук заради „не, друго питах“. */
const UVOD = "(?:(?:a|ami|ama|abe|no|e|mi|ey|hey|4akay|izvinyavay|izvinete|sori|yavno|may|pak|vse|ne)(?: \\|)? )*";
const OT_NACHALO = `(?:^|\\| )${UVOD}`;

const NE_TOVA = new RegExp(
  `${OT_NACHALO}(?:${[
    // не това питах · не за това питам · не това ме интересува
    `ne (?:za )?tova (?:(?:te|vi|go|sum) )*(?:${PITA}|${IMA} ${PREDVID}|t[auy]rs(?:ya|eh)|me interesuva|(?:iskam|iskah|kazah)${KRAY})`,
    `ne (?:e |be6e )?tova(?: (?:mi )?(?:e|be6e))?(?: ${VAPROS})?${KRAY}`,
    `tova ne (?:e (?:otgovor[a-z]*|${VAPROS})|(?:(?:te|vi|go|sum) )*${PITA})`,
    // не питах това · не те питах за цената
    `ne (?:(?:te|vi|sum) )*${PITA} (?:(?:te|vi) )?(?:tova|za${OTRECHENO})`,
    `nyama(?:m|h|me|hme) (?:tova ${PREDVID}|${PREDVID}${OTRECHENO})`,
    // не ме разбра · грешно ме разбрахте. „Не ме разбираш“ остава при обидите на ядрото
    `ne (?:(?:me|mi|ni) )?(?:(?:pravilno|dobre) )?razbra(?:hte)?(?: me)?(?: (?:pravilno|dobre))?(?: ${VAPROS})?`,
    `ne (?:(?:me|ni|si|ste) )+razbral[ai]?`,
    `(?:gre6no|krivo|nakrivo|nepravilno|zle) (?:(?:me|ni|si|ste) )+razb(?:ra(?:hte|l|la|li)?|ira(?:6|te))`,
    `razbra(?:hte)? me (?:gre6no|krivo|nakrivo|nepravilno)`,
    `ne (?:mi )?otgov(?:ori(?:hte)?|arya(?:6|te)) na ${VAPROS}`,
    `ne mi otgovori(?:hte)?${KRAY}`,
    `(?:ob[auy]rka(?:hte)?|ob[auy]rkva(?:6|te)) (?:me|se)${KRAY}`,
    // друго питах · питам за друго · друго имах предвид
    `(?:za )?(?:ne6to )?drugo (?:(?:te|vi|ti|sum) )*(?:${PITA}|${IMA} ${PREDVID}|iskah${KRAY})`,
    `${PITA} (?:(?:te|vi) )?(?:za )?(?:ne6to )?drugo`,
    `${IMA} (?:(?:ne6to )?drugo ${PREDVID}|${PREDVID} (?:ne6to )?drugo)`,
  ].join("|")})(?= |$)`,
);

const IMAM_PREDVID = new RegExp(
  `${OT_NACHALO}(?:(?:az|nie) )?(?:${[
    `${IMA} ${PREDVID}(?:(?: \\|)? 4e)?`,
    "iska(?:m|h) da kaja(?:(?: \\|)? 4e)?",
    `v[auy]pros[auy]t mi be6e`,
    // „питам за“ и „исках да питам“ са обикновен въпрос; „питах за“ връща към предишния
    "pitah(?:me)?(?: (?:te|vi))?(?= (?:za|dali|kolko|kak|kakvo|koga|k[auy]de) )",
  ].join("|")})(?= |$)`,
);
/** „Като услуга имам предвид“. „Ще имам предвид“ и „какво имам предвид“ не са поправка. */
const NAKRAYA = new RegExp(` ${IMA} ${PREDVID}${KRAY}`);
const NE_E_NAKRAYA = /(?:^| )(?:6te|da|go|gi|ya|kakvo|kakto|4esto|vinagi)$/;

interface Parche {
  /** Място в реда от скелети. */
  ot: number;
  /** Място в написаното. */
  tOt: number;
  tDo: number;
}

const ZNAK = /[,.;:!?…\n\r()]|(?:^|\s)[-–—]+(?:\s|$)|[–—]/;

/** Скелетите на думите в един ред, със „|“ на мястото на знаците. */
function redNa(tekst: string): { red: string; parcheta: Parche[] } {
  const parcheta: Parche[] = [];
  let red = "";
  let kray = 0;
  for (const m of tekst.matchAll(/[\p{L}\p{M}\p{N}]+/gu)) {
    const s = skelet(m[0]);
    if (!s) continue;
    if (red) red += ZNAK.test(tekst.slice(kray, m.index)) ? " | " : " ";
    kray = m.index + m[0].length;
    parcheta.push({ ot: red.length, tOt: m.index, tDo: kray });
    red += s;
  }
  return { red, parcheta };
}

/** Написаното без думите от това място в реда. */
function mahni(tekst: string, parcheta: Parche[], ot: number, kray: number): string {
  const vatre = parcheta.filter((p) => p.ot >= ot && p.ot < kray);
  if (vatre.length === 0) return tekst;
  const predi = tekst.slice(0, vatre[0].tOt).trim();
  const sled = tekst.slice(vatre[vatre.length - 1].tDo).trim();
  // каквото е било от двете страни, са две отделни изречения
  return ochisti(predi && ochisti(sled) ? `${predi.replace(/[\s,.;:!?–—-]+$/, "")}, ${ochisti(sled)}` : predi || sled);
}

/** Без знаците и „а“, „ами“ отпред. „Не“ остава: „не това питах, не ми пишете“. */
function ochisti(t: string): string {
  let predi = "";
  let sega = t;
  while (sega !== predi) {
    predi = sega;
    sega = sega
      .replace(/^[\s,.;:!?…–—()-]+/, "")
      .replace(/^(?:ами|ама|но|а|ami|ama|no|a)(?=[\s,.;:!?…–—-]|$)/iu, "");
  }
  return sega.replace(/[\s,;:–—(-]+$/, "").trim();
}

export function ePopravka(tekst: string): { vid: "ne-tova" | "imam-predvid"; ostatak: string } | null {
  let ostatak = tekst.normalize("NFC");
  let vid: "ne-tova" | "imam-predvid" | null = null;
  // „не това питах, имам предвид цената“ носи и двете
  for (let i = 0; i < 3; i++) {
    const { red, parcheta } = redNa(ostatak);
    const neTova = NE_TOVA.exec(red);
    let m = neTova ?? IMAM_PREDVID.exec(red);
    if (!m) {
      m = NAKRAYA.exec(red);
      if (m && NE_E_NAKRAYA.test(red.slice(0, m.index))) m = null;
    }
    if (!m) break;
    vid ??= neTova ? "ne-tova" : "imam-predvid";
    ostatak = mahni(ostatak, parcheta, m.index, m.index + m[0].length);
  }
  return vid ? { vid, ostatak } : null;
}
