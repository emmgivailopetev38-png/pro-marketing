/* Коя таблица може да получи графика над себе си, без никой да я пипа.

   Правилото е тясно нарочно: точно ЕДНА числова колона, една и съща мерна
   единица във всички редове и клетка, в която няма нищо друго. „1 200 €
   (при 20 % реални клиенти)“ има уговорка, която лентата би скрила, затова
   такава таблица остава само таблица. */
import { bezVrazki } from "@/lib/seo/tekst";

export type RedGrafika = { etiket: string; stoinost: number; ot?: number; belezhka?: string };
export type ChislovaKolona = { kolona: number; edinica: string; redove: RedGrafika[] };

/** Как се пише единицата → една обща форма за сравнение и показване. */
const EDINICI: Record<string, string> = {
  "€": "€",
  "евро": "€",
  "%": "%",
  "минута": "минути",
  "минути": "минути",
  "мин.": "минути",
  "час": "часа",
  "часа": "часа",
  "ч.": "часа",
  "ден": "дни",
  "дни": "дни",
  "седмица": "седмици",
  "седмици": "седмици",
  "месец": "месеца",
  "месеца": "месеца",
};

const CHISLO = String.raw`\d{1,3}(?:[ \u00a0]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?`;
const KLETKA = new RegExp(`^(${CHISLO})(?:\\s*(?:–|-|до)\\s*(${CHISLO}))?(?:\\s*([^\\d\\s].*))?$`, "u");

const vChislo = (s: string) => Number(s.replace(/[ \u00a0]/g, "").replace(",", "."));

/** „35 – 45 %“ → { ot: 35, stoinost: 45, edinica: "%" }. Гола цифра: edinica "". Текст: null. */
export function razchetiKletka(kletka: string): { ot?: number; stoinost: number; edinica: string } | null {
  const m = KLETKA.exec(bezVrazki(kletka).trim());
  if (!m) return null;
  const [, a, b, opashka = ""] = m;
  const [osnova, na] = opashka.split("/").map((x) => x.trim());
  if (osnova && !(osnova in EDINICI)) return null;
  const edinica = `${osnova ? EDINICI[osnova] : ""}${na ? ` / ${na}` : ""}`;
  const purvo = vChislo(a);
  if (b === undefined) return { stoinost: purvo, edinica };
  const vtoro = vChislo(b);
  return vtoro > purvo ? { ot: purvo, stoinost: vtoro, edinica } : null;
}

/** Числовата колона за графика или null, ако таблицата не отговаря на правилото. */
export function chislovaKolona(head: string[], rows: string[][]): ChislovaKolona | null {
  if (rows.length < 2) return null;
  const chislovi = head
    .map((_, i) => ({ i, k: rows.map((r) => razchetiKletka(r[i] ?? "")) }))
    .filter((x) => x.k.every(Boolean));
  if (chislovi.length !== 1) return null;
  const { i, k } = chislovi[0];
  const redove = k as NonNullable<(typeof k)[number]>[];
  const edinica = redove[0].edinica;
  // Първата колона е етикетът на реда; гола цифра без единица не казва какво мерим.
  if (i === 0 || !edinica || redove.some((r) => r.edinica !== edinica)) return null;
  return {
    kolona: i,
    edinica,
    redove: redove.map((r, n) => ({
      etiket: bezVrazki(rows[n][0]),
      stoinost: r.stoinost,
      ...(r.ot !== undefined ? { ot: r.ot } : {}),
    })),
  };
}
