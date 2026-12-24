/** Моментната снимка на кампаниите → ленти по разход и поток показвания → кликове → лийдове. */
import type { LentaEtap } from "@/components/admin/viz/RekaLenta";
import type { Lenta } from "@/components/admin/viz/Lenti";
import { broi, chislo, dataKratka, denSofia, dyal, procent } from "@/lib/viz/format";

import { pari, PRAG_LIID } from "./pari";

export type Kampaniya = {
  campaign_name: string | null;
  effective_status: string | null;
  amount_spent_cents: number | null;
  impressions: number | null;
  clicks: number | null;
  leads: number | null;
  cpl_usd: number | null;
  currency: string | null;
  date_range_start: string | null;
  date_range_end: string | null;
  synced_at: string | null;
};

export type LentiValuta = {
  valuta: string;
  zaglavie: string;
  pod: string;
  lenti: Lenta[];
  redove: (string | number)[][];
};

export type Potok = { zaglavie: string; pod: string; etapi: LentaEtap[]; redove: (string | number)[][] };

const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
/* Страницата пише всичко в долари; без посочена валута приемаме същото. */
const valutaNa = (c: Kampaniya) => c.currency || "USD";

function sastoyanie(c: Kampaniya): { ime: string; href?: string } {
  if (c.effective_status === "ACTIVE") return { ime: "активна", href: "#aktivni" };
  if (c.effective_status === "PAUSED") return { ime: "на пауза", href: "#pauzirani" };
  return { ime: "друг статус" };
}

/** Период и синхронизация, както ги носят редовете. */
export function periodNa(kampanii: Kampaniya[]): string {
  const periodi = new Set(kampanii.map((c) => (c.date_range_start && c.date_range_end ? `${c.date_range_start}|${c.date_range_end}` : "")));
  const sync = kampanii.map((c) => c.synced_at ?? "").sort().at(-1);
  let period = "";
  if (periodi.size === 1 && !periodi.has("")) {
    const [ot, kraj] = [...periodi][0].split("|");
    period = `Период ${dataKratka(ot)} – ${dataKratka(kraj)}`;
  } else if (periodi.size > 1) period = "Периодите на кампаниите са различни";
  return [period, sync ? `синхронизирано ${dataKratka(denSofia(sync))}` : ""].filter(Boolean).join(" · ");
}

