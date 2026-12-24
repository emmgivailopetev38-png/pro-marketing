import { broi, dataKratka, denNomer, denOtNomer, dni, dyal, procent } from "@/lib/viz/format";
import { denSData, poDniIIztochnik, suma, type Tablica } from "./obshto";

export type MetaRed = { form_name: string | null; campaign_name: string | null; imported_at: string; created_time: string | null };

/** Толкова лийда зарежда /admin/leads. */
export const GRANITSA_META = 200;

const slovom = (n: number) => ["", "Един ден", "Два дни", "Три дни", "Четири дни", "Пет дни"][n] ?? dni(n);

/** Лийдовете от Meta по дни. Ако са заредени само последните 200, дните преди най-стария не се рисуват. */
export function metaPoDni(rows: readonly MetaRed[], dnes: number, kolko = 30) {
  const dniTe = rows.map((r) => denNomer(r.created_time ?? r.imported_at)).filter((d) => d !== null && d <= dnes) as number[];
  if (!dniTe.length) return null;
  const otryazano = rows.length >= GRANITSA_META;
  const naiStar = Math.min(...dniTe);
  /* При отрязан списък най-старият ден е непълен, затова се тръгва от следващия. */
  const ot = Math.min(dnes, Math.max(dnes - kolko + 1, otryazano ? naiStar + 1 : dnes - kolko + 1));
  const n = dnes - ot + 1;
  const broiki = Array.from({ length: n }, (_, i) => dniTe.filter((d) => d === ot + i).length);
  const obshto = suma(broiki);
  const pulni = broiki.slice(0, -1);
  const sredno = pulni.length ? suma(pulni) / pulni.length : 0;
  const bez = dnes - Math.max(...dniTe);
  const srednoTekst = (Math.round(sredno * 10) / 10).toString().replace(".", ",");
  /* Под един на ден средното не говори нищо, тогава казваме общия брой. */
  const temp = sredno >= 1 ? `, средно идват по ${srednoTekst} на ден` : `, ${obshto} за ${dni(n)}`;
  return {
    zaglavie: bez >= 1 ? `${slovom(bez)} без нов лийд${temp}` : `${broi(broiki[n - 1], "нов лийд", "нови лийда")} днес${temp}`,
    pod: `${broi(obshto, "лийд", "лийда")} за ${dni(n)}.${otryazano ? ` Сметнато от последните ${GRANITSA_META} заредени.` : ""}`,
    obshto,
    sredno: pulni.length >= 3 && sredno >= 1 ? { stoinost: sredno, nadpis: `средно ${srednoTekst}` } : undefined,
    stalbove: broiki.map((b, i) => ({ ime: denSData(ot + i), kratko: dataKratka(denOtNomer(ot + i)), stoinosti: [b] })),
    tablica: { kolony: ["Ден", "Лийдове"], redove: broiki.map((b, i) => [denSData(ot + i), b]).reverse() } as Tablica,
  };
}

/** От коя форма (или кампания, ако формата липсва) идват заредените лийдове. */
export function metaPoForma(rows: readonly MetaRed[]) {
  const m = new Map<string, number>();
  for (const r of rows) {
    const ime = (r.form_name ?? r.campaign_name)?.trim() || "без име на форма";
    m.set(ime, (m.get(ime) ?? 0) + 1);
  }
  const vs = [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "bg"));
  return {
    zaglavie: !vs.length ? "Още няма лийдове" : vs.length === 1 ? `Всички идват от „${vs[0][0]}“` : `${procent(dyal(vs[0][1], rows.length), 0)} идват от „${vs[0][0]}“`,
    pod: rows.length >= GRANITSA_META ? `Последните ${rows.length} лийда по форма.` : `${broi(rows.length, "лийд", "лийда")} по форма.`,
    lenti: vs.map(([ime, b]) => ({ ime, stoinost: b, vtora: procent(dyal(b, rows.length), 0), href: "#posledni-liidove" })),
  };
}

export type NovRed = { created_at: string; source: string | null };

/**
 * Новите контакти по ден и източник. Страницата брои последните 7 × 24 часа, а те започват
 * по средата на един ден: графиката тръгва от него (`otIso`), за да е сборът същият като в кутията горе.
 */
export function noviPoDni(rows: readonly NovRed[], dnes: number, otIso: string) {
  const ot = Math.min(dnes, denNomer(otIso) ?? dnes - 7);
  const d = poDniIIztochnik(rows.map((r) => ({ den: denNomer(r.created_at) ?? -1, source: r.source })), ot, dnes);
  const period = `последните ${dni(7)}`;
  const naj = d.serii[0];
  return {
    ...d,
    zaglavie: !d.obshto
      ? `Няма нови за ${period}`
      : d.serii.length === 1
        ? `${broi(d.obshto, "нов човек", "нови души")} за ${period}, източник: ${naj.ime}`
        : `${broi(d.obshto, "нов човек", "нови души")} за ${period}, най-много от ${naj.ime} (${naj.broi})`,
    pod: `От полунощ: ${d.poDni[d.poDni.length - 1]}. Загубените не се броят, както и в списъка долу.`,
    tablica: tablicaPoIztochnik(d),
  };
}

export function tablicaPoIztochnik(d: ReturnType<typeof poDniIIztochnik>): Tablica {
  return { kolony: ["Ден", ...d.serii.map((s) => s.ime), "Общо"], redove: d.stalbove.map((s, i) => [s.ime, ...s.stoinosti, d.poDni[i]]).reverse() };
}
