// Как се прави ред от сметката: опаковки, бройки, линейни метри, труд.

import { imeMarka, TRUD, type Produkt } from "./danni";
import { chislo } from "./format";
import type { BrokerRed, SmetkaGrupa, SmetkaRed } from "./tipove";

export const r2 = (n: number) => Math.round(n * 100) / 100;

// 2,22 · 5 · 2,5: без излишни нули
export function kr(n: number): string {
  const x = r2(n);
  if (Number.isInteger(x)) return chislo(x, 0);
  if (Math.abs(x * 10 - Math.round(x * 10)) < 1e-9) return chislo(x, 1);
  return chislo(x, 2);
}

const OPAKOVKI: Record<string, [string, string, string]> = {
  // ед. ч., мн. ч., „в …“
  пакет: ["пакет", "пакета", "пакет"],
  кутия: ["кутия", "кутии", "кутия"],
  ролка: ["ролка", "ролки", "ролка"],
  лайсна: ["лайсна", "лайсни", "лайсна"],
  лист: ["лист", "листа", "лист"],
  чувал: ["чувал", "чувала", "чувал"],
  торба: ["торба", "торби", "торба"],
  кофа: ["кофа", "кофи", "кофа"],
};

function opakovka(p: Produkt): [string, string, string] {
  const w = p.edinica.split(" ")[0];
  return OPAKOVKI[w] ?? [p.edinica, p.edinica, p.edinica];
}

// Мерната единица до числото: 1 лист · 3 листа · 46 точки · 3 компл.
const MN: Record<string, [string, string]> = { лист: ["лист", "листа"], ролка: ["ролка", "ролки"], точка: ["точка", "точки"], комплект: ["компл.", "компл."] };
function edMn(n: number, e: string): string {
  const f = MN[e];
  return f ? (n === 1 ? f[0] : f[1]) : e;
}

export type Osnova = { id: string; grupa: SmetkaGrupa; broker: BrokerRed; kade: string; linii: string[] };

function sProdukt(o: Osnova, p: Produkt, ime?: string): Pick<SmetkaRed, "id" | "grupa" | "broker" | "ime" | "marka" | "kod" | "kade"> {
  return { id: o.id, grupa: o.grupa, broker: o.broker, ime: ime ?? p.ime, marka: imeMarka(p), kod: p.kod, kade: o.kade };
}

// Продукт, който се купува на цели опаковки; nuzhno е в мерката на опаковката (кв. м, л, кг, м).
export function redOpakovka(o: Osnova, p: Produkt, nuzhno: number): SmetkaRed {
  const op = p.opakovka ?? 1;
  const n = Math.max(1, Math.ceil(nuzhno / op - 1e-9));
  const [ed, mn, v] = opakovka(p);
  const forma = n === 1 ? ed : mn;
  const lista = p.cenaZa === "лист";
  const merka = lista ? "кв. м" : p.cenaZa === "л. м" ? "м" : p.cenaZa;
  const kolichestvo = lista ? n : r2(n * op);
  return {
    ...sProdukt(o, p),
    kolichestvo,
    edinica: edMn(kolichestvo, p.cenaZa),
    kupuvane: `${n} ${forma} по ${kr(op)} ${merka}`,
    kakSmetnato: [...o.linii, `÷ ${kr(op)} ${merka} в ${v} = ${n} ${forma}`],
    ot: r2(kolichestvo * p.ot),
    do: r2(kolichestvo * p.do),
  };
}

// Бройки (или комплекти, или л. м).
export function redBroi(o: Osnova, p: Produkt, n: number, ime?: string): SmetkaRed {
  return {
    ...sProdukt(o, p, ime),
    kolichestvo: r2(n),
    edinica: edMn(n, p.cenaZa),
    kakSmetnato: o.linii,
    ot: r2(n * p.ot),
    do: r2(n * p.do),
  };
}

export type TrudKlyuch = keyof typeof TRUD;

export function redTrud(o: Osnova, k: TrudKlyuch, kolichestvo: number, ime?: string): SmetkaRed {
  const t = TRUD[k];
  return {
    id: o.id,
    grupa: o.grupa,
    broker: o.broker,
    ime: ime ?? t.ime,
    kade: o.kade,
    kolichestvo: r2(kolichestvo),
    edinica: edMn(kolichestvo, t.za),
    kakSmetnato: o.linii,
    ot: r2(kolichestvo * t.ot),
    do: r2(kolichestvo * t.do),
  };
}

export const sbor = (ch: number[]) => ch.map((x) => chislo(x)).join(" + ");
