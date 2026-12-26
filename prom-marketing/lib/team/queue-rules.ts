/**
 * Чистите правила на опашката за звънене — без база и без "server-only", за
 * да се тестват. Тук живее отговорът на въпроса „къде е картата сега“:
 *
 * - „нови“ = без нито един опит за контакт;
 * - „от Ивайло“ = Ивайло изрично е дал картона на екипа (не вдигат, разбрали
 *   сте се и не се обадиха, или контактът е бил съвсем лек). Стои там, докато
 *   екипът не го докосне веднъж — тогава влиза в обичайния поток;
 * - „за повторно“ = екипът е насрочил чуване и денят му е дошъл;
 * - „чакат обратно обаждане“ = екипът е натиснал „Не вдигна“ или „чуване пак“
 *   за по-нататък. Картата НЕ изчезва — хората връщат обаждане десет минути
 *   по-късно и срещата трябва да се запише от същата карта. Изчезва, когато
 *   човекът сам я скрие или когато часът ѝ дойде (тогава е „за повторно“);
 * - предаден на Ивайло (handoff) = вече не е в списъка на екипа.
 */
import { TZ, dayKey } from "@/lib/contacts/followup";
import { afiliatSnimkiLink } from "@/lib/leads/afiliat";
import type { CardNote, LastAttempt } from "./types";
import { IZCHERPAN_TYPE, SIGNAL_TYPES, opitiPoKontakt } from "./opiti-rules";

const NE_SA_OPITI: ReadonlySet<string> = new Set<string>([...SIGNAL_TYPES, IZCHERPAN_TYPE]);

/**
 * Датите (metadata.date_iso на записването), чиито записани НЕ са за „🆕 Първо
 * обаждане“ (04.12.2026): ВСИЧКИ издания + сегашното NA_ZHIVO. Всеки уебинарен лийд
 * има своя опашка („🎓 Уебинар“ по изданието); иначе записан само за старо издание,
 * без опит, излиза като „нов лийд“.
 */
export function uebinarDatiBezParvoObazhdane(izdaniya: ReadonlyArray<{ dateISO: string }>, naZhivoISO: string): string[] {
  return [...new Set([...izdaniya.map((i) => i.dateISO), naZhivoISO])];
}

export interface AttemptRow {
  contact_id: string;
  activity_type: string;
  title: string;
  occurred_at: string;
  created_by: string | null;
  metadata: Record<string, unknown> | null;
}

/** Маркерът „този картон е на екипа“ — не е опит за контакт. */
export const ASSIGN_TYPE = "team_assigned";

/**
 * Защо картонът е при екипа: Ивайло го е дал, човекът е отказал срещата, не се
 * е явил на нея, или е оставил данни отново на рекламата („relead“, виж relead-rules.ts).
 */
export type GivenKind = "given" | "cancelled" | "noshow" | "relead";

const GIVEN_KINDS: ReadonlySet<string> = new Set<GivenKind>(["given", "cancelled", "noshow", "relead"]);

/** Видът на маркера от metadata; непознат или липсващ = „given“ (старите маркери на Ивайло). */
export function givenKindOf(kind: unknown): GivenKind {
  return typeof kind === "string" && GIVEN_KINDS.has(kind) ? (kind as GivenKind) : "given";
}

/** Активността „върнат на Ивайло след 7 дни без резултат“ — не е опит за контакт. */
export const ESCALATED_TYPE = "escalated";

/** Защо картонът е даден — излиза на картата, за да знае човекът с какво влиза. */
export interface GivenMark {
  at: string;
  by: string | null;
  /** на кого е дадено — за да се вижда в списъка на Ивайло кой го държи */
  to: string | null;
  /** id-то на човека, на когото е дадено — по него картата излиза в неговата опашка */
  to_id: string | null;
  kind: GivenKind;
  reason: string | null;
  /** при „не се яви“: коя среща е пропусната и линкът ѝ */
  missed_at: string | null;
  missed_url: string | null;
  missed_booking_id: string | null;
}

