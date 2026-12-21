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

/** 14-о число; ако е събота или неделя, срокът е първият работен ден след него (празниците не се смятат). */
function srokVMesec(god: number, mesec: number): Date {
  const s = new Date(god, mesec, 14);
  const den = s.getDay();
  return den === 6 ? new Date(god, mesec, 16) : den === 0 ? new Date(god, mesec, 15) : s;
}

/** Следващият срок за ДДС декларацията, включително днес. */
export function ddsSrok(d: Date): Date {
  const dnes = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const tozi = srokVMesec(d.getFullYear(), d.getMonth());
  return dnes <= tozi ? tozi : srokVMesec(d.getFullYear(), d.getMonth() + 1);
}

export function dniDo(ot: Date, do_: Date): number {
  const a = Date.UTC(ot.getFullYear(), ot.getMonth(), ot.getDate());
  const b = Date.UTC(do_.getFullYear(), do_.getMonth(), do_.getDate());
  return Math.round((b - a) / 86_400_000);
}

export function slovoDni(n: number): string {
  return n === 0 ? "днес" : n === 1 ? "1 ден" : `${n} дни`;
}

/** Месецът, за който се събират документите (преди месеца на срока). */
export function mesecDokumenti(d: Date): { ime: string; den28: string } {
  const srok = ddsSrok(d);
  const m = new Date(srok.getFullYear(), srok.getMonth() - 1, 28);
  // Фактурата никога не е с бъдеща дата: ако 28-о още не е минало, датата ѝ е вчера.
  const dnes = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const f = m < dnes ? m : new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
  return { ime: MESECI[m.getMonth()], den28: datum(f) };
}

export function datumSrok(d: Date): string {
  const s = ddsSrok(d);
  return `${s.getDate()} ${MESECI[s.getMonth()]}`;
}
