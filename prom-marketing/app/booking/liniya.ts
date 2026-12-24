/* Разделя стъпките от BOOKING_SEO на „в разговора“ (имат минути в името:
   „Следващите 30: къде изтича времето“) и „след разговора“. Минутите и имената
   идват от самия текст, за да не се разминават. */
export type Stapka = { name: string; text: string };
export type Otsechka = { minuti: number; ime: string; ot: number; do: number };

export function otsechki(steps: readonly Stapka[]): Otsechka[] {
  let ot = 0;
  return steps.flatMap((s) => {
    const m = /^[^:]*?(\d+)[^:]*:\s*(.+)$/.exec(s.name);
    if (!m) return [];
    const minuti = Number(m[1]);
    const o = { minuti, ime: m[2].charAt(0).toUpperCase() + m[2].slice(1), ot, do: ot + minuti };
    ot += minuti;
    return [o];
  });
}
