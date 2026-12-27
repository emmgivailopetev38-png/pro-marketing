/* Какво помни групата „Какво да кажа“ от предишния отговор: браншът, за който говорим,
   и текстът, който вече сме дали („и какво да му отговоря“ след „скъпо е“ е за същия текст). */

import { skelet } from "@/lib/chatbot/gotovi/skelet";
import { evro, MIN_CENA } from "@/lib/site/targovci";
import { KLIENTI_BRANSHOVE } from "@/lib/site/targovci-klienti";
import type { Sastoyanie } from "../tipove";

/** Първият въпрос към собственика според бранша (по болките от KLIENTI_BRANSHOVE). */
export const VAPROS_BRANSH: Record<string, string> = {
  stroitelstvo: "Кой Ви прави видеата и постовете, докато всички сте на обекта?",
  imoti: "Кой отговаря на обажданията за обявите вечер?",
  krediti: "Колко време Ви отива в документи и бележки за всеки клиент?",
  proizvodstvo: "Къде държите запитванията и офертите, в Excel или в пощата?",
  magazini: "Кой отговаря на съобщенията на клиентите, докато подготвяте поръчките?",
  turizam: "Колко време Ви отнема една оферта за пътуване?",
  foto: "Кой отговаря на запитванията, докато снимате?",
  b2b: "Как търсите нови клиенти сега и кой пише имейлите?",
  "lichna-marka": "Остава ли Ви време за видеа и за профилите Ви?",
  zemedelie: "За колко време запитване от реклама стига до Ваш търговец?",
  krasota: "Кой вдига телефона за записване на час, докато работите с клиент?",
  hoteli: "Кой поема обажданията за резервации след работно време?",
  fitnes: "Кой Ви прави постовете и отговаря на съобщенията?",
  schetovodstvo: "Колко време Ви отива да събирате документи от клиентите по Viber и имейл?",
  advokati: "Кои въпроси Ви задават клиентите всеки ден?",
  hrani: "Къде записвате поръчките, които идват по телефона и Viber?",
  detski: "Как следите записванията и въпросите на родителите?",
  interior: "Колко часа Ви отнема една визия с оферта?",
  transport: "Как следите курсовете и документите на шофьорите?",
  pechat: "Колко време чака клиент, докато получи оферта?",
  ohrana: "Къде следите сигналите и обектите си?",
  servizi: "Кой преписва протоколите от хартия и кога?",
  avtoservizi: "Какво става с обажданията, докато ръцете Ви са под колата?",
  lekari: "Кой вдига телефона по време на преглед?",
};

export interface ZaBransh {
  id: string;
  ime: string;
  boli?: string;
  predlagash: string;
  vapros?: string;
  demo?: string;
  paket?: string;
}

/** Браншовете извън KLIENTI_BRANSHOVE, които имат своя тема в branshove.ts. Казаното е от нея. */
const OSHTE_BRANSHOVE: ZaBransh[] = [
  { id: "restoranti", ime: "Ресторант или заведение", vapros: "Кой вдига телефона, докато залата е пълна?", predlagash: "AI приема резервации по телефона и в чата по всяко време и отговаря на гостите." },
  { id: "magazin-kasa", ime: "Магазин с каса", predlagash: "AI на камерите сверява касата с видеото и праща клипа на собственика." },
];

/** Браншът, за който говорим. */
export function branshOt(s: Sastoyanie): ZaBransh | undefined {
  const oshte = OSHTE_BRANSHOVE.find((b) => `bransh-${b.id}` === s.branshTema);
  if (oshte) return oshte;
  const b = KLIENTI_BRANSHOVE.find((x) => x.id === s.bransh);
  return b && { id: b.id, ime: b.ime, boli: b.boli, predlagash: b.predlagash, demo: b.demo, paket: b.paket, vapros: VAPROS_BRANSH[b.id] };
}

/** „Какво да му отговоря“, „и как да му го кажа“: пита за текст, без да казва за какво. */
const PITA_ZA_TEKST = /(?:^| )(?:kakvo|kak)(?: \w+){0,4} (?:kaja|pi6a|napi6a|otgovorya|pratya)(?: \w+){0,2}$/;
export const pitaZaTekst = (vapros: string): boolean => {
  const s = skelet(vapros);
  return s.split(" ").length <= 8 && PITA_ZA_TEKST.test(s);
};

const ZA_CENA = new Set(["klient-pita-cena", "kp-kolko-struva", "kp-ednokratno", "kp-skapo", "kp-kak-se-plashta", "kp-kakvo-oshte", "ceni", "otstapka"]);
/** „По-просто“ след отговор за цената: цената с едно изречение. */
export const cenaProsto = (s: Sastoyanie, vapros: string): string | null =>
  s.posledno && ZA_CENA.has(s.posledno) && /prost|kratk|nakratko/.test(skelet(vapros))
    ? `Кажи му: „От ${evro(MIN_CENA)} без ДДС, на 2 части. Точната цена е в офертата, след безплатната консултация.“`
    : null;
