/** Дневните справки за Meta → серии по акаунт и валута. Нищо не се събира между валути и акаунти. */
import { broi, dataKratka, denNomer, denOtNomer, dni, preDni } from "@/lib/viz/format";

import { pari, PRAG_LIID } from "./pari";

export type MetaRed = {
  report_date: string;
  spend: number | string | null;
  leads: number | string | null;
  currency: string | null;
  raw: Record<string, unknown> | null;
};

export type MetaDen = {
  den: string;
  ime: string;
  razhod: number;
  liidove: number;
  /** разход ÷ лийдове за деня; без лийд няма цена */
  cena: number | null;
  imaSpravka: boolean;
};

export type MetaGrupa = {
  kluch: string;
  valuta: string;
  /** чий е акаунтът: „Клиентски акаунт · Фирма Пример“ */
  ime: string;
  zaglavie: string;
  pod: string;
  dni: MetaDen[];
  /** последният ден е днешният и още тече */
  nezavarshen: boolean;
  razhod: number;
  liidove: number;
  cena: number | null;
  /** само за EUR и USD; за други валути прагът от 10 не значи същото */
  prag: number | null;
};

const PROZOREC = 30;
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const tekstOt = (v: unknown) => (typeof v === "string" ? v.trim() : "");

function akaunt(r: MetaRed): { kluch: string; ime: string; red: number; smetka: string } {
  const sobstvenik = tekstOt(r.raw?.account_owner);
  const smetka = tekstOt(r.raw?.account);
  if (sobstvenik === "own") return { kluch: "own", ime: "ProMarketing", red: 0, smetka };
  if (sobstvenik === "client") return { kluch: `client:${smetka}`, ime: "Клиентски акаунт", red: 1, smetka };
  return { kluch: `drug:${smetka}`, ime: "Без посочен акаунт", red: 2, smetka };
}

export function metaGrupi(redove: MetaRed[], dnes: string): { grupi: MetaGrupa[]; smeseni: number } {
  const grupi = new Map<string, { ime: string; red: number; valuta: string; smetki: Set<string>; redove: MetaRed[] }>();
  let smeseni = 0;
  for (const r of redove) {
    if (denNomer(r.report_date) === null) continue;
    const valuta = r.currency || "EUR";
    if (valuta === "MIXED") {
      smeseni++;
      continue;
    }
    const a = akaunt(r);
    const kluch = `${a.kluch}|${valuta}`;
    const g = grupi.get(kluch) ?? { ime: a.ime, red: a.red, valuta, smetki: new Set<string>(), redove: [] };
    if (a.smetka) g.smetki.add(a.smetka);
    g.redove.push(r);
    grupi.set(kluch, g);
  }

  const posledenNa = (rs: MetaRed[]) => Math.max(...rs.map((r) => denNomer(r.report_date)!));
  const obshtPosleden = Math.max(0, ...[...grupi.values()].map((g) => posledenNa(g.redove)));
  const dnesN = denNomer(dnes) ?? obshtPosleden;

  const gotovi = [...grupi.entries()]
    /* акаунт без справка от месец преди най-новата само пречи; редовете му остават в таблицата */
    .filter(([, g]) => obshtPosleden - posledenNa(g.redove) < PROZOREC)
    .map(([kluch, g]) => {
      const posleden = posledenNa(g.redove);
      const parvi = Math.min(...g.redove.map((r) => denNomer(r.report_date)!));
      const ot = Math.max(parvi, posleden - PROZOREC + 1);
      const poDni = new Map<number, { razhod: number; liidove: number }>();
      for (const r of g.redove) {
        const n = denNomer(r.report_date)!;
        if (n < ot) continue;
        const d = poDni.get(n) ?? { razhod: 0, liidove: 0 };
        d.razhod += num(r.spend);
        d.liidove += num(r.leads);
        poDni.set(n, d);
      }
      const dniSpisak: MetaDen[] = [];
      for (let n = ot; n <= posleden; n++) {
        const d = poDni.get(n);
        const razhod = Math.round((d?.razhod ?? 0) * 100) / 100;
        const liidove = d?.liidove ?? 0;
        const den = denOtNomer(n);
        dniSpisak.push({ den, ime: dataKratka(den), razhod, liidove, cena: d && liidove > 0 ? razhod / liidove : null, imaSpravka: !!d });
      }
      const razhod = Math.round(dniSpisak.reduce((s, d) => s + d.razhod, 0) * 100) / 100;
      const liidove = dniSpisak.reduce((s, d) => s + d.liidove, 0);
      const cena = liidove > 0 ? razhod / liidove : null;
      const prag = g.valuta === "EUR" || g.valuta === "USD" ? PRAG_LIID : null;
      const N = dniSpisak.length;

      let zaglavie: string;
      if (cena !== null && prag !== null && cena >= prag) zaglavie = `Лийдът излиза ${pari(cena, g.valuta, 2)}, над прага от ${pari(prag, g.valuta)}`;
      else if (cena !== null) zaglavie = `${broi(liidove, "лийд", "лийда")} по ${pari(cena, g.valuta, 2)} за ${dni(N)}`;
      else if (razhod > 0) zaglavie = `${pari(razhod, g.valuta)} разход и нито един лийд за ${dni(N)}`;
      else zaglavie = `Няма разход за ${dni(N)}`;

      const smetki = [...g.smetki].join(", ");
      const bez = dniSpisak.filter((d) => !d.imaSpravka).length;
      const ime = smetki ? `${g.ime} · ${smetki}` : g.ime;
      const pod = [
        ime,
        N > 1 ? `${dataKratka(denOtNomer(ot))} – ${dataKratka(denOtNomer(posleden))}` : dataKratka(denOtNomer(posleden)),
        `разход ${pari(razhod, g.valuta)}`,
        bez ? `${dni(bez)} без справка (празно място)` : "",
        dnesN - posleden > 1 ? `последна справка ${preDni(dnesN - posleden)}` : "",
      ]
        .filter(Boolean)
        .join(" · ");

      return {
        red: g.red,
        grupa: { kluch, valuta: g.valuta, ime, zaglavie, pod, dni: dniSpisak, nezavarshen: posleden === dnesN, razhod, liidove, cena, prag } satisfies MetaGrupa,
      };
    })
    .sort((a, b) => a.red - b.red || b.grupa.razhod - a.grupa.razhod);

  return { grupi: gotovi.map((x) => x.grupa), smeseni };
}
