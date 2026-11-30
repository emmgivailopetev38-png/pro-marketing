/**
 * „🔔 Напомняния“ (/ekip/napomnyaniya) — чистите правила, без база.
 *
 * 30.11.2026, Ивайло: Росенка „звъни на хората преди уебинара да се появят,
 * просто напомняне — само това е“. Две групи:
 *   🆕 записаните за новото издание (06.12) — без отписаните и отказалите;
 *   🔁 записаните за миналото (29.11), които НЕ дойдоха — по присъствието от
 *      Notifier (uebinar_prisastvie, сегмент „ne_doshal“); човек без ред там се
 *      брои за недошъл. Записалите час, отписаните и отказалите не влизат,
 *      нито тези, които вече са се записали и за новото (те са в първата група).
 * Изходът е един от три бутона и се пише като обаждане (call) с outcome.
 */

export const NAPOMNYANE_OUTCOMES = ["confirmed_webinar", "no_answer", "declined_webinar"] as const;
export type NapomnyaneOutcome = (typeof NAPOMNYANE_OUTCOMES)[number];

export const NAPOMNYANE_LABEL: Record<NapomnyaneOutcome, string> = {
  confirmed_webinar: "✅ Ще дойде",
  no_answer: "📵 Не вдигна",
  declined_webinar: "❌ Няма да дойде",
};

export function isNapomnyaneOutcome(v: unknown): v is NapomnyaneOutcome {
  return typeof v === "string" && (NAPOMNYANE_OUTCOMES as readonly string[]).includes(v);
}

export type RedStatus = "chaka" | NapomnyaneOutcome;

export interface RegRow {
  contact_id: string;
  occurred_at: string;
  /** slug на изданието от metadata.uebinar */
  uebinar: string | null;
}

export interface KontaktRow {
  id: string;
  full_name: string | null;
  phone: string | null;
  stage: string | null;
  followup_status: string | null;
}

export interface PrisastvieRow {
  contact_id: string | null;
  segment: string;
  zapisal_chas_at: string | null;
}

export interface NapomnyaneCall {
  contact_id: string;
  occurred_at: string;
  created_by: string | null;
  outcome: string | null;
}

export interface NapomnyaneRed {
  id: string;
  ime: string;
  telefon: string;
  status: RedStatus;
  /** колко пъти е звъннато за това издание */
  opiti: number;
  posledno: { at: string; by: string | null } | null;
  zapisanAt: string;
}

export interface NapomnyaniyaSpisak {
  novi: NapomnyaneRed[];
  izpusnali: NapomnyaneRed[];
  broyach: { zvanni: number; potvardili: number; nevdignali: number; otkazali: number; ostavat: number };
}

/** Отказал е изобщо (картонът е „загубен“/„не се интересува“) или вече е клиент. */
export function izvanSpisaka(k: Pick<KontaktRow, "stage" | "followup_status">): boolean {
  return k.stage === "lost" || k.stage === "won" || k.followup_status === "not_interested";
}

const RED: Record<RedStatus, number> = { chaka: 0, no_answer: 1, confirmed_webinar: 2, declined_webinar: 3 };

/** Неизвъннатите горе, после „не вдигна“ (за пак), отдолу свършените. */
export function podredi(rows: NapomnyaneRed[]): NapomnyaneRed[] {
  return [...rows].sort((a, b) => RED[a.status] - RED[b.status] || a.zapisanAt.localeCompare(b.zapisanAt) || a.id.localeCompare(b.id));
}

export function sastaviSpisaka(input: {
  novSlug: string;
  starSlug: string;
  regs: RegRow[];
  kontakti: KontaktRow[];
  prisastvie: PrisastvieRow[];
  otpisani: Iterable<string>;
  obazhdaniya: NapomnyaneCall[];
}): NapomnyaniyaSpisak {
  const kById = new Map(input.kontakti.map((k) => [k.id, k]));
  const otpisani = new Set(input.otpisani);

  // Първото записване за всяко издание.
  const novi = new Map<string, string>();
  const stari = new Map<string, string>();
  for (const r of input.regs) {
    const map = r.uebinar === input.novSlug ? novi : r.uebinar === input.starSlug ? stari : null;
    if (!map) continue;
    const was = map.get(r.contact_id);
    if (!was || r.occurred_at < was) map.set(r.contact_id, r.occurred_at);
  }

  const doshliIliSChas = new Set<string>();
  for (const p of input.prisastvie) {
    if (!p.contact_id) continue;
    if (p.segment !== "ne_doshal" || p.zapisal_chas_at) doshliIliSChas.add(p.contact_id);
  }

  // Последното обаждане-напомняне по човек (за това издание).
  const calls = new Map<string, { last: NapomnyaneCall; n: number }>();
  for (const c of input.obazhdaniya) {
    const cur = calls.get(c.contact_id);
    if (!cur) calls.set(c.contact_id, { last: c, n: 1 });
    else {
      cur.n += 1;
      if (c.occurred_at > cur.last.occurred_at) cur.last = c;
    }
  }

  function red(id: string, zapisanAt: string): NapomnyaneRed | null {
    const k = kById.get(id);
    if (!k || otpisani.has(id) || izvanSpisaka(k)) return null;
    const telefon = (k.phone ?? "").trim();
    if (!telefon) return null;
    const c = calls.get(id);
    const status: RedStatus = c && isNapomnyaneOutcome(c.last.outcome) ? c.last.outcome : "chaka";
    return {
      id,
      ime: (k.full_name ?? "").trim() || "Без име",
      telefon,
      status,
      opiti: c?.n ?? 0,
      posledno: c ? { at: c.last.occurred_at, by: c.last.created_by } : null,
      zapisanAt,
    };
  }

  const noviRows: NapomnyaneRed[] = [];
  for (const [id, at] of novi) {
    const r = red(id, at);
    if (r) noviRows.push(r);
  }
  const izpRows: NapomnyaneRed[] = [];
  for (const [id, at] of stari) {
    if (novi.has(id) || doshliIliSChas.has(id)) continue;
    const r = red(id, at);
    if (r) izpRows.push(r);
  }

  const all = [...noviRows, ...izpRows];
  const count = (s: RedStatus) => all.filter((r) => r.status === s).length;
  return {
    novi: podredi(noviRows),
    izpusnali: podredi(izpRows),
    broyach: {
      zvanni: all.filter((r) => r.status !== "chaka").length,
      potvardili: count("confirmed_webinar"),
      nevdignali: count("no_answer"),
      otkazali: count("declined_webinar"),
      ostavat: count("chaka"),
    },
  };
}
