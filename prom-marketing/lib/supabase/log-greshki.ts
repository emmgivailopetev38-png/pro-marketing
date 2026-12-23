/**
 * Клиентът на Supabase не хвърля: грешната заявка връща { error } и празни данни, а страницата
 * показва нули. Тук провалът оставя ред в логовете на Vercel, които сутрешната задача чете.
 * ⛔ Пише се само текстът на грешката, никога редове, details или hint (там може да има данни).
 */
export function tekstNaGreshka(e: unknown): string {
  const t = typeof e === "string" ? e : (e as { message?: unknown } | null | undefined)?.message;
  return typeof t === "string" && t.trim() ? t : "непозната грешка";
}

/** Записва всеки провален резултат и връща имената на провалените. */
export function logGreshki(kade: string, rez: Record<string, { error?: unknown } | null | undefined>): string[] {
  const provaleni: string[] = [];
  for (const [ime, r] of Object.entries(rez)) {
    if (!r?.error) continue;
    console.error(`[${kade}] ${ime}: ${tekstNaGreshka(r.error)}`);
    provaleni.push(ime);
  }
  return provaleni;
}
