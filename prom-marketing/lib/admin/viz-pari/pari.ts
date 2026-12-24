/** /admin/pari: месеците по банката и падежите напред. Числата са готовите от lib/crm/pari. */
import type { VremeTochka } from "@/components/admin/viz/VremeLiniya";
import type { VizTablica } from "@/components/admin/viz/VizRamka";
import { optimizationSignals, type Upcoming } from "@/lib/crm/pari";
import type { PariOverview } from "@/lib/crm/pari-data";
import { broi, dataKratka, evro, mesec, preDni } from "@/lib/viz/format";
import { edroOstanali, linkMesec, ogledalo, opitay, prozorec, sbor, type Edro, type Ogledalo } from "./obshto";

/** Колко месеца стоят в таблиците на страницата (както досега). */
export const MESECI_TABLICA = 6;

/** Колко месеца да зареди loadPari, за да стигне и за графиката. Месецът е като в loadPari (UTC). */
export function meseciZaZarezhdane(now: Date): number {
  /* Извън предпазителя е, защото зареждането е и за таблиците: при грешка се зарежда колкото досега. */
  return opitay("meseci", () => Math.max(MESECI_TABLICA, prozorec(now.toISOString().slice(0, 7)).meseci.length)) ?? MESECI_TABLICA;
}

/**
 * Това, което таблиците и сигналите виждаха при loadPari(6): последните 6 месеца, нищо повече.
 * Без това „Възможно двойно плащане“ щеше да започне да рови и в по-старите месеци.
 */
export function zaTablicite(d: PariOverview, n = MESECI_TABLICA): PariOverview {
  if (d.months.length <= n) return d;
  /* Храни старите таблици: при грешка те излизат с всички заредени месеци, вместо да паднат. */
  return (
    opitay("tablicite", () => {
      const months = d.months.slice(-n);
      const movements = d.movements.filter((m) => m.occurred_on >= `${months[0]}-01`);
      return { ...d, months, summaries: d.summaries.slice(-n), movements, signals: optimizationSignals(d.debts, movements, d.today) };
    }) ?? d
  );
}

/** Базата връща най-много 1 000 реда наведнъж, най-новите първи. */
const PARCHE = 1000;

export type PariViz = { edro: Edro; pod: string; ogledalo: Ogledalo };

export function pariMeseci(d: Pick<PariOverview, "months" | "summaries" | "movements">): PariViz {
  const posleden = d.months[d.months.length - 1];
  const p = prozorec(posleden);
  const ima = (m: string) => {
    const s = d.summaries.find((x) => x.month === m);
    return !!s && (s.clientIncome !== 0 || s.out !== 0 || s.otherIn !== 0);
  };
  /* Ако редовете са ударили тавана, най-старият месец е непълен и не се показва. */
  const n = d.movements.length;
  const naiStar = n > 0 && n % PARCHE === 0 ? d.movements.reduce((a, m) => (m.occurred_on < a ? m.occurred_on : a), d.movements[0].occurred_on).slice(0, 7) : "";
  const parvi = p.meseci.find((m) => m > naiStar && ima(m));
  const meseci = parvi ? p.meseci.filter((m) => m >= parvi) : [posleden];
  const og = ogledalo(
    meseci.map((m) => {
      const s = d.summaries.find((x) => x.month === m);
      return { mesec: m, vlezli: s?.clientIncome ?? 0, izlezli: s?.out ?? 0, prazen: !ima(m) };
    }),
    { vlezli: "От клиенти", izlezli: "Излезли", ostatak: "Резултат" },
    linkMesec,
  );
  const cyal = meseci.length === p.meseci.length;
  const koga = cyal ? p.koga : meseci.length === 1 ? `през ${mesec(posleden, true)}` : `от ${mesec(meseci[0], true)} насам`;
  const bez = parvi && !ima(posleden) ? ` За ${mesec(posleden, true)} още няма движения.` : "";
  const otkade = cyal || !parvi ? "" : ` Преди ${mesec(meseci[0], true)} няма пълни извлечения.`;
  return {
    edro: edroOstanali(og.ostanali, koga),
    pod: `По банката на фирмата: от клиенти ${evro(og.vlezli)}, излезли ${evro(og.izlezli)}. Кредит, внесен кеш и преводи между сметките не са приход, а тегленето в брой е излязло.${otkade}${bez}`,
    ogledalo: og,
  };
}

export type PadezhiViz = { zaglavie: string; pod: string; tochki: VremeTochka[]; tablica: VizTablica; obshto: number };

export function padezhi(upcoming: readonly Upcoming[]): PadezhiViz {
  const obshto = sbor(upcoming, (u) => u.amount);
  const kasni = upcoming.filter((u) => u.daysLeft < 0);
  const parvo = upcoming.find((u) => u.daysLeft >= 0);
  const napred = parvo ? `${parvo.debt.name} е ${preDni(-parvo.daysLeft)}` : "";
  return {
    obshto,
    zaglavie: kasni.length
      ? `${broi(kasni.length, "падеж е минал", "падежа са минали")}: ${evro(sbor(kasni, (u) => u.amount))}`
      : upcoming.length
        ? `${evro(obshto)} за плащане до 31 дни`
        : "Няма падежи до 31 дни",
    pod: [kasni.length ? `Общо ${evro(obshto)} до 31 дни.` : "", napred ? `Най-близо: ${napred}.` : "", "Площта на кръга е сумата."].filter(Boolean).join(" "),
    tochki: upcoming.map((u) => ({ data: u.date, ime: u.debt.name, suma: u.amount, losho: u.daysLeft < 0, href: "#padezhi" })),
    tablica: {
      kolony: ["Падеж", "Какво", "Чие", "Сума"],
      redove: upcoming.map((u) => [`${dataKratka(u.date, true)}, ${preDni(-u.daysLeft)}`, u.debt.name, u.debt.owner === "company" ? "фирма" : "лично", evro(u.amount, 2)]),
    },
  };
}
