import "server-only";
import type { FormQuestionLite } from "@/lib/leads/meta-lead-rules";

const GRAPH = "https://graph.facebook.com/v22.0";

export interface FormInfo {
  name: string | null;
  /** key + type на въпросите — по тях се познават името и телефонът (lib/leads/meta-lead-rules.ts → leadContact) */
  questions: FormQuestionLite[];
}

/** Формата не се мени често — пази се за живота на ламбдата. */
const cache = new Map<string, FormInfo>();

function parseQuestions(raw: unknown): FormQuestionLite[] {
  if (!Array.isArray(raw)) return [];
  const out: FormQuestionLite[] = [];
  for (const q of raw) {
    const o = (q ?? {}) as { key?: unknown; type?: unknown };
    if (typeof o.key === "string" && o.key.trim()) out.push({ key: o.key.trim(), type: typeof o.type === "string" ? o.type : null });
  }
  return out;
}

/**
 * Името на лийд формата („ПМ · Лийд магнит · AI наръчник · 2026-10-07“) и
 * въпросите ѝ (ключ + тип) — с една заявка.
 *
 * Лийдът от Graph API носи id на формата, но не и името ѝ — затова
 * `meta_leads.form_name` стоеше празно и в картона не личеше от коя форма е
 * човекът. Въпросите казват кой ключ е името и кой телефонът (формата на
 * програмата ги има като „ime“ и „telefon“). Кратък таймаут: ако Meta се бави,
 * лийдът влиза без тях, вместо да чака.
 */
export async function fetchFormInfo(formId: string | null | undefined, pageToken: string): Promise<FormInfo | null> {
  const id = (formId ?? "").trim();
  if (!id || id === "unknown") return null;
  const hit = cache.get(id);
  if (hit) return hit;
  try {
    const res = await fetch(`${GRAPH}/${encodeURIComponent(id)}?fields=name,questions&access_token=${encodeURIComponent(pageToken)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { name?: unknown; questions?: unknown };
    const info: FormInfo = {
      name: typeof body.name === "string" && body.name.trim() ? body.name.trim() : null,
      questions: parseQuestions(body.questions),
    };
    if (info.name || info.questions.length) cache.set(id, info);
    return info;
  } catch {
    return null;
  }
}

/** Само името на формата (виж fetchFormInfo). */
export async function fetchFormName(formId: string | null | undefined, pageToken: string): Promise<string | null> {
  return (await fetchFormInfo(formId, pageToken))?.name ?? null;
}
