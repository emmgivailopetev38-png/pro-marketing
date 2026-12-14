/* Датите в демото. Всичко е чисто: получава датата отвън.
   На сървъра и при хидратацията се ползва REZERVNA_DATA, а истинската дата
   идва в браузъра след mount (виж useDnes в app/demo/firma/hooks.ts). */

export const REZERVNA_DATA = new Date(2026, 11, 15);

const MESECI = [
  "януари", "февруари", "март", "април", "май", "юни",
  "юли", "август", "септември", "октомври", "ноември", "декември",
];

const dve = (n: number) => String(n).padStart(2, "0");

export function datum(d: Date): string {
  return `${dve(d.getDate())}.${dve(d.getMonth() + 1)}.${d.getFullYear()}`;
}

/** Следващото 14-о число (срокът за ДДС декларацията), включително днес. */
export function ddsSrok(d: Date): Date {
  const s = new Date(d.getFullYear(), d.getMonth(), 14);
  return d.getDate() <= 14 ? s : new Date(d.getFullYear(), d.getMonth() + 1, 14);
}

export function dniDo(ot: Date, do_: Date): number {
  const a = Date.UTC(ot.getFullYear(), ot.getMonth(), ot.getDate());
  const b = Date.UTC(do_.getFullYear(), do_.getMonth(), do_.getDate());
  return Math.round((b - a) / 86_400_000);
}

export function slovoDni(n: number): string {
  return n === 1 ? "1 ден" : `${n} дни`;
}

/** Месецът, за който се събират документите (преди месеца на срока). */
export function mesecDokumenti(d: Date): { ime: string; den28: string } {
  const srok = ddsSrok(d);
  const m = new Date(srok.getFullYear(), srok.getMonth() - 1, 28);
  return { ime: MESECI[m.getMonth()], den28: datum(m) };
}

export function datumSrok(d: Date): string {
  const s = ddsSrok(d);
  return `${s.getDate()} ${MESECI[s.getMonth()]}`;
}
