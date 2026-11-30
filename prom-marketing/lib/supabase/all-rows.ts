/**
 * PostgREST връща най-много 1000 реда на заявка (max-rows) — `.limit(20000)` не
 * помага и отрязва ТИХО: заявката изглежда успешна, само числата са грешни.
 * (26.09.2026: 3 532 студени фирми, а броячите в /admin/studeni показаха 1000.)
 * Тук заявката се прави на страници по 1000 — с `.order(...)` за стабилен ред —
 * докато страницата излезе непълна.
 *
 * Скорост (30.11.2026): до днес страниците се четяха една след друга — 7 000
 * активности = 8 последователни заявки към базата (~1–2 s на /ekip/ekipat).
 * Сега първата страница се чете сама (повечето заявки свършват с нея), а ако е
 * пълна, следващите се теглят по PARALLEL наведнъж. Редовете и редът им са
 * същите: страниците се сглобяват по номер, спира се на първата непълна.
 */
export const PAGE_SIZE = 1000;
/** Колко страници се теглят едновременно след първата. */
export const PARALLEL = 4;

type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

export async function allRows<T>(page: (from: number, to: number) => Page<T>, max = 100_000): Promise<{ rows: T[]; error: string | null }> {
  const rows: T[] = [];
  const first = await page(0, PAGE_SIZE - 1);
  if (first.error) return { rows, error: first.error.message };
  rows.push(...(first.data ?? []));
  if (!first.data || first.data.length < PAGE_SIZE) return { rows, error: null };

  for (let from = PAGE_SIZE; from < max; from += PAGE_SIZE * PARALLEL) {
    const starts: number[] = [];
    for (let i = 0; i < PARALLEL && from + i * PAGE_SIZE < max; i++) starts.push(from + i * PAGE_SIZE);
    const pages = await Promise.all(starts.map((s) => page(s, s + PAGE_SIZE - 1)));
    for (const { data, error } of pages) {
      if (error) return { rows, error: error.message };
      rows.push(...(data ?? []));
      if (!data || data.length < PAGE_SIZE) return { rows, error: null };
    }
  }
  return { rows, error: null };
}
