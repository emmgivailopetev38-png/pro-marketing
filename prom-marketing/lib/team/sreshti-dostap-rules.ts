/**
 * Кой може да пипа среща от /ekip: отмяна, бележка, „Изпратих“, обаждане (26.12.2026).
 * Същият кръг като „🕐 Премести“ (premesti.ts), плюс човекът, който е записал срещата.
 * Чисто правило, без база; четенето е в sreshti-dostap.ts.
 */
export interface SreshtaZaDostap {
  /** клоузърът, който води срещата; null = Ивайло */
  closerId: string | null;
  /** човекът от екипа, който я е записал; null = друг (сайтът, Ели, Ивайло) */
  zapisalId: string | null;
}

export function mozhePoSreshta(m: { id: string; role: string }, s: SreshtaZaDostap, ekipIds: ReadonlySet<string>): boolean {
  if (s.zapisalId === m.id) return true;
  if (m.role === "sales") return s.closerId === m.id;
  if (m.role === "setter" || m.role === "manager") return !!s.closerId && ekipIds.has(s.closerId);
  return false;
}

export function otkazPoSreshta(role: string): string {
  return role === "sales" ? "Това е за срещите, които водиш или си записал ти." : "Тази среща не е на екипа. Тя е при Ивайло.";
}
