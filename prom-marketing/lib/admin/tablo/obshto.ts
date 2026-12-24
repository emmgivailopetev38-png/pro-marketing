import { chislo, denNomer } from "@/lib/viz/format";

export const DAY_MS = 24 * 60 * 60 * 1000;

/** YYYY-MM-DD в часа на сървъра: така се смятаха мини-тенденциите и преди (новите дни минават през denSofia). */
export function dayKey(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Брой събития по дни за последните `days` дни, най-старият е пръв. */
export function buildSparkline(activities: { occurred_at: string }[], days: number, sega: Date): number[] {
  const buckets = new Map<string, number>();
  const now = new Date(sega);
  now.setHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) {
    buckets.set(dayKey(new Date(now.getTime() - i * DAY_MS).toISOString()), 0);
  }
  for (const a of activities) {
    const k = dayKey(a.occurred_at);
    if (buckets.has(k)) buckets.set(k, (buckets.get(k) ?? 0) + 1);
  }
  return Array.from(buckets.values());
}

/** Името на човека: име, иначе имейл. */
export const imeNa = (c: { full_name: string | null; email: string | null }): string => c.full_name?.trim() || c.email?.trim() || "Без име";

export const suma = (n: number | null | undefined): number => Number(n) || 0;

/** Преди колко дни по София: 0 = днес, 1 = вчера; невалидна дата → null. */
export function predi(iso: string | null | undefined, sega: Date): number | null {
  const d = denNomer(iso ?? null), t = denNomer(sega);
  return d === null || t === null ? null : t - d;
}

/** „1 от 14 оферти“, „12 души“: числото и думата до него според бройката. */
export const duma = (n: number, edno: string, mnogo: string): string => (Math.abs(n) === 1 ? edno : mnogo);

const SLOVOM = ["Нула", "Един", "Два", "Три", "Четири", "Пет", "Шест", "Седем", "Осем", "Девет", "Десет"];
/** „Шест дни“, „Един ден“, от 11 нагоре с цифри. За началото на изречение. */
export const slovomDni = (n: number): string => `${SLOVOM[n] ?? chislo(n)} ${duma(n, "ден", "дни")}`;

export const poNaGolyamo = (s: string): string => s.charAt(0).toLocaleUpperCase("bg") + s.slice(1);

/**
 * Предпазният блок: частта пада сама, а не с цялото табло. Провалена заявка, от която частта
 * зависи, също дава null: нула, показана като истинско число, лъже.
 */
export function pazen<T>(chast: string, greshki: readonly string[], zavisiOt: readonly string[], f: () => T): T | null {
  if (zavisiOt.some((z) => greshki.includes(z))) return null;
  try {
    return f();
  } catch (e) {
    console.error(`[tablo] ${chast}: не се сметна:`, e instanceof Error ? e.message : "непозната грешка");
    return null;
  }
}
