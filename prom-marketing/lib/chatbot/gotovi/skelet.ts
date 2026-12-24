/* ---------------------------------------------------------------------------
   Скелетът: един общ вид на думите, еднакъв за кирилица и за шльокавица.

   „Колко струва?“, „kolko struva“ и „KOLKO STRUWA“ стигат до „kolko struva“.
   Признаците в базата минават през същата функция, затова не се изреждат
   на латиница. Буквите, които хората пишат различно (ъ като a, u или y;
   й като i, y или j), не се изравняват тук, а излизат евтини в `razlika`.
--------------------------------------------------------------------------- */

const KIRILICA: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "zh", з: "z", и: "i", й: "y",
  к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u",
  ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sht", ъ: "a", ь: "y", ю: "yu", я: "ya",
  ѝ: "i", ы: "i", э: "e", ё: "yo",
};

/**
 * Глаголът „съм“ в скелета. Иначе „съм“ и „сам“ излизат еднакви („sam“) и „зъболекар съм“
 * минава за „сам ли да го направя“. На латиница го пишат и „sam“, и „sym“: виж razpoznai.ts.
 */
export const SAM_GLAGOL = "sum";
const SAM_DUMA = /(^|[^\p{L}\p{N}])съм(?![\p{L}\p{N}])/gu;
/** „Неискам“, „незвънете“: слятото „не“ е честа грешка и без разделяне отказът се чете обратно. */
const SLYATO_NE = /(^| )ne(iskame?|jela(?:ya|ia|em)|zv[auy]n[ei]te|pi6ete|t[auy]rsete)(?= |$)/g;

/**
 * Целият текст в скелет: малки латински букви и цифри, думите през един интервал.
 * Без „поглед назад“ в изразите: по-старият Safari не ги чете и чатът не би се заредил.
 */
export function skelet(tekst: string): string {
  let lat = "";
  for (const znak of tekst.normalize("NFC").toLowerCase().replace(SAM_DUMA, `$1${SAM_GLAGOL}`)) lat += KIRILICA[znak] ?? znak;
  return (
    lat
      // ударенията от латиницата (é става e); кирилицата вече е минала, й не се губи
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      // 4 = ч и 6 = ш само залепени за буква и никога в число: „4ovek“, но не „24/7“
      .replace(/([a-z])4(?![0-9])/g, "$1ch")
      .replace(/(^|[^0-9a-z])4(?=[a-z])/g, "$1ch")
      .replace(/([a-z])6(?![0-9])/g, "$1sh")
      .replace(/(^|[^0-9a-z])6(?=[a-z])/g, "$1sh")
      .replace(/w/g, "v")
      .replace(/q/g, "ya")
      .replace(/x/g, "ks")
      // двубуквията стават един знак, за да струва една грешка едно
      .replace(/sht/g, "6t")
      .replace(/sh/g, "6")
      .replace(/ch/g, "4")
      .replace(/zh/g, "j")
      .replace(/t[sz]/g, "c")
      .replace(/[^a-z0-9]+/g, " ")
      // „здравеййй“ и „оооо“: повторената буква е една
      .replace(/([a-z])\1+/g, "$1")
      .replace(SLYATO_NE, "$1ne $2")
      .trim()
  );
}

/** Думите на текста в скелет. */
export function dumi(tekst: string): string[] {
  const s = skelet(tekst);
  return s ? s.split(" ") : [];
}

/** Двойки, които са една и съща буква, написана по различен начин. */
const BLIZKI = new Set(["au", "ua", "ay", "ya", "uy", "yu", "iy", "yi", "ij", "ji", "yj", "jy"]);

/** Колко струва да сменим буква `a` с `b`: 0 еднакви, 0.25 близки, 1 различни. */
export function cenaZamyana(a: string, b: string): number {
  if (a === b) return 0;
  return BLIZKI.has(a + b) ? 0.25 : 1;
}

/** Изпусната или излишна буква. „y“ е евтина: „konsultacia“ и „konsultaciya“ са една дума. */
function cenaBukva(a: string): number {
  return a === "y" ? 0.5 : 1;
}

/**
 * Разстояние между две думи в скелет: сменена, изпусната, излишна или разменена буква.
 * Над `tavan` спира да смята и връща `tavan + 1`.
 */
export function razlika(a: string, b: string, tavan = Infinity): number {
  if (a === b) return 0;
  const n = a.length;
  const m = b.length;
  if (Math.abs(n - m) * 0.5 > tavan) return tavan + 1;

  let predi: number[] = [];
  let gore: number[] = new Array<number>(m + 1);
  gore[0] = 0;
  for (let j = 1; j <= m; j++) gore[j] = gore[j - 1] + cenaBukva(b[j - 1]);

  for (let i = 1; i <= n; i++) {
    const red: number[] = new Array<number>(m + 1);
    red[0] = gore[0] + cenaBukva(a[i - 1]);
    let nai = red[0];
    for (let j = 1; j <= m; j++) {
      let v = Math.min(
        gore[j] + cenaBukva(a[i - 1]),
        red[j - 1] + cenaBukva(b[j - 1]),
        gore[j - 1] + cenaZamyana(a[i - 1], b[j - 1])
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, predi[j - 2] + 1);
      }
      red[j] = v;
      if (v < nai) nai = v;
    }
    if (nai > tavan) return tavan + 1;
    predi = gore;
    gore = red;
  }
  return gore[m];
}
