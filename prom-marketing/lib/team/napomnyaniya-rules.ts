/**
 * „🔔 Напомняния“ (/ekip/napomnyaniya) — чистите правила, без база.
 *
 * 30.11.2026, Ивайло: Росенка „звъни на хората преди уебинара да се появят,
 * просто напомняне — само това е“. Две групи:
 *   🆕 записаните за новото издание (03.12) — без отписаните и отказалите;
 *   🔁 записаните за миналото (29.11), които НЕ дойдоха — по присъствието от
 *      Notifier (uebinar_prisastvie, сегмент „ne_doshal“); човек без ред там се
 *      брои за недошъл. Записалите час, отписаните и отказалите не влизат,
 *      нито тези, които вече са се записали и за новото (те са в първата група).
 * Изходът е един от три бутона и се пише като обаждане (call) с outcome.
 *
 * 04.12.2026: изданията не са заковани — виж izdaniyaZaNapomnyaniya.
 */

import { IZDANIYA, activeZvaneneEdition, predishnoIzdanie, predstoyashtoIzdanie, type Izdanie } from "@/lib/uebinar/izdaniya";

/**
 * Кои издания са „новото“ и „изпуснаха миналия“. Има ли предстоящо — новото е то, а
 * миналото е предишното. Няма ли (датата още не е обявена) — новото е null, а
 * „изпуснаха“ е последното минало (недошлите на него; не ги каним, докато няма дата).
 */
export function izdaniyaZaNapomnyaniya(now: Date = new Date(), izdaniya: readonly Izdanie[] = IZDANIYA): { novo: Izdanie | null; minalo: Izdanie | null } {
  const novo = predstoyashtoIzdanie(now, izdaniya);
  if (novo) return { novo, minalo: predishnoIzdanie(novo, izdaniya) };
  return { novo: null, minalo: activeZvaneneEdition(now, izdaniya) };
}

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
  /** „🎓 Прати на уебинара“: кой от екипа го е записал (metadata.prati_ot) */
  prati_ot?: string | null;
}

