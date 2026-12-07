/**
 * Директната фуния от рекламата (03.12.2026) — две страници без уебинар:
 *   /konsultacia — къс лендинг: име + имейл + телефон → екипът звъни (сетърът, „Звънене“);
 *   /programa    — VSL „Пари с AI“ + 6 въпроса + име/имейл/телефон → веднага избор на
 *                  час при клоузърите (публичните часове като /booking и /razgovor).
 *
 * И двете пращат към /api/lead. Тук са само чистите правила (без база):
 * източникът на картона, проверката на телефона, текстът за картона и за Telegram.
 */
import { normalizeBgPhone } from "@/lib/leads/obuchenie-az";

export type Stranica = "konsultacia" | "programa";

export const STRANICI: readonly Stranica[] = ["konsultacia", "programa"];

export function isStranica(v: unknown): v is Stranica {
  return v === "konsultacia" || v === "programa";
}

/** contacts.source на новия картон — точно името на страницата (НЕ „uebinar…“: тези се звънят веднага). */
export const SOURCE: Record<Stranica, string> = {
  konsultacia: "konsultacia",
  programa: "programa",
};

/** metadata.form_id на активността website_form — различава формата от общата на сайта. */
export const FORM_ID: Record<Stranica, string> = {
  konsultacia: "sait-konsultacia",
  programa: "sait-programa",
};

export const PAGE: Record<Stranica, string> = {
  konsultacia: "/konsultacia",
  programa: "/programa",
};

/** Кратко име за картона, известията и Meta (content_name). */
export const IME: Record<Stranica, string> = {
  konsultacia: "Безплатен стратегически разговор",
  programa: "Програмата „Пари с AI“ · кандидатура",
};

/**
 * Мека проверка на телефона в браузъра и на сървъра: приема 0888 123 456,
 * +359 888 123 456, 00359…, чужд номер с „+“. Връща текста на грешката или null.
 */
export function telefonGreshka(raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim();
  if (!v) return "Напиши телефона си — по него ти звъним.";
  return normalizeBgPhone(v) ? null : "Телефонът не изглежда верен — напиши го като 0888 123 456.";
}

/**
 * Имейлът е задължителен (Ивайло, 07.12.2026: „име, имейл и телефон трябва да
 * оставят, не само име и телефон“). Мека проверка: има @ и точка в домейна.
 */
export const IMEIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function imeilGreshka(raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim();
  if (!v) return "Напиши имейла си.";
  if (v.length > 200 || !IMEIL_RE.test(v)) return "Имейлът не изглежда верен — напиши го като ime@gmail.com.";
  return null;
}

/** „Иван“ → ок; празно, едно-буквено или прекалено дълго → грешка. */
export function imeGreshka(raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim();
  if (v.length < 2) return "Напиши името си.";
  if (v.length > 80) return "Името е прекалено дълго.";
  return null;
}

export type Vapros = { key: string; label: string };

/**
 * Отговорите → само познатите ключове, непразни, до 3000 знака, в реда на
 * въпросите. Всичко друго (чужди ключове, празно) се маха.
 */
export function chistiOtgovori(vaprosi: readonly Vapros[], raw: Record<string, unknown> | null | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const q of vaprosi) {
    const v = raw[q.key];
    if (typeof v !== "string") continue;
    const t = v.trim().slice(0, 3000);
    if (t) out[q.key] = t;
  }
  return out;
}

/**
 * Текстът в картона (тялото на активността) — човекът, телефонът и отговорите.
 * `izvor` — истинският адрес на страницата („ivailopetev.com/konsultacia“, виж direktna-izvor.ts).
 */
export function leadBody(
  stranica: Stranica,
  who: { ime: string; telefon: string; imeil?: string | null },
  vaprosi: readonly Vapros[] = [],
  otgovori: Record<string, string> = {},
  izvor: string = `promarketing.pw${PAGE[stranica]}`
): string {
  const redove = vaprosi
    .map((q) => {
      const a = (otgovori[q.key] ?? "").trim();
      return a ? `• ${q.label}\n  ${a}` : null;
    })
    .filter((x): x is string => !!x);
  const glava = [`${IME[stranica]} · ${izvor}`, [who.ime, who.telefon, who.imeil].filter(Boolean).join(" · ")];
  if (stranica === "konsultacia") {
    return [...glava, "", "Остави име, имейл и телефон за безплатния разговор. Звъним същия или следващия работен ден."].join("\n");
  }
  return [...glava, "", redove.length ? redove.join("\n") : "(без отговори на въпросите)"].join("\n");
}

/** Известието до Ивайло в Telegram (обикновен текст — escape-ва се при изпращане). */
export function telegramRed(stranica: Stranica, ime: string, telefon: string): string {
  return `📞 Нов лийд за разговор: ${ime} · ${telefon} · ${PAGE[stranica]}`;
}