export interface AttemptSummary {
  count: number;
  /** поне един опит е на човек от екипа */
  team: boolean;
  /** последният ИСТИНСКИ опит; null, ако има само маркер за прехвърляне */
  last: LastAttempt | null;
  /** даден от Ивайло и още недокоснат от екипа */
  given: GivenMark | null;
  /** върнат на Ивайло (7 дни без резултат) и екипът не е звънял след това */
  escalated: boolean;
  /** колко от опитите са „не вдигна“ — на екипа и на Ивайло */
  noAnswer: number;
  /** обажданията на екипа от последния нов повод (opiti-rules.ts) — „Опит N от 7“ */
  opit: number;
  /** изчерпан („7 опита без отговор“) и никой не е звънял след това; null = не е */
  izcherpanAt: string | null;
  /** има записана или проведена среща (активност meeting) — 16.12.2026, правилото „търси безплатно“ */
  sreshta?: boolean;
}

/** Изходите, след които човекът може да върне обаждане и картата остава под ръка. */
// „Пратен на уебинара“ НЕ е тук: картата не стои под ръка, излиза пак в деня след уебинара (next_followup_at).
export const AWAITING_CALLBACK = new Set(["no_answer", "callback", "talked", "will_call"]);

/**
 * „Спираме да звъним“ излиза, когато човекът вече два пъти не е вдигнал —
 * третото обаждане е последното. Не вдигне ли и тогава, картата се затваря
 * вместо да се върти седмици наред в „за повторно“.
 */
export const GIVE_UP_AFTER_NO_ANSWERS = 2;

export function canGiveUp(noAnswers: number | undefined): boolean {
  return (noAnswers ?? 0) >= GIVE_UP_AFTER_NO_ANSWERS;
}

/**
 * Опит „не вдигна“: бутонът на екипа (outcome) или старите записи на Ивайло и
 * Хермес, които го казват само в заглавието („Звъннах · не вдига“).
 */
export function isNoAnswer(row: Pick<AttemptRow, "title" | "metadata">): boolean {
  const o = row.metadata?.outcome;
  if (o === "no_answer" || o === "give_up" || o === "voicemail") return true;
  if (typeof o === "string" && o) return false;
  return /не вдиг/i.test(row.title ?? "");
}

export function lastAttemptFromRow(row: AttemptRow): LastAttempt {
  const m = row.metadata ?? {};
  return {
    title: row.title,
    at: row.occurred_at,
    by: row.created_by,
    outcome: typeof m.outcome === "string" ? m.outcome : null,
    hidden: m.hidden === true,
    handoff: m.handoff === true,
  };
}

/**
 * Редовете идват подредени по occurred_at НИЗХОДЯЩО — първият за картон е
 * последният опит. Маркерът за прехвърляне не се брои за опит: той само казва
 * „този е на екипа“ и важи, докато екипът не звънне ПОСЛЕ него.
 */
