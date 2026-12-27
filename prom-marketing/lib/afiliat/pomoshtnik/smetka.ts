/* Сметката в разговора: голите суми („5к“, „а от 3900“), продължението на предишната сметка
   („а за 5“, „по 2000“) и случаите, в които сделката и месечното се смятат отделно.
   Самото смятане е в smetni.ts, обикновеният отговор е темата „Сметни ми комисионната“. */

import { skelet } from "@/lib/chatbot/gotovi/skelet";
import { evro, komisiona, MIN_CENA, PODDRAZHKA_MESECHNO, TAKSA_MARKETING } from "@/lib/site/targovci";
import { kam, o } from "./blokove";
import { razberi, smetniGrupi, type Razbor, type Smetnato } from "./smetni";
import { sDdsRed } from "./smetka-dds";
import type { Blok, Kontekst, Otgovor, Sastoyanie } from "./tipove";

/** Думите, с които голата сума си остава само сума. */
const DO_SUMA = new Set(
  skelet("евро евра eur euro evro лв лева lv leva хил хиляди хиляда хилки к k процента процент а и или от за по на ot za po na ili сделка сделки клиент клиента клиенти sdelka sdelki klient klienta klienti ако са sa ako колко kolko взимам vzimam с без включено вкл ддс s bez dds").split(" "),
);
/** Без разговор за пари само голяма сума е сметка: „123“ може да е всичко. */
const OT_TUK_BEZ_PARI = 1000;

/** Написал е само числа и валута. `zaPari`: говорим ли вече за пари. */
export function eGolaSuma(tekst: string, zaPari: boolean): boolean {
  if (!/\d/.test(tekst)) return false;
  const dumi = skelet(tekst.replace(/[%€]/g, " ").replace(/(\d)\s*(?=\p{L})/gu, "$1 ")).split(" ");
  if (!dumi.every((d) => /^\d+$/.test(d) || DO_SUMA.has(d))) return false;
  const { grupi } = razberi(tekst);
  return grupi.length > 0 && (zaPari || grupi.some((g) => g.suma !== null && g.suma >= OT_TUK_BEZ_PARI));
}

/** Какво да помним от сметката за следващото „а за 5“. */
export function zaPomnene(tekst: string): Sastoyanie["smetka"] {
  const { grupi } = razberi(tekst);
  return grupi.length === 1 ? { broi: grupi[0].broi, suma: grupi[0].suma } : undefined;
}

/** „А за 5“, „ако са 6“, „за 3 такива“, „по 2000“: пълният въпрос според предишната сметка. */
export function prodalzhiSmetka(c: string, predi: Sastoyanie["smetka"]): string | null {
  const broi = /^(?:ako )?(?:(?:za|sa|pri|stanat|zatvorya|doveda) )*(\d{1,2})(?: takiva| sdelki| klienta?| klienti| broya)?$/.exec(c)?.[1];
  if (broi && Number(broi) > 0) return predi?.suma ? `${broi} сделки по ${predi.suma}` : `${broi} сделки`;
  const suma = /^(?:ako )?(?:e |sa )?(?:po|ot|za) (\d{3,7})(?: evro| lv| leva)?(?: kolko\w*| vsyaka)?$/.exec(c);
  if (suma && predi && predi.broi > 1) return `${predi.broi} сделки по ${suma[1]}${/ (?:lv|leva)/.test(c) ? " лв" : ""}`;
  return null;
}

const KOLKO = kam("Колко получавам", "kolko-poluchavam");
const MESECHNO = kam("Месечната комисионна", "mesechno");
const KOGA = kam("Кога получавам парите", "koga-plashtate");
const sdelki = (n: number): string => (n === 1 ? "1 сделка" : `${n} сделки`);
const chisla = (redove: { etiket: string; stoinost: string }[]): Blok => ({ vid: "chisla", redove });
const sbor = (x: Smetnato[]): number => Math.round(x.reduce((n, g) => n + g.komisiona, 0) * 100) / 100;

