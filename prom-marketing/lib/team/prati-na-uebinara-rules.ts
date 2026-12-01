/**
 * „🎓 Прати на уебинара“ (01.12.2026) — чистите правила, без база.
 *
 * Сезер (сетър), група, 16:03: хората, които се записаха за 29.11, но не дойдоха,
 * „са много студени… идеята ми е да ги пренасоча към следващия уебинар в четвъртък“;
 * гласово 16:07: „нова графа „пратени на уебинар“… да си има отделна графа и статистика“.
 * Ивайло: „който иска да отиде, директно да получи линк за Viber и SMS-ите и всичко да
 * му се обнови“.
 *
 * Едно натискане в картата:
 *   1) записва човека за ТЕКУЩОТО издание през същата функция като формата на лендинга
 *      (lib/uebinar/zapisvane.ts) с metadata.iztochnik = "setter" и prati_ot = името;
 *   2) веднага: писмо №1 „Мястото ти е запазено“ + Notifier (оттам SMS 1 с Viber линка
 *      и напомнящите SMS-и) — lib/uebinar/izprashtane.ts; останалите писма — кронът;
 *   3) обаждане с outcome `sent_to_webinar` („Пратен на уебинара“) — брои се като
 *      вдигнал/говорихме; картата излиза от опашката до деня след уебинара, 10:00.
 * Вече записан и вече пратен → нищо ново (нито писмо, нито SMS, нито второ обаждане).
 */
import { NA_ZHIVO } from "@/lib/uebinar/na-zhivo";
import { nextWorkingDayAt } from "@/lib/contacts/followup";

export const SENT_TO_WEBINAR = "sent_to_webinar";
export const SENT_TO_WEBINAR_LABEL = "Пратен на уебинара";

const DNI = ["нд", "пн", "вт", "ср", "чт", "пт", "сб"];

function sofiaParts(iso: string): { y: number; m: number; d: number; dow: number; hh: number; mm: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .formatToParts(new Date(iso))
    .reduce<Record<string, string>>((acc, p) => ((acc[p.type] = p.value), acc), {});
  const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
  return { y: +parts.year, m: +parts.month, d: +parts.day, dow, hh: +parts.hour % 24, mm: +parts.minute };
}

/** „чт 03.12“ — етикетът на изданието за бутона и съобщенията. */
export function etiketIzdanie(dateISO: string = NA_ZHIVO.dateISO): string {
  const p = sofiaParts(dateISO);
  return `${DNI[p.dow]} ${String(p.d).padStart(2, "0")}.${String(p.m).padStart(2, "0")}`;
}