export function summarizeAttempts(rows: AttemptRow[]): Map<string, AttemptSummary> {
  const out = new Map<string, AttemptSummary>();
  const touchedAfter = new Set<string>();
  const opiti = opitiPoKontakt(rows);
  for (const a of rows) {
    // Новите поводи на човека и маркерът „изчерпан“ служат само за брояча (opiti-rules.ts):
    // картон само с тях е „без опит“ и остава в „🆕 Нови“.
    if (NE_SA_OPITI.has(a.activity_type)) continue;
    const o = opiti.get(a.contact_id);
    const cur = out.get(a.contact_id) ?? {
      count: 0,
      team: false,
      last: null,
      given: null,
      escalated: false,
      noAnswer: 0,
      opit: o?.opit ?? 0,
      izcherpanAt: o?.izcherpanAt ?? null,
    };
    if (!out.has(a.contact_id)) out.set(a.contact_id, cur);
    if (a.activity_type === ESCALATED_TYPE) {
      // Върнат на Ивайло: важи, докато екипът не го докосне отново. По-старите
      // маркери „дадено на екипа“ вече не важат — затова се брои за „докоснат“.
      if (!touchedAfter.has(a.contact_id)) cur.escalated = true;
      touchedAfter.add(a.contact_id);
      continue;
    }
    if (a.activity_type === ASSIGN_TYPE) {
      // Даден на продавач (owner_id) — това не е маркер за опашката за звънене.
      if (a.metadata?.kind === "sales") continue;
      // Най-новият маркер, стига екипът да не е звънял след него.
      if (!cur.given && !touchedAfter.has(a.contact_id)) {
        cur.given = {
          at: a.occurred_at,
          by: a.created_by,
          to: strOf(a.metadata?.to_name),
          to_id: strOf(a.metadata?.to_member_id),
          kind: givenKindOf(a.metadata?.kind),
          reason: reasonOf(a),
          missed_at: strOf(a.metadata?.missed_at),
          missed_url: strOf(a.metadata?.missed_url),
          missed_booking_id: strOf(a.metadata?.missed_booking_id),
        };
      }
      continue;
    }
    // Готовите съобщения за срещата (потвърждение, напомняне) не са опит за
    // контакт: не местят картата и не „докосват“ маркера от Ивайло.
    if (a.activity_type === "viber_sent" && a.metadata?.booking_msg === true) continue;
    // Напомнянето за уебинара (/ekip/napomnyaniya) не е опит за продажба: не мести
    // картата в опашката на сетъра и не трупа „не вдигна“.
    if (a.metadata?.napomnyane === true) continue;
    const team = a.metadata?.team === true;
    cur.count += 1;
    if (a.activity_type === "meeting") cur.sreshta = true;
    if (isNoAnswer(a)) cur.noAnswer += 1;
    cur.team = cur.team || team;
    if (team) touchedAfter.add(a.contact_id);
    if (!cur.last) cur.last = lastAttemptFromRow(a);
  }
  return out;
}

export interface NoteRow {
  /** id на активността — за да не излезе два пъти, ако дойде от две заявки */
  id?: string;
  contact_id: string;
  /** `note` („Само бележка“) или изходът, с който е пратена (виж TEAM_NOTE_TYPES); липсва = `note` */
  activity_type?: string | null;
  title: string | null;
  body: string | null;
  occurred_at: string;
  created_by: string | null;
  metadata?: Record<string, unknown> | null;
}

/**
 * Колко бележки стоят на картата. До 11.12.2026 бяха 5 и по-старите изчезваха (Тео, Viber
 * 11.12: „в картона няма скрол и по-старите бележки се скриват“). Сега е цялата история —
 * картата я показва в кутия със скрол; таванът е само предпазител.
 */
export const NOTES_ON_CARD = 200;

/**
 * Изходите, които екипът записва в /ekip (metadata.team = true) с написан текст — той стои на
 * картата като бележка, с изхода до нея:
 *   call / meeting   — изходът от обаждането („Говорихме, чуване пак“, „Записах среща“…);
 *   meeting_outcome  — изходът от срещата в 📅 Календар / 💼 Продажби („📝 Какво се случи на
 *                      срещата“ при 🚫 DQ · 🙈 Не се яви · ❌ Отменена);
 *   offer_sent / stage_change — 📄 Оферта · 💰 Сделка · Загубен · етап: там отива бележката от
 *                      изхода на срещата при 📄/💰 (app/ekip/sreshti-actions.ts → salesAction).
 * До 07.12.2026 картата четеше само call/meeting и бележката, написана в Календара след
 * срещата, не излизаше в картона (Тео: „записах бележка след разговора, в картона я няма“).
 */
export const TEAM_NOTE_TYPES = ["call", "meeting", "meeting_outcome", "offer_sent", "stage_change"] as const;

/** Дневникът на разговора (lib/contacts/dnevnik-repository.ts, metadata.kind = „dnevnik“) пише call/meeting без metadata.team. */
export const DNEVNIK_NOTE_TYPES = ["call", "meeting"] as const;

