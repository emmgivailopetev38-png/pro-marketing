/* Как се пише набързо: „шъ получа ли“, „кво да му кажа“, „toi se otkaza“, „те са 2ма“.
   Минава през въпроса и през признаците, за да не се изброява всяка форма във всяка тема.
   Скелетът (skelet.ts) прощава грешка чак от 4 букви нагоре, затова тук са само късите думи. */

const DUMI: Record<string, string> = {
  ще: "шъ ша ше щъ ште she 6e",
  като: "кат kat",
  какво: "кво kvo ko",
  каква: "ква kva",
  какви: "кви kvi",
  какъв: "къв kuv kyv",
  това: "тва tva",
  няма: "нема nema",
  нямам: "немам nemam",
  мога: "моа moa",
  трябва: "тряа треа трея",
  всичко: "сичко si4ko sichko",
  мен: "мене mene",
  теб: "тебе tebe",
  нашите: "наште",
  вашите: "ваште",
  двама: "2ма 2ma",
  трима: "3ма 3ma",
  // една и съща дума, казана иначе
  запиша: "впиша vpi6a vpisha",
  записах: "вписах vpisah",
  записал: "вписал vpisal",
  записвам: "вписвам vpisvam",
  имейл: "мейл мейла meil mail",
  смс: "есемес есемеса",
  казва: "вика разправя vika",
  профил: "акаунт akaunt account",
  профила: "акаунта akaunta",
  профилът: "акаунтът akauntyt",
  профили: "акаунти akaunti",
  започна: "почна pochna po4na pocna",
  започвам: "почвам pochvam po4vam pocvam",
  започваме: "почваме pochvame po4vame",
  кликна: "цъкна cukna cakna cykna tsukna",
  кликнах: "цъкнах cuknah caknah cyknah",
  кликнал: "цъкнал cuknal caknal cyknal",
  кликнали: "цъкнали cuknali caknali cyknali цъкали cukali",
  кликнаха: "цъкнаха cuknaha caknaha cyknaha",
  кликал: "цъкал cukal",
  блокира: "блокна blokna",
  блокираха: "блокнаха bloknaha",
  изгониха: "туитнаха tuitnaha",
  интернета: "нета neta",
  интернетът: "нетът",
  фейсбук: "фб fb фейса",
  // изпусната гласна в дума от четири букви
  кога: "кга kga",
  // „й“ на латиница като „i“ в думи от три букви, там скелетът не прощава
  той: "toi",
  мой: "moi",
  твой: "tvoi",
  кой: "koi",
  най: "nai",
  дай: "dai",
};

const KAM = new Map(Object.entries(DUMI).flatMap(([pravilno, kak]) => kak.split(" ").map((x) => [x, pravilno] as const)));
const DUMA = /[\p{L}\p{N}]+/gu;

export const izpravi = (tekst: string): string => tekst.replace(DUMA, (d) => KAM.get(d.toLowerCase()) ?? d);

const gola = (priznak: string): string => priznak.replace(/[!*]/g, "");

/**
 * Признаците в същия вид като въпроса. Повтори ли поправеният вече написан признак, отпада:
 * иначе „нема време“ и „няма! време“ носят точки два пъти.
 */
export function izpraviPriznaci(priznaci: string[]): string[] {
  const napisani = new Set(priznaci.filter((x) => izpravi(x) === x).map(gola));
  return [...new Set(priznaci.map((x) => izpravi(x)).filter((x, i) => x === priznaci[i] || !napisani.has(gola(x))))];
}