/** Денят в София (YYYY-MM-DD). */
export function denSofia(iso: string): string {
  const p = sofiaParts(iso);
  return `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
}

/** Бутонът важи до началото на уебинара; после чака следващото издание. */
export function mozheDaSePrati(now: Date, dateISO: string = NA_ZHIVO.dateISO): boolean {
  return now.getTime() < new Date(dateISO).getTime();
}

/** Кога картата излиза пак: работният ден след уебинара, 10:00 („провери дали е дошъл“). */
export function sledUebinaraProverka(dateISO: string = NA_ZHIVO.dateISO): string {
  return nextWorkingDayAt(new Date(dateISO), 10).toISOString();
}

/** Какво казва сетърът веднага след натискането. */
export function kakvoKazvash(izdanie: { dateISO: string; dayShort: string } = NA_ZHIVO): string {
  const den = izdanie.dayShort.split(" от ")[0];
  const p = sofiaParts(new Date(new Date(izdanie.dateISO).getTime() - 15 * 60_000).toISOString());
  const chas = `${String(p.hh).padStart(2, "0")}:${String(p.mm).padStart(2, "0")}`;
  return `„Сега ще получите SMS с линк за Viber канала ни. Влезте в него, там пускам линка за влизане ${den} в ${chas}.“`;
}

export type Izhod = "prateno" | "veche" | "greshka" | "lipsva" | "spryano";
export type Zashto = "klient" | "otpisan" | "akademia" | null;

export interface Izprateno {
  imeil: Izhod;
  sms: Izhod;
  zashto: Zashto;
}

/** Редът „какво тръгна“ — от истинските резултати, не обещания. */
export function kakvoTragna(r: Izprateno | null, imaImeil: boolean): string[] {
  if (!r) return ["⚠️ Автоматичните SMS-и и писма са спрени в момента. Кажи на Ивайло."];
  if (r.zashto === "klient") return ["SMS и писма не тръгват: човекът е клиент или в оферта."];
  if (r.zashto === "akademia") return ["SMS и писма не тръгват: човекът е от Академията."];
  const out: string[] = [];
  out.push(
    r.sms === "prateno"
      ? "SMS с Viber линка тръгна"
      : r.sms === "veche"
        ? "SMS-ът вече беше тръгнал по-рано"
        : r.sms === "greshka"
          ? "⚠️ SMS-ът не тръгна сега, системата пробва пак до 5 мин"
          : "⚠️ SMS не тръгна: няма телефон или SMS системата не е настроена"
  );
  if (r.zashto === "otpisan") out.push("без писма (отписал се е от тях), само SMS");
  else if (!imaImeil) out.push("без писма (няма имейл), записан е само за SMS");
  else
    out.push(
      r.imeil === "prateno"
        ? "писмото тръгна"
        : r.imeil === "veche"
          ? "писмото вече беше тръгнало"
          : r.imeil === "greshka"
            ? "⚠️ писмото не тръгна сега, пробва пак до 5 мин"
            : "без писмо"
    );
  return out;
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// ── Самото действие (зависимостите се подават — тестват се с мокове) ─────────

export interface PratiKontakt {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  stage: string | null;
  business?: string | null;
}

export interface PratiDeps {
  now(): Date;
  kontakt(id: string): Promise<PratiKontakt | null>;
  zapaziImeil(id: string, email: string): Promise<void>;
  /** Има ли вече обаждане „Пратен на уебинара“ за това издание. */
  vechePraten(id: string, slug: string): Promise<boolean>;
  /** Общото записване (lib/uebinar/zapisvane.ts). */
  zapishi(id: string, metadata: Record<string, unknown>, createdBy: string): Promise<{ already: boolean; error: string | null }>;
  /** Писмо №1 + Notifier веднага (vednagaSledZapisvane със smsZaOtpisan). */
  sledZapisvane(id: string): Promise<Izprateno | null>;
  /** Обновява картона и пише обаждането (или само бележката). */
  zapishiObazhdane(args: {
    contactId: string;
    /** created_by — името на члена */
    createdBy: string;
    patch: Record<string, unknown>;
    activity: { type: "call" | "note"; title: string; body: string | null; metadata: Record<string, unknown> } | null;
  }): Promise<string | null>;
}

export interface PratiVhod {
  contactId: string;
  actorName: string;
  actorMemberId: string | null;
  actorSlug: string | null;
  note: string;
  /** написаният в картата имейл (само ако картонът няма) */
  typedEmail: string;
  business?: string;
  /** откъде е натиснато: опашката/лийдове („karta“) или „Изпуснаха миналия“ */
  otkade: "karta" | "izpusnali";
}

export interface PratiRezultat {
  ok: boolean;
  error?: string;
  message?: string;
  /** какво да каже сетърът */
  say?: string;
  veche?: boolean;
}

export async function pratiNaUebinara(vhod: PratiVhod, deps: PratiDeps, izdanie = NA_ZHIVO): Promise<PratiRezultat> {
  const etiket = etiketIzdanie(izdanie.dateISO);
  const now = deps.now();
  if (!mozheDaSePrati(now, izdanie.dateISO)) {
    return { ok: false, error: `Уебинарът (${etiket}) вече започна. Следващото издание още не е в системата.` };
  }
  const c = await deps.kontakt(vhod.contactId);
  if (!c) return { ok: false, error: "Картонът не е намерен." };
  if (!(c.phone ?? "").trim()) {
    return { ok: false, error: "Няма телефон в картона, а SMS-ите с Viber линка отиват на телефона. Допиши номера и натисни пак." };
  }

  const typed = vhod.typedEmail.trim().toLowerCase();
  if (typed && !EMAIL_RE.test(typed)) return { ok: false, error: "Имейлът не изглежда верен. Поправи го или изтрий полето." };
  let email = (c.email ?? "").trim();
  if (!email && typed) {
    await deps.zapaziImeil(c.id, typed);
    email = typed;
  }

  const note = vhod.note.trim();
  const z = await deps.zapishi(
    c.id,
    {
      iztochnik: "setter",
      prati_ot: vhod.actorName,
      prati_ot_id: vhod.actorMemberId,
      full_name: c.full_name,
      email: email || null,
      phone: c.phone,
    },
    vhod.actorName
  );
  if (z.error) return { ok: false, error: `Записването не мина: ${z.error}` };

  const baseMeta = {
    team: true,
    team_member_id: vhod.actorMemberId,
    team_member_slug: vhod.actorSlug,
    note: note || null,
    business: vhod.business || null,
    uebinar: izdanie.slug,
    otkade: vhod.otkade,
  };

  if (z.already && (await deps.vechePraten(c.id, izdanie.slug))) {
    // Второ натискане: нищо не тръгва, само бележката (ако има) влиза в картона.
    if (note) {
      const err = await deps.zapishiObazhdane({
        contactId: c.id,
        createdBy: vhod.actorName,
        patch: {},
        activity: { type: "note", title: `Бележка от ${vhod.actorName}`, body: note, metadata: { ...baseMeta, outcome: "note" } },
      });
      if (err) return { ok: false, error: `Бележката не се записа: ${err}` };
    }
    return { ok: true, veche: true, message: `✓ Вече е записан за ${etiket}. Нищо ново не тръгна.` };
  }

  const izprateno = z.already ? null : await deps.sledZapisvane(c.id);
  const retryIso = sledUebinaraProverka(izdanie.dateISO);
  const patch: Record<string, unknown> = {
    last_heard_from_at: now.toISOString(),
    followup_status: "needs_call",
    next_followup_at: retryIso,
  };
  if (!c.stage || c.stage === "lead" || c.stage === "lost") patch.stage = "contacted";
  if (vhod.business && vhod.business !== c.business) patch.business = vhod.business;

  const redove = z.already ? [`вече беше записан сам, нищо ново не тръгна`] : kakvoTragna(izprateno, !!email);
  const err = await deps.zapishiObazhdane({
    contactId: c.id,
    createdBy: vhod.actorName,
    patch,
    activity: {
      type: "call",
      title: `🎓 ${SENT_TO_WEBINAR_LABEL} (${etiket})`,
      body: [redove.join(" · "), note || null].filter(Boolean).join("\n"),
      metadata: {
        ...baseMeta,
        outcome: SENT_TO_WEBINAR,
        retry_at: retryIso,
        veche_zapisan: z.already,
        izprateno: izprateno ? { imeil: izprateno.imeil, sms: izprateno.sms, zashto: izprateno.zashto } : null,
      },
    },
  });
  if (err) return { ok: false, error: `Записан е за уебинара, но обаждането не се записа: ${err}` };

  return {
    ok: true,
    veche: z.already,
    message: `✓ Записан за ${etiket} · ${redove.join(" · ")}. Картата излиза пак на ${denSofia(retryIso).split("-").reverse().slice(0, 2).join(".")} сутринта: провери дали е дошъл.`,
    say: kakvoKazvash(izdanie),
  };
}

// ── Статистиката „🎓 Пратени на уебинара“ ─────────────────────────────────────

export interface PratenRed {
  contact_id: string;
  occurred_at: string;
  prati_ot: string | null;
}

export interface PrateniTablo {
  prateni: number;
  /** приети в Notifier (оттам тръгват SMS-ите) */
  vNotifier: number;
  /** писмо №1 тръгнало */
  pismo: number;
  /** null = присъствието за изданието още го няма */
  doshli: number | null;
  hora: Array<{ ime: string; dnes: number; obshto: number; doshli: number | null }>;
}

export function tabloPrateni(args: {
  regs: PratenRed[];
  notifierOk: Iterable<string>;
  pismoOk: Iterable<string>;
  /** contact_id → дошъл ли е; null = няма данни за изданието */
  prisastvie: Map<string, boolean> | null;
  now: Date;
}): PrateniTablo {
  const parvo = new Map<string, PratenRed>();
  for (const r of args.regs) {
    const was = parvo.get(r.contact_id);
    if (!was || r.occurred_at < was.occurred_at) parvo.set(r.contact_id, r);
  }
  const notifier = new Set(args.notifierOk);
  const pismo = new Set(args.pismoOk);
  const dnes = denSofia(args.now.toISOString());
  const hora = new Map<string, { ime: string; dnes: number; obshto: number; doshli: number | null }>();
  let doshli = 0;
  for (const r of parvo.values()) {
    const ime = (r.prati_ot ?? "").trim() || "без име";
    const h = hora.get(ime) ?? { ime, dnes: 0, obshto: 0, doshli: args.prisastvie ? 0 : null };
    h.obshto += 1;
    if (denSofia(r.occurred_at) === dnes) h.dnes += 1;
    if (args.prisastvie?.get(r.contact_id)) {
      doshli += 1;
      h.doshli = (h.doshli ?? 0) + 1;
    }
    hora.set(ime, h);
  }
  const ids = [...parvo.keys()];
  return {
    prateni: ids.length,
    vNotifier: ids.filter((id) => notifier.has(id)).length,
    pismo: ids.filter((id) => pismo.has(id)).length,
    doshli: args.prisastvie ? doshli : null,
    hora: [...hora.values()].sort((a, b) => b.obshto - a.obshto || a.ime.localeCompare(b.ime, "bg")),
  };
}