/**
 * Техническите редове на поддръжката на базата — „🧹 Автоматично изравняване: …“ (crm_consistency)
 * и „Корекция: next_followup_at…“ (Хермес) — не са бележки за човека. До 07.12.2026 стояха в
 * историята и заемаха местата на картата, а написаното от екипа падаше под чертата.
 */
export function isTehnicheskaBelezhka(r: Pick<NoteRow, "title" | "created_by">): boolean {
  if (r.created_by === "crm_consistency") return true;
  return /^(Корекция:|🧹 Автоматично изравняване)/u.test((r.title ?? "").trim());
}

/** Редовете, които изходът сам слага в тялото — те не са думи на човека. */
const GENERATED_LINE = /^(Дейност|Линк):\s/;

/**
 * Отговор от имейл маркетинга (`email_received`) — на картата стоят ТОЧНО думите
 * на човека (Ивайло, 27.11.2026: „да записва в картоните, че са отговорили и
 * точно какво са отговорили“), за да ги види сетърът и клоузърът, преди да звъни.
 * Редът: `metadata.tekst` (дословно, както го пише задачата) → тялото от Gmail
 * скрипта (там тялото е самият отговор) → заглавието („📩 Отговори на „…“: „…““).
 * Вътрешното ни „Направено: чернова…“ не стига до екипа.
 */
function imeilOtgovorText(r: NoteRow): string | null {
  const tekst = r.metadata?.tekst;
  if (typeof tekst === "string" && tekst.trim()) return `„${tekst.trim()}“`;
  if (r.metadata?.source === "gmail_script" && r.body?.trim()) return `„${r.body.trim()}“`;
  const title = (r.title ?? "").replace(/^📩\s*/, "").trim();
  return title || null;
}

/** Темата на писмото, на което е отговорил: от metadata или от първите кавички в заглавието. */
function imeilTema(r: NoteRow): string | null {
  for (const k of ["tema", "subject"]) {
    const v = r.metadata?.[k];
    if (typeof v === "string" && v.trim()) return v.trim().replace(/^(re|отг|fwd?)\s*:\s*/i, "");
  }
  const m = (r.title ?? "").match(/„([^“]+)“/);
  return m ? m[1].trim() : null;
}

/**
 * Какво е написано в полето за бележка. От 01.10.2026 текстът стои и в
 * `metadata.note` — точно каквото е написано. По-старите изходи го имат само в
 * тялото, където изходът добавя „Дейност: …“ и „Линк: …“ — те се махат.
 * „Само бележка“ без текст носи заглавието си, за да не изчезне; изход без
 * бележка не е бележка (той е в „Последно: …“).
 */
export function noteText(r: NoteRow): string | null {
  const type = r.activity_type ?? "note";
  if (type === "email_received") return imeilOtgovorText(r);
  const typed = r.metadata?.note;
  if (typeof typed === "string" && typed.trim()) return typed.trim();
  if (type === "note") return (r.body ?? "").trim() || (r.title ?? "").trim() || null;
  const words = (r.body ?? "")
    .split("\n")
    .filter((line) => !GENERATED_LINE.test(line.trim()))
    .join("\n")
    .trim();
  return words || null;
}

/**
 * Бележките по картон, най-новата отгоре — и от „Само бележка“, и от изхода
 * на разговора („Говорихме, чуване пак“, „Не вдигна“…). Дотук картата
 * показваше само първите: бележка, пратена с изход, се пазеше в базата, но
 * следващия път на картата я нямаше. Бележката от изход носи изхода си
 * (`context`), за да се чете „какво каза и какво се разбрахме“ на един ред.
 */
