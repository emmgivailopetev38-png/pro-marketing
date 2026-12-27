/* ---------------------------------------------------------------------------
   Закачки: „разкажи виц“, „какво е времето“, „хаха“. Един кратък ред и обратно към темите.

   Списъкът е затворен и се гледа чак при празно класиране. Шаблонът важи за ЦЯЛОТО съобщение:
   „какво е времето“ е закачка, „какво е времето за изработка“ не е.
--------------------------------------------------------------------------- */

import { skelet } from "../skelet";

export interface Zakachka {
  /** Регулярен израз върху скелета на съобщението. */
  shablon: string;
  otgovor: string;
}

const KOGA = "(?: (?:dnes|utre|sega|nav[auy]n|dove4era|v momenta|prez uikenda))*";

export const ZAKACHKI: Zakachka[] = [
  {
    shablon: "(?:(?:razkaj[iy]?|kaj[iy]|day|znae6(?: li)?|iskam|pusni) )?(?:(?:mi|ni) )?(?:(?:edin|nyakoy|nyakak[auy]v|hubav|drug|o6te) )*(?:vic|vica|vicove|6ega)",
    otgovor: "Клиент пише в три през нощта: „Работите ли?“ Чатът отговаря: „Аз да, шефът спи.“ Ако и на теб ти пишат по нощите, питай ме за чатбот.",
  },
  {
    shablon: `(?:kakvo (?:e|6te e|6te b[auy]de) vremeto(?: v[auy]?v? [a-z]+(?: (?!za )[a-z]+)?)?|(?:6te )?vali li|(?:studeno|toplo) li e)${KOGA}|(?:dnes|utre) (?:6te )?vali(?: li)?`,
    otgovor: "Прогнозата не я следя, прозорецът ще ти каже по-точно. Аз отговарям на въпроси за услугите ни, напиши какво те интересува.",
  },
  {
    shablon: "(?:kolko e 4as(?:a|[auy]t)?|koy 4as e|kak[auy]v den e|koy den e|koya data e|koe 4islo e|koya godina e)(?: (?:dnes|sega|v momenta))?|(?:dnes )?koya data sme",
    otgovor: "Часът и датата са на екрана ти, аз часовник нямам. Напиши какво те интересува за твоята фирма.",
  },
  {
    shablon: "(?:a?(?:ha)+h?|(?:he)+h?|(?:hi)+h?|(?:ho)+|lol|lo+l|lmao|rofl|(?:mnogo )?sme6no)(?: (?:(?:ha)+|(?:he)+|(?:hi)+|lol))*",
    otgovor: "Радвам се, че ти е весело. Когато решиш, напиши какво те интересува за твоята фирма.",
  },
  {
    shablon: "na kolko (?:godini|godinki) si|kolko godini ima6|koga si (?:roden|s[auy]zdaden)",
    otgovor: "Години нямам, аз съм автоматичен помощник с готови отговори. За фирмата и услугите ни питай спокойно.",
  },
  {
    shablon: "(?:obi4a6|pie6|yade6|pu6i6) li(?: (?:da )?[a-z]+)?|da piem (?:bira|kafe|po edno)|(?:pie|pi) mi se (?:bira|kafe)",
    otgovor: "Аз карам само на ток. Напиши какво те интересува за твоята фирма и ще ти отговоря веднага.",
  },
  {
    shablon: "(?:az )?(?:mnogo )?(?:obi4am te|haresvam te|haresva6 mi)|omaji se za men|6te se omaji6 li za men",
    otgovor: "Благодаря, приятно ми е. Аз пък обичам въпроси за услугите ни, питай.",
  },
  {
    shablon: "koy (?:6te )?(?:spe4eli|bie)(?: (?:ma4a|dnes|utre|dove4era|[a-z]+ (?:ma4a|cska|levski)))?|gleda(?: li|6 li) ma4a",
    otgovor: "Мачовете ги оставям на коментаторите. Аз отговарям за услугите ни, напиши какво те интересува.",
  },
  {
    shablon: "kolko (?:e|pravi|sa) [0-9]+ (?:po|i|plus|plyus|minus|deleno na|x|ks) [0-9]+|2 2",
    otgovor: "Сметките ги оставям на калкулатора. Напиши какво те интересува за твоята фирма.",
  },
  {
    shablon: "(?:izpey|pey|kaj[iy]|napi6[iy]|razkaj[iy]?)(?: (?:mi|ni))? (?:(?:edna|edno|nyakakva|nyakakvo) )?(?:pesen|pesni4ka|stihotvorenie|stih4e|prikazka)",
    otgovor: "Песните и стиховете ги оставям на артистите. Аз отговарям за услугите ни, напиши какво те интересува.",
  },
  {
    shablon: "sku4no mi e|sku4aya|spi6 li|ne spi6 li|buden li si|kak[auy]v e smis[auy]l[auy]t na jivota",
    otgovor: "Буден съм по всяко време. Напиши с какво се занимаваш и ще видим какво става за твоята фирма.",
  },
  {
    shablon: "(?:test|proba)(?: (?:test|proba|1|2|3))*",
    otgovor: "Тестът мина, тук съм. Напиши въпроса си с няколко думи.",
  },
  {
    shablon: "(?:vesela|4estita|4estit|vesel|veseli)(?: (?:vi|ti))? (?:koleda|nova godina|praznik|praznici|praznicite|velikden|baba marta|rojden den|imen den)(?: (?:na vas|na teb|i na vas|na vsi4ki))?",
    otgovor: "Благодаря, всичко хубаво и на теб! Ако имаш въпрос за услугите ни, тук съм.",
  },
  {
    shablon: "[aoeuym]|h?m|h[auy]m|[aoe]h",
    otgovor: "Тук съм. Напиши въпроса си с няколко думи, например „колко струва“ или „какво правите“.",
  },
];

/** Думите около закачката: „ей, кажи виц де“. */
const PREDI = "(?:(?:a|ami|abe|ey|hey|e|dobre|ok|hayde|ai|ay) )*";
const SLED = "(?: (?:be|de|ve|brat|molya|ma|sega))*";

const gotovi = new Map<string, RegExp>();
function shablonZa(s: string): RegExp {
  let r = gotovi.get(s);
  if (!r) gotovi.set(s, (r = new RegExp(`^${PREDI}(?:${s})${SLED}$`)));
  return r;
}

/** Готовият отговор на закачката или null. Празният скелет („???“, палец) не е закачка. */
export function zakachka(tekst: string, z: Zakachka[]): string | null {
  const s = skelet(tekst);
  if (!s) return null;
  return z.find((x) => shablonZa(x.shablon).test(s))?.otgovor ?? null;
}