/** „3900 и 50 на месец“: едното идва веднъж, другото всеки месец. Общ сбор няма. */
function smesena(r: Razbor, s: Smetnato[]): Otgovor {
  const vednazh = s.filter((_, i) => !r.grupi[i].mesechno);
  const naMesec = s.filter((_, i) => r.grupi[i].mesechno);
  return o(
    [
      sDdsRed(r.grupi),
      vednazh.some((g) => g.podMinimuma) && `Под ${evro(MIN_CENA)} не продаваме, затова сделката смятам от ${evro(MIN_CENA)}.`,
      "Това са две отделни суми:",
      chisla([
        { etiket: "Веднъж, от сделката", stoinost: evro(sbor(vednazh)) },
        { etiket: "На месец, докато клиентът плаща", stoinost: evro(sbor(naMesec)) },
      ]),
      "Сумите са без ДДС.",
    ],
    [MESECHNO, KOLKO, KOGA],
  );
}

/** „10 клиенти на поддръжка“: сумата не е казана, взимаме поддръжката от ценоразписа. */
function samoBroiNaMesec(r: Razbor, s: Smetnato[], vapros: string): Otgovor {
  const n = r.grupi[0].broi;
  const kakva = /(?:podr[aj]|taksa|abonament)/.test(skelet(vapros));
  return o(
    [
      `При поддръжка ${evro(PODDRAZHKA_MESECHNO)} на месец за всеки клиент твоите са ${evro(sbor(s))} на месец от ${n === 1 ? "1 клиент" : `${n} клиенти`}, докато плащат.`,
      `При „Маркетинг с AI“ (такса ${evro(TAKSA_MARKETING)}): ${evro(komisiona(TAKSA_MARKETING))} на месец от клиент.`,
      !kakva && "От самите сделки взимаш процента веднъж, при плащането.",
      "Сумите са без ДДС.",
    ],
    [MESECHNO, KOLKO, KOGA],
  );
}

/** „5 сделки за общо 12 500“: сумата се дели поравно, а процентът върви с поредния номер на сделката. */
function obshto(r: Razbor, s: Smetnato[], zatvoreni: number): Otgovor {
  const g = s[0];
  const cyalo = `${sdelki(g.broi)} за общо ${evro(r.grupi[0].suma ?? g.suma)}`;
  const naStepeni = g.poProcent.length > 1;
  const pr = (x: number): string => `${Math.round(x * 100)} %`;
  return o(
    [
      sDdsRed(r.grupi),
      `От ${cyalo} твоите са ${evro(g.komisiona)}.`,
      chisla([
        ...(naStepeni ? g.poProcent.map((x) => ({ etiket: `${sdelki(x.broi)} по ${evro(g.suma)} на ${pr(x.procent)}`, stoinost: evro(x.komisiona) })) : []),
        { etiket: naStepeni ? "Общо" : cyalo, stoinost: evro(g.komisiona) },
      ]),
      [
        naStepeni ? "Деля сумата поравно на сделките." : `Смятам ${pr(g.poProcent[0].procent)} върху цялата сума.`,
        zatvoreni > 0 && r.nomer === null && (zatvoreni === 1 ? "Броя ги след твоята 1 затворена сделка." : `Броя ги след твоите ${zatvoreni} затворени сделки.`),
        "Сумите са без ДДС.",
      ]
        .filter(Boolean)
        .join(" "),
    ],
    [KOLKO, KOGA, MESECHNO],
  );
}

/** Отговорът за случаите, които обикновената сметачка не различава; null значи „нека отговори тя“. */
export function osobenaSmetka(k: Kontekst, vapros: string): Otgovor | null {
  const r = razberi(vapros);
  if (r.smeseni || r.grupi.length === 0) return null;
  const zatvoreni = k.chisla?.zatvoreni ?? 0;
  const s = smetniGrupi(r, zatvoreni);
  if (!r.mesechno && r.grupi.some((g) => g.mesechno)) return smesena(r, s);
  if (r.mesechno && r.grupi.length === 1 && r.grupi[0].suma === null) return samoBroiNaMesec(r, s, vapros);
  if (r.grupi.length === 1 && r.grupi[0].obshtoZa && !r.mesechno && !s[0].podMinimuma) return obshto(r, s, zatvoreni);
  return null;
}

/** „3 сделки за 3900“: казваме, че сумата е за всяка, за да не се чете като обща. */
export function poKolkoVsyaka(vapros: string): string | null {
  const r = razberi(vapros);
  const g = r.grupi[0];
  if (r.grupi.length !== 1 || r.mesechno || r.sDds || g.suma === null || g.broi < 2 || !/ (?:za|ot) \d/.test(` ${skelet(vapros)}`)) return null;
  return `Смятам по ${evro(g.suma)} всяка.`;
}