export function notesByContact(rows: NoteRow[], limit = NOTES_ON_CARD): Map<string, CardNote[]> {
  const out = new Map<string, CardNote[]>();
  for (const r of rows) {
    if (isTehnicheskaBelezhka(r)) continue;
    const text = noteText(r);
    if (!text) continue;
    const list = out.get(r.contact_id) ?? [];
    if (list.length >= limit) continue;
    const type = r.activity_type ?? "note";
    if (type === "email_received") {
      const tema = imeilTema(r);
      list.push({ body: text, at: r.occurred_at, by: null, context: tema ? `отговор на „${tema}“` : "отговор на имейл", kind: "imeil" });
      out.set(r.contact_id, list);
      continue;
    }
    const context = type === "note" ? null : (r.title ?? "").trim() || null;
    const url = afiliatSnimkiLink(r.metadata);
    list.push({ body: text, at: r.occurred_at, by: r.created_by, ...(context ? { context } : {}), ...(url ? { url } : {}) });
    out.set(r.contact_id, list);
  }
  return out;
}

function strOf(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

function reasonOf(row: AttemptRow): string | null {
  return strOf(row.metadata?.reason) ?? row.title ?? null;
}

/**
 * Картоните, които Ивайло е дал и екипът още не е пипнал — най-скоро дадените
 * най-горе. Излизат независимо от датата за чуване: те са в списъка, защото
 * някой ги е дал, а не защото им е дошъл часът.
 */
export function pickGiven<T extends { id: string }>(rows: T[], attempts: Map<string, AttemptSummary>): T[] {
  return rows
    .filter((c) => attempts.get(c.id)?.given)
    .sort((a, b) => (attempts.get(b.id)?.given?.at ?? "").localeCompare(attempts.get(a.id)?.given?.at ?? ""));
}

export interface DueSplit<T> {
  retry: T[];
  waiting: T[];
  later: number;
}

/**
 * Разпределя хората със `needs_call`, на които екипът е звънял:
 * retry — часът е до края на днешния ден; waiting — още не е дошъл, но
 * последният изход позволява обратно обаждане и картата не е скрита;
 * later — само брой, за да се знае, че не са изгубени.
 * Предадените на Ивайло (последният опит е handoff) и върнатите след 7 дни
 * (escalated) не са на екипа изобщо.
 */
export function splitTeamDue<T extends { id: string; next_followup_at: string | null }>(
  due: T[],
  attempts: Map<string, AttemptSummary>,
  todayEnd: string
): DueSplit<T> {
  const team = due.filter((c) => {
    const a = attempts.get(c.id);
    return !!a && a.team && !a.last?.handoff && !a.escalated && !a.izcherpanAt;
  });
  const retry = team.filter((c) => (c.next_followup_at ?? "") <= todayEnd);
  const retryIds = new Set(retry.map((c) => c.id));
  const waiting = team
    .filter((c) => {
      if (retryIds.has(c.id)) return false;
      const last = attempts.get(c.id)?.last;
      return !!last && !last.hidden && last.outcome !== null && AWAITING_CALLBACK.has(last.outcome);
    })
    .sort((a, b) => (attempts.get(b.id)?.last?.at ?? "").localeCompare(attempts.get(a.id)?.last?.at ?? ""));
  return { retry, waiting, later: team.length - retry.length - waiting.length };
}

/** Същият календарен ден в София. */
export function sameSofiaDay(a: string | Date, b: string | Date, tz: string = TZ): boolean {
  return dayKey(a, tz) === dayKey(b, tz);
}

/**
 * Каквото човекът види на екрана на телефона си, когато му звънят обратно:
 * „+359 888 000 011“, „0888000011“, „888 000“. Свежда се до цифрите без
 * кода на страната и без водещата нула, за да съвпадне и с „+359…“, и с „0…“
 * в базата. Под 3 цифри не е телефон.
 */
export function phoneDigits(q: string): string {
  let d = q.replace(/\D/g, "");
  if (d.startsWith("00359")) d = d.slice(5);
  else if (d.startsWith("359") && d.length >= 9) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  return d.length >= 3 ? d : "";
}

/** Заявката е телефон, ако няма букви и има поне 3 цифри. */
export function looksLikePhone(q: string): boolean {
  return !/\p{L}/u.test(q) && phoneDigits(q).length >= 3;
}

/** Текст за PostgREST `or(...)` — запетаите и скобите биха счупили филтъра. */
export function safeTextQuery(q: string): string {
  return q.replace(/[,()"'\\%]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}
