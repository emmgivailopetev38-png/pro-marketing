/* Ограниченията в паметта на процеса, както при другите форми на сайта. На Vercel всяка
   инстанция брои отделно: спира бързото налучкване, а дневният лимит на записите е в базата. */

const broyach = new Map<string, { n: number; do: number }>();

/** true = надхвърлен. Всяко извикване се брои. */
export function nadLimit(klyuch: string, max: number, prozorecMs: number, now = Date.now()): boolean {
  if (broyach.size > 5000) for (const [k, v] of broyach) if (v.do <= now) broyach.delete(k);
  const r = broyach.get(klyuch);
  if (!r || r.do <= now) {
    broyach.set(klyuch, { n: 1, do: now + prozorecMs });
    return false;
  }
  r.n++;
  return r.n > max;
}

export function nulirai(klyuch: string): void {
  broyach.delete(klyuch);
}

/** Връща едно броене (успешният вход не е „опит“). */
export function varni(klyuch: string): void {
  const r = broyach.get(klyuch);
  if (r && r.n > 0) r.n--;
}
