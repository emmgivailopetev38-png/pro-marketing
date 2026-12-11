/**
 * „История на лийда“ (30.11.2026, Даниел Гелов): след всеки проведен разговор
 * търговецът пише разказа — какво каза човекът, възраженията, какво се
 * разбраха. Разказът стои в същия запис като изхода на разговора, затова
 * хронологията го чете от реда на изхода, без отделна заявка:
 *
 * - изход от опашката („Говорихме…“, „Записах среща“, DQ…) — `metadata.note`,
 *   точно каквото е написано в полето (от 01.10.2026);
 * - „Записах разговор“ от /ekip/prodazhbi (дневникът) — полетата му в metadata.
 *
 * Чисти функции — без база, за да се тестват.
 */

export interface StoryRow {
  contact_id: string;
  activity_type?: string | null;
  title: string | null;
  occurred_at: string;
  created_by: string | null;
  metadata: Record<string, unknown> | null;
}

export interface LeadStory {
  at: string;
  by: string | null;
  /** изходът — „Говорихме · чуване пак на чт 03.12, 10:00“ */
  title: string | null;
  /** разказът на търговеца — целият */
  text: string;
}

/**
 * Колко истории стоят на картата в /ekip/prodazhbi. До 11.12.2026 бяха 5 и по-старите
 * изчезваха (Тео, Viber 11.12: „няма скрол и по-старите бележки се скриват“). Сега е цялата
 * история — картата я показва в кутия със скрол; таванът е само предпазител.
 */
export const STORIES_ON_CARD = 200;

function str(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

/** Разказът към изхода или null, ако търговецът не е писал нищо. */
export function storyText(r: Pick<StoryRow, "metadata">): string | null {
  const m = r.metadata ?? {};
  const typed = str(m.note);
  if (typed) return typed;
  if (m.kind === "dnevnik") {
    const lines = [
      str(m.talked) && `Какво говорихме: ${str(m.talked)}`,
      str(m.they_promised) && `Той обеща: ${str(m.they_promised)}`,
      str(m.we_promised) && `Аз обещах: ${str(m.we_promised)}`,
      str(m.happened) && `Какво стана: ${str(m.happened)}`,
      str(m.next_step) && `Следваща стъпка: ${str(m.next_step)}`,
    ].filter(Boolean);
    return lines.length ? lines.join("\n") : null;
  }
  return null;
}

/** Историите по картон, най-новата отгоре; редове без разказ се прескачат. */
export function storiesByContact(rows: StoryRow[], limit = STORIES_ON_CARD): Map<string, LeadStory[]> {
  const out = new Map<string, LeadStory[]>();
  const sorted = [...rows].sort((a, b) => b.occurred_at.localeCompare(a.occurred_at));
  for (const r of sorted) {
    const text = storyText(r);
    if (!text) continue;
    const list = out.get(r.contact_id) ?? [];
    if (list.length >= limit) continue;
    list.push({ at: r.occurred_at, by: r.created_by, title: str(r.title), text });
    out.set(r.contact_id, list);
  }
  return out;
}
