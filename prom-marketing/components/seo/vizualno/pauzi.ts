/* Къде в дългия текст да застане карта към друго ръководство.

   ЗАЩО: на телефон раздел с таблица и списък минава два екрана без нищо за
   гледане. Там слагаме карта „Още едно ръководство“ с корицата на съседно
   ръководство: картинка за окото и вътрешна връзка по смисъл.

   Височината на блоковете се пресмята грубо за екран 390 px. Точността не
   е важна: гони се ритъм, не пиксел. */
import type { Guide, GuideBlock } from "@/lib/seo/guides";
import { bezVrazki } from "@/lib/seo/tekst";
import { chislovaKolona } from "./tablica";
import type { Vizia } from "./vizii";

/** Толкова пиксела текст най-много, преди да потърсим място за карта. */
const PRAG = 1080;
/** Под толкова до следващата картинка картата само пречи. */
const OSTATAK = 420;

const redove = (t: string, naRed: number) => Math.ceil(bezVrazki(t).length / naRed);

/** Приблизителна височина на блок на телефон, в пиксели. */
export function visochina(b: GuideBlock): number {
  switch (b.type) {
    case "p":
      return redove(b.text, 36) * 31 + 18;
    case "h3":
      return redove(b.text, 27) * 28 + 34;
    case "quote":
      return redove(b.text, 27) * 28 + 126;
    case "ul":
    case "ol":
      return b.items.reduce((n, t) => n + redove(t, 31) * 29 + 14, 20);
    case "table":
      return b.rows.reduce(
        (n, r) => n + 32 + r.reduce((m, c, i) => m + redove(c || " ", 32) * 26 + (i ? 30 : 0), 0),
        28,
      );
    case "iztochnici":
      return b.items.length * 62 + 90;
    default:
      return 0;
  }
}

const eKartinka = (b: GuideBlock) =>
  b.type === "grafika" || b.type === "video" || (b.type === "table" && chislovaKolona(b.head, b.rows) !== null);

/** Подзаглавие или изречение с двоеточие води към следващия блок: двата не се делят. */
const vodiKum = (b: GuideBlock) => b.type === "h3" || (b.type === "p" && /[:：]\s*$/.test(b.text));

/**
 * За всеки раздел: преди кой блок (индекс) да застане карта. Индекс, равен на
 * броя блокове, значи „в края на раздела“. Най-много `kolko` карти общо.
 */
export function mestaZaKarti(
  g: Pick<Guide, "sections">,
  vizii: Record<string, Vizia | undefined>,
  kolko: number,
): Record<string, number[]> {
  // Линията на текста: блоковете по ред, с височина и отметка за картинка.
  type T = { razdel: string; i: number; h: number; kartinka: boolean; mozhe: boolean };
  const t: T[] = [];
  g.sections.forEach((s, n) => {
    if (vizii[s.id]) t.push({ razdel: s.id, i: -1, h: 0, kartinka: true, mozhe: false });
    s.blocks.forEach((b, i) => {
      const mozhe = i > 0 && !vodiKum(s.blocks[i - 1]);
      t.push({ razdel: s.id, i, h: visochina(b), kartinka: eKartinka(b), mozhe });
    });
    // Краят на раздел е добро място, освен след последния: там идват въпросите със своя сцена.
    if (n < g.sections.length - 1) t.push({ razdel: s.id, i: s.blocks.length, h: 60, kartinka: false, mozhe: true });
  });

  const out: Record<string, number[]> = {};
  let ostavat = kolko;
  let nabrano = 0;
  for (let k = 0; k < t.length && ostavat > 0; k++) {
    const x = t[k];
    if (x.kartinka) {
      // Под автоматичната графика стои самата таблица; под другите няма текст.
      nabrano = x.h;
      continue;
    }
    if (x.mozhe && nabrano + x.h > PRAG && nabrano > 300) {
      let doSledvashta = 0;
      for (let m = k; m < t.length && !t[m].kartinka; m++) doSledvashta += t[m].h;
      if (doSledvashta > (nabrano > 1250 ? OSTATAK / 3 : OSTATAK)) {
        (out[x.razdel] ??= []).push(x.i);
        ostavat--;
        nabrano = 0;
      }
    }
    nabrano += x.h;
  }
  return out;
}
