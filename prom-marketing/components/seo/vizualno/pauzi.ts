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

/** Толкова пиксела текст между две картинки са най-много (два екрана са 1688). */
const PRAG = 1300;
/** По-близо от толкова до съседната картинка картата само пречи. */
const BLIZO = 300;
/** Под корицата стоят „Накратко“ и съдържанието: и те са текст без картинка. */
const GEROY = 1000;
/** Таблица, по-висока от толкова, получава карта и по средата си (само на телефон). */
const VISOKA_TABLICA = 1250;
/** Заглавие на раздел без сцена, с отстъпите. */
const ZAGLAVIE = 130;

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

/** Преди кой ред на висока таблица да застане карта; null, ако таблицата е къса или вече има графика. */
export function sredaNaTablica(b: GuideBlock): number | null {
  if (b.type !== "table" || eKartinka(b) || visochina(b) <= VISOKA_TABLICA) return null;
  return Math.ceil(b.rows.length / 2);
}

/** Подзаглавие или изречение с двоеточие води към следващия блок: двата не се делят. */
const vodiKum = (b: GuideBlock) => b.type === "h3" || (b.type === "p" && /[:：]\s*$/.test(b.text));

/**
 * За всеки раздел: преди кой блок (индекс) да застане карта. Индекс, равен на
 * броя блокове, значи „в края на раздела“. Най-много `kolko` карти общо: всяка
 * отива в най-дългото парче текст, възможно най-близо до средата му.
 */
export function mestaZaKarti(
  g: Pick<Guide, "sections">,
  vizii: Record<string, Vizia | undefined>,
  kolko: number,
): Record<string, number[]> {
  // Линията на текста: блоковете по ред, с височина и отметка за картинка.
  type T = { razdel: string; i: number; h: number; kartinka: boolean; mozhe: boolean };
  const t: T[] = [{ razdel: "", i: -1, h: GEROY, kartinka: false, mozhe: false }];
  g.sections.forEach((s, n) => {
    const scena = Boolean(vizii[s.id]);
    t.push({ razdel: s.id, i: -1, h: scena ? 0 : ZAGLAVIE, kartinka: scena, mozhe: false });
    s.blocks.forEach((b, i) => {
      const mozhe = i > 0 && !vodiKum(s.blocks[i - 1]);
      if (sredaNaTablica(b) === null) {
        t.push({ razdel: s.id, i, h: visochina(b), kartinka: eKartinka(b), mozhe });
        return;
      }
      // Двете половини на високата таблица, с картата между тях.
      const pol = visochina(b) / 2;
      t.push({ razdel: s.id, i, h: pol, kartinka: false, mozhe });
      t.push({ razdel: s.id, i, h: pol, kartinka: true, mozhe: false });
    });
    // Краят на раздел е добро място, освен след последния: там идват въпросите със своя сцена.
    if (n < g.sections.length - 1) t.push({ razdel: s.id, i: s.blocks.length, h: 60, kartinka: false, mozhe: true });
  });

  // Парчетата между картинките. Под автоматичната графика стои самата таблица: нейната височина се брои.
  let parcheta: T[][] = [[]];
  for (const x of t) {
    if (x.kartinka) parcheta.push([{ ...x, mozhe: false }]);
    else parcheta[parcheta.length - 1].push(x);
  }
  const visoko = (p: T[]) => p.reduce((n, x) => n + x.h, 0);

  const izbrani: T[] = [];
  while (izbrani.length < kolko) {
    parcheta = parcheta.filter((p) => visoko(p) > PRAG).sort((a, b) => visoko(b) - visoko(a));
    const nai = parcheta.shift();
    if (!nai) break;
    const obshto = visoko(nai);
    let gore = 0;
    let mqsto = -1;
    let nailosho = Infinity;
    nai.forEach((x, k) => {
      if (x.mozhe && gore >= BLIZO && obshto - gore >= BLIZO && Math.max(gore, obshto - gore) < nailosho) {
        nailosho = Math.max(gore, obshto - gore);
        mqsto = k;
      }
      gore += x.h;
    });
    if (mqsto < 0) continue;
    izbrani.push(nai[mqsto]);
    parcheta.push(nai.slice(0, mqsto), nai.slice(mqsto));
  }

  const out: Record<string, number[]> = {};
  for (const x of t) if (izbrani.includes(x)) (out[x.razdel] ??= []).push(x.i);
  return out;
}
