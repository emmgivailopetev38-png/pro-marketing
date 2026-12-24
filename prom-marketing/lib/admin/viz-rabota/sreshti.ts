import { broi, chasSofia, dataKratka, denNomer, denOtNomer, preDni } from "@/lib/viz/format";
import { denSData, kadeEMaks, suma, type Tablica } from "./obshto";

export type SreshtaRed = {
  attendee_name: string;
  scheduled_at: string;
  duration_minutes: number;
  status: string;
  business: string | null;
  meeting_url?: string | null;
};

const link = (u: string | null | undefined) => (u && /^https:\/\//.test(u) ? u : undefined);

/** Днешните срещи по часове. Отказаните не влизат; неявилият се остава, с дума. */
export function dnesPoChasove(rows: readonly SreshtaRed[], now: Date) {
  const dnes = denNomer(now);
  const vs = rows
    .filter((r) => r.status !== "cancelled" && denNomer(r.scheduled_at) === dnes)
    .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
  const sledva = vs.find((r) => r.status !== "no_show" && new Date(r.scheduled_at).getTime() >= now.getTime());
  const vHod = vs.findLast((r) => {
    const ot = new Date(r.scheduled_at).getTime();
    return r.status !== "no_show" && ot <= now.getTime() && now.getTime() < ot + (r.duration_minutes || 60) * 60_000;
  });
  const zaglavie = !vs.length
    ? "Днес няма срещи"
    : sledva
      ? `Днес: ${broi(vs.length, "среща", "срещи")}, следващата е в ${chasSofia(sledva.scheduled_at)} с ${sledva.attendee_name}`
      : vHod
        ? `Днес: ${broi(vs.length, "среща", "срещи")}, сега тече тази с ${vHod.attendee_name}`
        : `Днес: ${broi(vs.length, "среща", "срещи")}, всички са минали`;
  return {
    zaglavie,
    sega: chasSofia(now),
    sreshti: vs.map((r) => ({
      chas: chasSofia(r.scheduled_at),
      ime: r.attendee_name,
      firma: r.status === "no_show" ? "не се яви" : (r.business ?? undefined),
      minuti: r.duration_minutes,
      href: link(r.meeting_url),
    })),
  };
}

/** Срещите по дни от днес за следващата седмица. */
export function sedmicaNapred(rows: readonly SreshtaRed[], now: Date, kolko = 7) {
  const dnes = denNomer(now) ?? 0;
  const vs = rows.filter((r) => r.status !== "cancelled" && r.status !== "no_show" && new Date(r.scheduled_at).getTime() >= now.getTime());
  const dniTe = Array.from({ length: kolko }, (_, i) => ({ den: dnes + i, s: vs.filter((r) => denNomer(r.scheduled_at) === dnes + i).sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at)) }));
  const broiki = dniTe.map((d) => d.s.length);
  const obshto = suma(broiki);
  const naj = kadeEMaks(broiki);
  const poKasno = vs.filter((r) => (denNomer(r.scheduled_at) ?? 0) >= dnes + kolko).length;
  return {
    zaglavie: obshto
      ? `${broi(obshto, "предстояща среща", "предстоящи срещи")} до ${dataKratka(denOtNomer(dnes + kolko - 1))}${obshto > 1 && broiki[naj] > 1 ? `, най-много ${naj <= 1 ? preDni(-naj) : `на ${denSData(dnes + naj)}`}` : ""}`
      : `Няма предстоящи срещи до ${dataKratka(denOtNomer(dnes + kolko - 1))}`,
    pod: poKasno ? `За по-късно: ${poKasno}.` : undefined,
    obshto,
    stalbove: dniTe.map((d) => ({ ime: denSData(d.den), kratko: d.den === dnes ? "днес" : denSData(d.den).split(" ")[0] + " " + denOtNomer(d.den).slice(8).replace(/^0/, ""), stoinosti: [d.s.length] })),
    tablica: {
      kolony: ["Кога", "Кой", "Фирма"],
      redove: dniTe.flatMap((d) => d.s.map((r) => [`${denSData(d.den)}, ${chasSofia(r.scheduled_at)}`, r.attendee_name, r.business ?? ""])),
    } as Tablica,
  };
}
