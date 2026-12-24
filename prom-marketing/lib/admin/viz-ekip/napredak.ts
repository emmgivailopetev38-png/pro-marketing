/** „Напредък на екипа“ → хората един под друг в един мащаб и обажданията по дни. */
import type { NapredakAll, PersonNapredak } from "@/lib/team/napredak-rules";
import { broi, chislo, dataKratka } from "@/lib/viz/format";
import { parvoIme, type Grafika } from "./obshto";

export interface ChovekLenta {
  ime: string;
  stoinost: number;
  vtora: string;
  href: string;
}

const promyana = (v: number | null): string => (v === null ? "ново" : v === 0 ? "без промяна" : `${v > 0 ? "▲" : "▼"} ${Math.abs(v)} %`);

const period = (days: number): string => (days === 1 ? "днес" : `за ${days} дни`);

/** Хората, за които тези три числа значат нещо (без доставка/маркетинг, ако нямат нито едно). */
export function zaSravnenie(people: PersonNapredak[]): PersonNapredak[] {
  return people
    .filter((p) => {
      const vanshni = p.person.role === "delivery" || p.person.role === "marketing";
      return !vanshni || p.cur.volume.calls > 0 || p.cur.meetings.booked > 0;
    })
    .sort((a, b) => b.cur.volume.calls - a.cur.volume.calls || b.cur.meetings.booked - a.cur.meetings.booked);
}

export function sravnenie(all: Pick<NapredakAll, "people" | "days">, who: string | null) {
  const hora = zaSravnenie(all.people);
  const lenti = (stoinost: (p: PersonNapredak) => number, delta: (p: PersonNapredak) => number | null): ChovekLenta[] =>
    hora.map((p) => ({
      ime: p.person.name + (p.person.key === who ? " · показан" : ""),
      stoinost: stoinost(p),
      vtora: promyana(delta(p)),
      href: `/admin/napredak?d=${all.days}&who=${p.person.key}#detail`,
    }));
  const obshto = hora.reduce((s, p) => s + p.cur.volume.calls, 0);
  const sreshti = hora.reduce((s, p) => s + p.cur.meetings.booked, 0);
  const parvi = hora[0];
  const zaglavie =
    obshto > 0 && parvi
      ? `${parvoIme(parvi.person.name)} води по обаждания: ${chislo(parvi.cur.volume.calls)} от ${chislo(obshto)} ${period(all.days)}`
      : sreshti > 0
        ? `${broi(sreshti, "записана среща", "записани срещи")} ${period(all.days)}, без обаждания`
        : `Още няма обаждания ${period(all.days)}`;
  const out: Grafika & { obazhdania: ChovekLenta[]; govorihme: ChovekLenta[]; sreshti: ChovekLenta[] } = {
    zaglavie,
    izvod: `${zaglavie}.`,
    obazhdania: lenti((p) => p.cur.volume.calls, (p) => p.deltas.calls),
    govorihme: lenti((p) => p.cur.volume.talked, (p) => p.deltas.talked),
    sreshti: lenti((p) => p.cur.meetings.booked, (p) => p.deltas.meetings),
    tablica: {
      kolony: ["Кой", "Обаждания", "Говорихме", "Записани срещи"],
      redove: hora.map((p) => [p.person.name, p.cur.volume.calls, p.cur.volume.talked, p.cur.meetings.booked]),
    },
    prazno: hora.some((p) => p.cur.volume.calls + p.cur.volume.talked + p.cur.meetings.booked > 0)
      ? null
      : `Още никой няма обаждания и срещи ${period(all.days)}.`,
  };
  return out;
}

const CVETOVE = ["var(--reka-1)", "var(--reka-3)", "var(--viz-ink)", "var(--viz-neutral)"];

/** Обажданията по дни от дневния отчет (последните 10 дни), натрупани по човек. */
export function obazhdaniaPoDni(all: Pick<NapredakAll, "people">, dnes: string) {
  const s = all.people
    .map((p) => ({ ime: p.person.name, daily: p.daily, obshto: p.daily.reduce((a, r) => a + r.calls, 0) }))
    .filter((p) => p.obshto > 0)
    .sort((a, b) => b.obshto - a.obshto);
  const otdelni = s.length > CVETOVE.length ? s.slice(0, CVETOVE.length - 1) : s;
  const ostanali = s.slice(otdelni.length);
  const imena = [...otdelni.map((p) => parvoIme(p.ime)), ...(ostanali.length ? ["Другите"] : [])];
  // daily е с най-новия отгоре → обръщаме, за да върви времето надясно.
  const dni = [...new Set(all.people.flatMap((p) => p.daily.map((r) => r.day)))].sort();
  const na = (p: (typeof s)[number], den: string) => p.daily.find((r) => r.day === den)?.calls ?? 0;
  const stalbove = dni.map((den) => ({
    ime: dataKratka(den),
    kratko: dataKratka(den),
    stoinosti: [...otdelni.map((p) => na(p, den)), ...(ostanali.length ? [ostanali.reduce((a, p) => a + na(p, den), 0)] : [])],
  }));
  const sbor = stalbove.map((x) => x.stoinosti.reduce((a, b) => a + b, 0));
  const obshto = sbor.reduce((a, b) => a + b, 0);
  const vrah = sbor.reduce((naj, v, i) => (v > sbor[naj] ? i : naj), 0);
  const zaglavie = obshto
    ? `${broi(obshto, "обаждане", "обаждания")} за последните ${dni.length} дни, най-много на ${stalbove[vrah].ime}: ${chislo(sbor[vrah])}`
    : "Няма обаждания в последните дни";
  const out: Grafika & { serii: { ime: string; cvyat: string }[]; stalbove: typeof stalbove; nezavarshen: boolean } = {
    zaglavie,
    izvod: `${zaglavie}.`,
    serii: imena.map((ime, i) => ({ ime, cvyat: CVETOVE[i] })),
    stalbove,
    nezavarshen: dni.length > 0 && dni[dni.length - 1] === dnes,
    tablica: { kolony: ["Ден", ...imena], redove: stalbove.map((x) => [x.ime, ...x.stoinosti]) },
    prazno: obshto ? null : "Няма обаждания в последните 10 дни.",
  };
  return out;
}
