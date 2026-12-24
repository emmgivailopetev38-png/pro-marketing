import { NO_ANSWER, REFUSAL, TALK, type ZvAct } from "@/lib/zvanene/rules";
import { NBSP, broi, chasSofia, denNomer, dni, dyal, procent } from "@/lib/viz/format";
import { denOtSedmicata, suma, type Tablica } from "./obshto";

type Izhod = "chuhme" | "nevdigna" | "otkaz" | "drugo";

/** За списъка грешният номер е „не се звъни“, но тук не е разговор: никой не е вдигнал. */
const GRESHEN_NOMER = /(Грешен номер|Несъществуващ номер)/i;

export function izhodNaObazhdane(title: string | null): Izhod {
  const t = title ?? "";
  /* Отказът е първи: и той е вдигнал. */
  if (REFUSAL.test(t) && !GRESHEN_NOMER.test(t)) return "otkaz";
  if (NO_ANSWER.test(t)) return "nevdigna";
  return TALK.test(t) ? "chuhme" : "drugo";
}

const IMENA: Record<Izhod, { ime: string; cvyat: string }> = {
  chuhme: { ime: "Говорихме", cvyat: "var(--viz-voda)" },
  nevdigna: { ime: "Не вдигна", cvyat: "var(--viz-neutral)" },
  otkaz: { ime: "Не се интересува", cvyat: "var(--viz-neutral)" },
  drugo: { ime: "Без записан изход", cvyat: "var(--viz-neutral)" },
};

const REDOVE = [1, 2, 3, 4, 5, 6, 0];
const IMENA_DNI = ["пн", "вт", "ср", "чт", "пт", "сб", "нд"];
const IMENA_PALNI = ["понеделник", "вторник", "сряда", "четвъртък", "петък", "събота", "неделя"];
/** Под толкова обаждания в един час делът на вдигналите не значи нищо. */
const MIN_ZA_CHAS = 8;

/** Обажданията от последните седмици: кога звъним и как свършват. Входящите през рецепцията не влизат. */
export function obazhdaniya(acts: readonly Pick<ZvAct, "activity_type" | "title" | "occurred_at" | "created_by">[], now: Date, nazad = 56) {
  const dnes = denNomer(now) ?? 0;
  const vs = acts
    .filter((a) => a.activity_type === "call" && a.created_by !== "voice_reception" && new Date(a.occurred_at).getTime() <= now.getTime())
    .map((a) => ({ den: denNomer(a.occurred_at) ?? 0, chas: Number(chasSofia(a.occurred_at).slice(0, 2)), izhod: izhodNaObazhdane(a.title) }))
    .filter((a) => a.den > dnes - nazad);
  const chasove = vs.map((v) => v.chas);
  const ot = Math.min(9, ...chasove), do_ = Math.max(18, ...chasove);
  const koloni = Array.from({ length: do_ - ot + 1 }, (_, i) => ot + i);
  const stoinosti = REDOVE.map((r) => koloni.map((h) => vs.filter((v) => denOtSedmicata(v.den) === r && v.chas === h).length));

  const izvesten = vs.filter((v) => v.izhod !== "drugo");
  const vdignali = (xs: typeof vs) => xs.filter((v) => v.izhod === "chuhme" || v.izhod === "otkaz").length;
  const poChas = koloni
    .map((h) => ({ h, xs: izvesten.filter((v) => v.chas === h) }))
    .filter((x) => x.xs.length >= MIN_ZA_CHAS)
    .map((x) => ({ h: x.h, n: x.xs.length, dyal: dyal(vdignali(x.xs), x.xs.length) }))
    .sort((a, b) => b.dyal - a.dyal || b.n - a.n);
  const obshtDyal = dyal(vdignali(izvesten), izvesten.length);

  const izhodi = (Object.keys(IMENA) as Izhod[])
    .map((k) => ({ ...IMENA[k], stoinost: vs.filter((v) => v.izhod === k).length }))
    .filter((x) => x.stoinost > 0)
    .sort((a, b) => b.stoinost - a.stoinost);

  return {
    obshto: vs.length,
    karta: {
      zaglavie: !vs.length
        ? "Още няма записани обаждания"
        : poChas.length >= 2 && poChas[0].dyal > poChas[poChas.length - 1].dyal
          ? `Най-често вдигат около ${poChas[0].h}${NBSP}ч: ${procent(poChas[0].dyal, 0)} от ${broi(poChas[0].n, "обаждане", "обаждания")}`
          : `${broi(vs.length, "обаждане", "обаждания")} за ${dni(nazad)}`,
      pod: "Цветът е колко звъним по ден и час, последните 8 седмици. Колко вдигат във всеки час е в „Числата“.",
      redove: IMENA_DNI, redovePalni: IMENA_PALNI,
      kolony: koloni.map(String), kolonyPalni: koloni.map((h) => `${h} ч`),
      stoinosti,
      sega: { red: REDOVE.indexOf(denOtSedmicata(dnes)), kolona: Number(chasSofia(now).slice(0, 2)) - ot },
      tablica: {
        kolony: ["Час", "Обаждания", "Вдигнали"],
        redove: koloni.map((h, i) => {
          const xs = izvesten.filter((v) => v.chas === h);
          return [`${h} ч`, suma(stoinosti.map((r) => r[i])), xs.length ? procent(dyal(vdignali(xs), xs.length), 0) : "няма"];
        }),
      } as Tablica,
    },
    izhodi: {
      zaglavie: izvesten.length ? `Вдигат на ${procent(obshtDyal, 0)} от обажданията` : "Още няма записан изход",
      pod: `${broi(vs.length, "обаждане", "обаждания")} за последните 8 седмици.`,
      lenti: izhodi.map((x) => ({ ime: x.ime, stoinost: x.stoinost, vtora: procent(dyal(x.stoinost, vs.length), 0), cvyat: x.cvyat })),
    },
  };
}