export interface KontaktRow {
  id: string;
  full_name: string | null;
  phone: string | null;
  stage: string | null;
  followup_status: string | null;
  email?: string | null;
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
  /** записан по телефона от сетъра („🎓 Прати на уебинара“) — името му */
  pratenOt?: string | null;
  imaImeil?: boolean;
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
  /** null = няма обявено предстоящо издание — групата „новите“ е празна */
  novSlug: string | null;
  /** null = без „Изпуснаха миналия“ (ролята „napomnyane“) */
  starSlug: string | null;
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
  const pratenOt = new Map<string, string>();
  for (const r of input.regs) {
    const eNov = !!input.novSlug && r.uebinar === input.novSlug;
    if (eNov && r.prati_ot) pratenOt.set(r.contact_id, r.prati_ot);
    const map = eNov ? novi : input.starSlug && r.uebinar === input.starSlug ? stari : null;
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
      pratenOt: pratenOt.get(id) ?? null,
      imaImeil: !!(k.email ?? "").trim(),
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

// ── 01.12.2026 · личният линк на Росенка, картата „Какво казваш“, таблото ──────

/**
 * „🔁 Изпуснаха миналия“ — само за екипа по продажбите и собственика. Ролята
 * „napomnyane“ звъни САМО на записаните за текущото издание: втората група за нея
 * изобщо не се зарежда (сървърно — редовете не стигат до браузъра ѝ).
 */
export function vizhdaIzpusnali(role: string | null | undefined): boolean {
  return role !== "napomnyane";
}

/** Първото име на влезлия — за „Росенка съм…“. */
export function parvoIme(fullName: string | null | undefined): string {
  return (fullName ?? "").trim().split(/\s+/)[0] || "";
}

export interface SkriptVhod {
  /** първото име на човека, който звъни */
  ime: string;
  /** името на обучението (NA_ZHIVO.name) */
  obuchenie: string;
  /** денят и часът, както се казват на глас (NA_ZHIVO.dayGovorimo) */
  denGovorimo: string;
}

/** Текстът на картата „📞 Какво казваш“ (Ивайло, 01.12.2026) — сменят се само името, обучението и денят. */
export function skriptNapomnyane(v: SkriptVhod) {
  return {
    otvaryane: [
      `Здравейте! ${v.ime} съм, от екипа на Ивайло Петев.`,
      `Записахте се за безплатното обучение „${v.obuchenie}“.`,
      `Обаждам се само да Ви напомня: ${v.denGovorimo} е, онлайн.`,
      "Ще успеете ли да влезете?",
    ],
    da: "Чудесно! Един час преди началото ще получите SMS с линка. Влезте 5 минути по-рано. Хубав ден!",
    ne: "Няма проблем. Благодаря Ви и хубав ден!",
    pita: "Обучението е безплатно. Ивайло показва всичко на живо и отговаря на въпросите. Аз само напомням.",
  };
}

/** „в неделя, 29.11“ — денят на миналото издание от ключа му (YYYY-MM-DD), без твърд текст в кода. */
export function denNaIzdanie(kluch: string): string {
  const d = new Date(`${kluch}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return kluch;
  const den = new Intl.DateTimeFormat("bg-BG", { timeZone: "Europe/Sofia", weekday: "long" }).format(d);
  const dm = new Intl.DateTimeFormat("bg-BG", { timeZone: "Europe/Sofia", day: "2-digit", month: "2-digit" }).format(d);
  return `в ${den}, ${dm}`;
}

/** Колко минути след отметката тя може да я поправи (сбъркан бутон) — без ново обаждане. */
export const POPRAVKA_MIN = 15;

export interface PoslednoObazhdane {
  id: string;
  occurred_at: string;
  created_by: string | null;
  team_member_id: string | null;
}

/**
 * Поправка ли е натискането: последното напомняне за човека е от СЪЩИЯ, отпреди
 * по-малко от 15 минути → обновява се то (изходът), а не се пише второ обаждане.
 * Така сбърканият бутон не брои фалшиво обаждане в таблото и в „⚡ Днес“.
 */
export function ePopravka(
  posledno: PoslednoObazhdane | null | undefined,
  kto: { memberId: string | null; name: string },
  now: Date = new Date()
): boolean {
  if (!posledno) return false;
  const sasht = kto.memberId ? posledno.team_member_id === kto.memberId : !posledno.team_member_id && posledno.created_by === kto.name;
  if (!sasht) return false;
  const at = Date.parse(posledno.occurred_at);
  if (!Number.isFinite(at)) return false;
  const diff = now.getTime() - at;
  return diff >= 0 && diff <= POPRAVKA_MIN * 60_000;
}

const sofiaDen = (iso: string | Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Sofia", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

export interface NapomnyaniyaTabloChovek {
  ime: string;
  zvanniDnes: number;
  potvardiliDnes: number;
  zvanniObshto: number;
  potvardiliObshto: number;
  posledno: string;
}

export interface NapomnyaniyaTablo {
  zapisani: number;
  /** уникални хора с поне едно обаждане-напомняне */
  zvanni: number;
  shteDoydat: number;
  neVdignaha: number;
  nyamaDaDoydat: number;
  ostavat: number;
  hora: NapomnyaniyaTabloChovek[];
}

/**
 * Блокът „🔔 Напомняния за уебинара“ в таблото (01.12.2026): „колко е прозвъняла
 * реално“. Числата за хората са от списъка (същият като нейния екран); редът по
 * човек — от обажданията за изданието (created_by), уникални хора.
 */
export function tabloNapomnyaniya(redove: NapomnyaneRed[], obazhdaniya: NapomnyaneCall[], now: Date = new Date()): NapomnyaniyaTablo {
  const ids = new Set(redove.map((r) => r.id));
  const dnes = sofiaDen(now);
  const po = new Map<string, { dnes: Set<string>; dnesDa: Set<string>; vse: Set<string>; vseDa: Set<string>; posledno: string }>();
  for (const c of obazhdaniya) {
    if (!ids.has(c.contact_id)) continue;
    const ime = (c.created_by ?? "").trim() || "—";
    let p = po.get(ime);
    if (!p) po.set(ime, (p = { dnes: new Set(), dnesDa: new Set(), vse: new Set(), vseDa: new Set(), posledno: c.occurred_at }));
    p.vse.add(c.contact_id);
    if (c.outcome === "confirmed_webinar") p.vseDa.add(c.contact_id);
    if (sofiaDen(c.occurred_at) === dnes) {
      p.dnes.add(c.contact_id);
      if (c.outcome === "confirmed_webinar") p.dnesDa.add(c.contact_id);
    }
    if (c.occurred_at > p.posledno) p.posledno = c.occurred_at;
  }
  const hora = [...po.entries()]
    .map(([ime, p]) => ({
      ime,
      zvanniDnes: p.dnes.size,
      potvardiliDnes: p.dnesDa.size,
      zvanniObshto: p.vse.size,
      potvardiliObshto: p.vseDa.size,
      posledno: p.posledno,
    }))
    .sort((a, b) => b.posledno.localeCompare(a.posledno));
  const broi = (s: RedStatus) => redove.filter((r) => r.status === s).length;
  return {
    zapisani: redove.length,
    zvanni: redove.filter((r) => r.opiti > 0).length,
    shteDoydat: broi("confirmed_webinar"),
    neVdignaha: broi("no_answer"),
    nyamaDaDoydat: broi("declined_webinar"),
    ostavat: broi("chaka"),
    hora,
  };
}
