/**
 * „✅ Затворен“ — видимо и с начина на плащане (18.12.2026, Сезер, гласово във Viber:
 * „…бутон, който да се цъкне и да покаже, че лийдът е затворен… по какъв начин е затворен.
 * Дори опция за затваряне с разсрочено и да се посочи колко депозит сме взели, какъв е
 * срокът на разсрочването.“).
 *
 * Начинът на плащане се пази в metadata на активността „🏆 Спечелен“ (salesAction „won“),
 * без нова колона: plashtane „cyalo“ | „razsrocheno“, depozit_eur, srok_meseci, vnoski.
 * Старите записи без поле се четат като „не е отбелязано“, не като „цялата сума“.
 *
 * Чисти правила, без база — за тестовете.
 */

export const PLASHTANIYA = ["cyalo", "razsrocheno"] as const;
export type Plashtane = (typeof PLASHTANIYA)[number];

export const PLASHTANE_LABEL: Record<Plashtane, string> = {
  cyalo: "💶 Цялата сума",
  razsrocheno: "📆 Разсрочено",
};

export const SROK_MIN = 1;
export const SROK_MAX = 36;

export interface PlashtaneMeta {
  plashtane: Plashtane;
  depozit_eur: number | null;
  srok_meseci: number | null;
  vnoski: number | null;
}

function chislo(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim().replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

/**
 * Проверката на начина на плащане от формата. Без избор → „Цялата сума“.
 * Разсрочено: депозит > 0 и < сумата (ако има сума), срок 1–36 месеца, вноски по желание (1–36).
 */
export function proveriPlashtane(v: {
  plashtane?: string | null;
  depozit?: string | number | null;
  srok?: string | number | null;
  vnoski?: string | number | null;
  suma?: number | null;
}): { ok: true; meta: PlashtaneMeta } | { ok: false; error: string } {
  const p = (v.plashtane ?? "").trim();
  if (p === "" || p === "cyalo") return { ok: true, meta: { plashtane: "cyalo", depozit_eur: null, srok_meseci: null, vnoski: null } };
  if (p !== "razsrocheno") return { ok: false, error: "Избери начин на плащане." };

  const depSurov = chislo(v.depozit);
  // Първо закръгляне, после сравнение: 1499,6 при сума 1500 не бива да мине като депозит 1500 (Fable, 18.12).
  const dep = depSurov === null || Number.isNaN(depSurov) ? depSurov : Math.round(depSurov);
  if (dep === null || Number.isNaN(dep) || dep <= 0) return { ok: false, error: "Разсрочено: напиши колко депозит сме взели (€)." };
  const suma = v.suma ?? null;
  if (suma !== null && suma > 0 && dep >= suma) return { ok: false, error: `Депозитът (${dep} €) трябва да е по-малък от сумата на сделката (${suma} €).` };

  const srok = chislo(v.srok);
  if (srok === null || Number.isNaN(srok) || !Number.isInteger(srok) || srok < SROK_MIN || srok > SROK_MAX) {
    return { ok: false, error: `Разсрочено: срокът е от ${SROK_MIN} до ${SROK_MAX} месеца.` };
  }

  const vn = chislo(v.vnoski);
  if (vn !== null && (Number.isNaN(vn) || !Number.isInteger(vn) || vn < 1 || vn > SROK_MAX)) {
    return { ok: false, error: `Броят вноски е от 1 до ${SROK_MAX}.` };
  }
  return { ok: true, meta: { plashtane: "razsrocheno", depozit_eur: Math.round(dep), srok_meseci: srok, vnoski: vn } };
}

/** Добавката към заглавието „🏆 Спечелен …“: „ · разсрочено: депозит 500 € · 6 мес.“; цялата сума — нищо. */
export function plashtaneZaglavie(m: PlashtaneMeta): string {
  if (m.plashtane !== "razsrocheno") return "";
  const vn = m.vnoski ? ` · ${m.vnoski} вноски` : "";
  return ` · разсрочено: депозит ${m.depozit_eur} € · ${m.srok_meseci} мес.${vn}`;
}

// ── Панелът „✅ ЗАТВОРЕН“ на картона ───────────────────────────────────────

export interface WonAkt {
  /** null — картонът е won без „🏆 Спечелен“ (затворен от админа / стар запис): датата не се знае */
  at: string | null;
  by: string | null;
  metadata: Record<string, unknown> | null;
}

export interface ZatvorenPanel {
  at: string | null;
  by: string | null;
  usluga: string | null;
  suma: number | null;
  /** null — старият запис не казва как е платено („не е отбелязано“) */
  plashtane: Plashtane | null;
  depozit: number | null;
  /** суma − депозит (само при разсрочено и известни и двете) */
  ostatak: number | null;
  srok: number | null;
  vnoski: number | null;
}

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Активността е „🏆 Спечелен“ (salesAction „won“): stage_change с metadata.to = „won“. */
export function eWonAkt(a: { type?: string; activity_type?: string; metadata?: Record<string, unknown> | null }): boolean {
  const t = a.type ?? a.activity_type;
  return t === "stage_change" && (a.metadata ?? {}).to === "won";
}

/**
 * Заглавието на „🏆 Спечелен“ за гледащ без право за пари: само „🏆 Спечелен · <услуга>“
 * (сумата и депозитът в заглавието не излизат — Fable, 18.12.2026).
 */
export function wonZaglavieBezPari(title: string | null): string | null {
  if (!title) return title;
  return title.split(" · ").slice(0, 2).join(" · ");
}

/** Metadata на „🏆 Спечелен“ без сумите (amount, депозит). */
export function wonMetaBezPari(m: Record<string, unknown> | null): Record<string, unknown> | null {
  if (!m) return m;
  return Object.fromEntries(Object.entries(m).filter(([k]) => k !== "amount" && k !== "depozit_eur"));
}

/** Панелът от последната „🏆 Спечелен“. */
export function chetiZatvoren(a: WonAkt): ZatvorenPanel {
  const m = a.metadata ?? {};
  const p = typeof m.plashtane === "string" && (PLASHTANIYA as readonly string[]).includes(m.plashtane) ? (m.plashtane as Plashtane) : null;
  const suma = num(m.amount);
  const razs = p === "razsrocheno";
  const depozit = razs ? num(m.depozit_eur) : null;
  return {
    at: a.at,
    by: a.by,
    usluga: typeof m.service_type === "string" ? m.service_type : null,
    suma,
    plashtane: p,
    depozit,
    ostatak: razs && suma !== null && depozit !== null ? suma - depozit : null,
    srok: razs ? num(m.srok_meseci) : null,
    vnoski: razs ? num(m.vnoski) : null,
  };
}

/** Последната „🏆 Спечелен“ от списък активности (каквато и да е подредбата). */
export function posledenWon<T extends { at: string; type?: string; activity_type?: string; metadata?: Record<string, unknown> | null }>(rows: readonly T[]): T | null {
  let best: T | null = null;
  for (const r of rows) if (eWonAkt(r) && (!best || r.at > best.at)) best = r;
  return best;
}

/** Чипът в списъците: „✅ Затворен“ (+ „📆 разсрочено“). null — не е затворен. */
export interface ZatvorenChip {
  razsrocheno: boolean;
}

export function zatvorenChip(stage: string | null | undefined, posledenWonMeta?: Record<string, unknown> | null): ZatvorenChip | null {
  if (stage !== "won") return null;
  return { razsrocheno: (posledenWonMeta ?? {}).plashtane === "razsrocheno" };
}
