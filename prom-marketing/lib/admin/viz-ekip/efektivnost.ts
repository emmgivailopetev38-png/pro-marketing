/** „Моята ефективност“ → целите, по които страницата вече оцветява числата си, и чуванията по дни. */
import type { EfektivnostData } from "@/lib/crm/efektivnost-data";
import { broi, chislo, dataKratka, denNomer, procent } from "@/lib/viz/format";
import type { Grafika } from "./obshto";

export interface Tsel {
  ime: string;
  pod: string;
  stoinost: number;
  tsel: number;
  cvyat: string;
  href: string;
  podTsel: boolean;
}

const DOBRE = "var(--viz-voda)";
const LOSHO = "var(--viz-trevoga)";

/**
 * Трите цели са праговете, с които EfektivnostBoard вече оцветява:
 * обещания навреме ≥ 80 %; „недокоснати“ над 0 е червено (цел 100 %);
 * типично време до първо чуване ≤ 60 мин, тоест поне половината от чутите до час. Делът е от чутите:
 * таблото под графиката дели същия брой на всички нови лийдове, затова името казва от какво е.
 */
export function tseli(d: Pick<EfektivnostData, "promises" | "speed">): Grafika & { lenti: Tsel[] } {
  const lenti: Tsel[] = [];
  const dobavi = (ime: string, stoinost: number, tsel: number, podTsel: boolean, pod: string, href: string) =>
    lenti.push({ ime, stoinost, tsel, podTsel, pod, href, cvyat: podTsel ? LOSHO : DOBRE });

  if (d.promises.onTimePct !== null) {
    const p = d.promises.onTimePct;
    dobavi("Обещания навреме", p, 80, p < 80, "цел: 80 %", "/admin/follow-up");
  }
  if (d.speed.leads > 0) {
    const p = Math.round((d.speed.touched / d.speed.leads) * 100);
    dobavi("Нови хора, които сме чули", p, 100, d.speed.untouched > 0, "цел: всеки", "/ekip");
  }
  if (d.speed.touched > 0 && d.speed.medianMinutes !== null) {
    const p = Math.round((d.speed.within1h / d.speed.touched) * 100);
    dobavi("От чутите: до 1 час", p, 50, p < 50, `${chislo(d.speed.within1h)} от ${chislo(d.speed.touched)}, цел: половината`, "/ekip");
  }

  const slabi = lenti.filter((l) => l.podTsel);
  const zaglavie = !lenti.length
    ? "Още няма какво да се мери"
    : slabi.length === 0
      ? lenti.length === 1
        ? "Целта е изпълнена"
        : `Всичките ${lenti.length} цели са изпълнени`
      : `${slabi.length} от ${broi(lenti.length, "цел", "цели")} ${slabi.length === 1 ? "е" : "са"} под чертата`;
  return {
    zaglavie,
    izvod: `${zaglavie}. ${lenti.map((l) => `${l.ime}: ${procent(l.stoinost, 0)} при цел ${procent(l.tsel, 0)}`).join("; ")}.`,
    lenti,
    tablica: {
      kolony: ["Какво", "Сега", "Цел", "Спрямо целта"],
      redove: lenti.map((l) => [l.ime, procent(l.stoinost, 0), procent(l.tsel, 0), l.podTsel ? "под целта" : "изпълнена"]),
    },
    prazno: lenti.length ? null : "Още няма обещания със срок и нови лийдове за периода.",
  };
}

const uikend = (den: string): boolean => {
  const n = denNomer(den);
  return n !== null && (n + 3) % 7 >= 5;
};

/** Чуванията ден по ден, със средното на работен ден — същата сметка като на страницата. */
export function poDni(d: Pick<EfektivnostData, "perDay" | "workdays" | "mine">, dnes: string) {
  const obshto = d.mine.calls + d.mine.meetings;
  const s = d.perDay;
  const sChuvane = Math.min(d.workdays, s.filter((x) => x.n > 0 && !uikend(x.day)).length);
  const sredno = d.workdays > 0 ? obshto / d.workdays : 0;
  const ima = s.some((x) => x.n > 0);
  const zaglavie = ima ? `Чул си хора в ${chislo(sChuvane)} от ${broi(d.workdays, "работен ден", "работни дни")}` : "Още няма чувания за периода";
  const stalbove = s.map((x) => ({
    ime: dataKratka(x.day),
    kratko: dataKratka(x.day),
    stoinosti: uikend(x.day) ? [0, x.n] : [x.n, 0],
  }));
  const out: Grafika & { stalbove: typeof stalbove; sredno: number; nezavarshen: boolean } = {
    zaglavie,
    izvod: ima ? `${zaglavie}; средно ${chislo(sredno, 1)} на работен ден.` : `${zaglavie}.`,
    stalbove,
    sredno,
    nezavarshen: s.length > 0 && s[s.length - 1].day === dnes,
    tablica: { kolony: ["Ден", "Чувания"], redove: s.map((x) => [dataKratka(x.day), x.n]) },
    prazno: ima ? null : "Няма нито едно чуване за периода.",
  };
  return out;
}