export function lentiPoValuti(kampanii: Kampaniya[]): LentiValuta[] {
  const poValuta = new Map<string, Kampaniya[]>();
  for (const c of kampanii) poValuta.set(valutaNa(c), [...(poValuta.get(valutaNa(c)) ?? []), c]);

  return [...poValuta.entries()]
    .map(([valuta, spisak]) => {
      const redovi = spisak
        .map((c) => {
          const razhod = num(c.amount_spent_cents) / 100;
          const liidove = num(c.leads);
          const cena = c.cpl_usd ?? (liidove > 0 ? razhod / liidove : null);
          /* скъпо: цена над прага, или вече похарчен цял праг без нито един лийд */
          const skapo = razhod > 0 && (cena !== null ? cena >= PRAG_LIID : razhod >= PRAG_LIID);
          return { ime: c.campaign_name || "Без име", razhod, liidove, cena, skapo, st: sastoyanie(c) };
        })
        .filter((r) => r.razhod > 0 || r.liidove > 0)
        .sort((a, b) => b.razhod - a.razhod);
      const bez = spisak.length - redovi.length;
      const skapi = redovi.filter((r) => r.skapo).length;
      const bezLiid = redovi.filter((r) => r.skapo && r.cena === null).length;
      const naiMnogo = [...redovi].sort((a, b) => b.liidove - a.liidove)[0];
      const obshto = redovi.reduce((s, r) => s + r.razhod, 0);

      let zaglavie: string;
      if (!redovi.length) zaglavie = "Още няма разход по кампаниите";
      else if (skapi) zaglavie = `${skapi} от ${broi(redovi.length, "кампания", "кампании")} ${skapi === 1 ? "е" : "са"} над ${pari(PRAG_LIID, valuta)}${bezLiid ? (bezLiid === skapi ? " без нито един лийд" : " на лийд или без лийд") : " на лийд"}`;
      else if (naiMnogo.liidove > 0) zaglavie = `Най-много лийдове носи „${naiMnogo.ime}“: ${chislo(naiMnogo.liidove)}${naiMnogo.cena !== null ? ` по ${pari(naiMnogo.cena, valuta, 2)}` : ""}`;
      else zaglavie = `Още няма лийд, разходът е ${pari(obshto, valuta)}`;

      return {
        valuta,
        obshto,
        zaglavie,
        pod: [`Дължината е разходът, общо ${pari(obshto, valuta)}`, bez ? `${broi(bez, "кампания", "кампании")} без разход ${bez === 1 ? "не е" : "не са"} тук` : "", periodNa(spisak)]
          .filter(Boolean)
          .join(" · "),
        lenti: redovi.map((r) => ({
          ime: r.ime,
          pod: [r.st.ime, broi(r.liidove, "лийд", "лийда"), r.skapo ? "скъпо" : ""].filter(Boolean).join(" · "),
          stoinost: r.razhod,
          vtora: r.cena !== null ? `${pari(r.cena, valuta, 2)} на лийд` : "без лийд",
          cvyat: r.skapo ? "var(--viz-trevoga)" : "var(--viz-razhod)",
          href: r.st.href,
        })),
        redove: redovi.map((r) => [r.ime, r.st.ime, pari(r.razhod, valuta, 2), r.liidove, r.cena !== null ? pari(r.cena, valuta, 2) : "няма"]),
      };
    })
    .sort((a, b) => b.lenti.length - a.lenti.length)
    .map((g) => ({ valuta: g.valuta, zaglavie: g.zaglavie, pod: g.pod, lenti: g.lenti, redove: g.redove }));
}

/** Трите числа идват от същите редове, тоест за същите кампании и периоди. Без показвания няма поток. */
export function reklamenPotok(kampanii: Kampaniya[]): Potok | null {
  const s = kampanii.reduce(
    (a, c) => ({ pokazvaniya: a.pokazvaniya + num(c.impressions), klikove: a.klikove + num(c.clicks), liidove: a.liidove + num(c.leads) }),
    { pokazvaniya: 0, klikove: 0, liidove: 0 },
  );
  if (s.pokazvaniya <= 0) return null;
  const ctr = dyal(s.klikove, s.pokazvaniya);
  const kam = dyal(s.liidove, s.klikove);
  const zaglavie =
    s.klikove > 0
      ? `${procent(ctr, 2)} от показванията стават клик, ${procent(kam)} от кликовете стават лийд`
      : `${broi(s.pokazvaniya, "показване", "показвания")} и нито един клик`;
  return {
    zaglavie,
    pod: [kampanii.length === 1 ? "Една кампания" : `Всички ${broi(kampanii.length, "кампания", "кампании")}, и спрените`, periodNa(kampanii)].filter(Boolean).join(" · "),
    etapi: [
      { kluch: "pokazvaniya", ime: "показвания", broi: s.pokazvaniya, cvyat: "var(--viz-voda)" },
      { kluch: "klikove", ime: "кликове", broi: s.klikove, pod: procent(ctr, 2), cvyat: "var(--viz-voda)" },
      { kluch: "liidove", ime: "лийдове", broi: s.liidove, pod: s.klikove > 0 ? procent(kam) : undefined, cvyat: "var(--viz-voda)" },
    ],
    redove: [
      ["Показвания", chislo(s.pokazvaniya), ""],
      ["Кликове", chislo(s.klikove), `${procent(ctr, 2)} от показванията`],
      ["Лийдове", chislo(s.liidove), s.klikove > 0 ? `${procent(kam)} от кликовете` : ""],
    ],
  };
}
