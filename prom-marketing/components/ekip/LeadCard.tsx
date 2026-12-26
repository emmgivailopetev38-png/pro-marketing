"use client";
import { useActionState, useState, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";
import { ekipAction } from "@/app/ekip/actions";
import { CopyPhone } from "./CopyPhone";
import { ekBadge } from "./ui";
import { guessBusinessOption } from "@/lib/leads/form-labels";
import { openerFor } from "@/lib/leads/lead-offers";
import { izvorOpisanie } from "@/lib/leads/produkt";
import { ProduktChip } from "./ProduktChip";
import { BezplatnoChip } from "./BezplatnoChip";
import { BUSINESS_OPTIONS, type EkipActionResult, type LeadCardMode, type QueueLead } from "@/lib/team/types";
import { MEETING_MINUTES } from "@/lib/cal/types";
import { RETRY_PRESETS, RETRY_PRESET_LABEL, TALKED_AFTER_DAYS, TALKED_DEFAULT_DAYS } from "@/lib/team/retry-rules";
import { meetingMessage } from "@/lib/team/sreshta-saobshtenia";
import { MAX_OPITI } from "@/lib/team/opiti-rules";
import { EtapOpit } from "./EtapOpit";
import { KakMina, zapomniZvane } from "./KakMina";
import { GlasovaBelezhka } from "./GlasovaBelezhka";
import { KachiZapis } from "./KachiZapis";
import { PosledenZapis } from "./ZapisiRazgovori";
import { etiketIzdanie } from "@/lib/team/prati-na-uebinara-rules";
import { MessageBox } from "./MessageBox";
import { ago } from "@/lib/team/time";
import { useClosers } from "./ClosersContext";
import { ZapishiSreshta } from "./ZapishiSreshta";
import { FreeSlots } from "./FreeSlots";
import { PokazhiVsichko } from "./PokazhiVsichko";
import { VisyashtiSreshti } from "./VisyashtiSreshti";
import { PratiNaUebinaraBlok, PratenoSay, VechePraten, ViberSaobshtenie } from "./PratiNaUebinara";
import { ZatopliBtn } from "./Zatoplyane";

const CAL_URL = "https://cal.com/promarketing/consultation";

function when(iso: string): string {
  return new Date(iso).toLocaleString("bg-BG", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Sofia",
  });
}

/** Утре в 10:00 по часовника на телефона — стойност за datetime-local. */
function tomorrowAt(hour: number): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(hour)}:00`;
}

const SOURCE_LABEL: Record<string, string> = {
  meta_lead: "Meta реклама",
  website_form: "Формата на сайта",
  voice_web: "Гласовият агент (сайт)",
  voice_phone: "Гласовият агент (телефон)",
  site_chatbot: "Чатботът",
  facebook_messenger: "Messenger",
  hermes: "Хермес",
  manual: "Ръчно",
  akademia: "Академията",
  ekip_ruchno: "➕ На ръка от екипа",
  afiliat: "🤝 Афилиейт",
  afiliat_test: "🧪 Афилиейт (проба)",
};

function splitBusiness(b: string | null): { option: string; detail: string } {
  if (!b) return { option: "", detail: "" };
  const [first, ...rest] = b.split(" · ");
  if ((BUSINESS_OPTIONS as readonly string[]).includes(first)) return { option: first, detail: rest.join(" · ") };
  return { option: guessBusinessOption(b), detail: b };
}

const FIELD =
  "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-accent-cyan)]/60";

/**
 * Черновата на бележката — пази се на устройството, докато се пише, за да не
 * се губи, ако картата се затвори, страницата се опресни или се мине на друг
 * човек. Изчиства се, щом бележката тръгне с някой бутон. Без localStorage
 * (частен режим) се пази в паметта на страницата — полето работи и така.
 */
export const NOTE_DRAFT_PREFIX = "pm-ekip-note:";
const memoryDrafts = new Map<string, string>();
const draftListeners = new Set<() => void>();

function readDraft(id: string): string {
  const key = NOTE_DRAFT_PREFIX + id;
  try {
    const saved = window.localStorage.getItem(key);
    if (saved !== null) return saved;
  } catch {
    // без localStorage — паметта на страницата
  }
  return memoryDrafts.get(key) ?? "";
}

function writeDraft(id: string, text: string): void {
  const key = NOTE_DRAFT_PREFIX + id;
  if (text) memoryDrafts.set(key, text);
  else memoryDrafts.delete(key);
  try {
    if (text.trim()) window.localStorage.setItem(key, text);
    else window.localStorage.removeItem(key);
  } catch {
    // няма къде да се пази трайно — остава в паметта на страницата
  }
  draftListeners.forEach((listener) => listener());
}

function subscribeDrafts(listener: () => void): () => void {
  draftListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    draftListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Черновата на картата: на сървъра е празна, в браузъра идва от устройството. */
function useNoteDraft(id: string): [string, (text: string) => void] {
  const value = useSyncExternalStore(subscribeDrafts, () => readDraft(id), () => "");
  return [value, (text: string) => writeDraft(id, text)];
}

/**
 * Една карта = един човек = един разговор. `mode` казва откъде идва картата и
 * кои бутони са отпред: при „чака обратно обаждане“ първият бутон е
 * „Върна обаждане“, защото точно това се случва — човекът звъни десет минути
 * след „Не вдигна“ и срещата трябва да се запише от същата карта.
 */
export function LeadCard({ lead, mode, setterName = "Димитър" }: { lead: QueueLead; mode: LeadCardMode; setterName?: string }) {
  const closers = useClosers();
  const [state, formAction] = useActionState<EkipActionResult | null, FormData>(async (prev, formData) => {
    const res = await ekipAction(prev, formData);
    // Записано — бележката вече е в картона и излиза на картата; черновата се чисти.
    // При грешка остава в полето, за да не се пише наново.
    if (res?.ok) writeDraft(lead.id, "");
    return res;
  }, null);
  // Срещата е записана от горния „📅 Запиши среща“ — картата се затваря като при долния бутон,
  // за да не може същата среща да се запише втори път (ревизията 30.11.2026, С4).
  const [topSaved, setTopSaved] = useState<EkipActionResult | null>(null);
  // При отказана или пропусната среща формата е отворена веднага — целта е нов час, не бутон.
  const [open, setOpen] = useState(mode === "retry" || mode === "cancelled" || mode === "noshow");
  // „по стълбата“ (15.12.2026): следващият опит се насрочва сам; ръчен избор печели.
  const [preset, setPreset] = useState<string>("auto");
  // Бележката е една за цялата карта и тръгва с бутона, който и да е натиснат —
  // и от затворената карта („Не вдигна“, „Иска той да се обади“), и от отворената.
  const [note, onNote] = useNoteDraft(lead.id);
  const waiting = mode === "waiting";
  const willCall = lead.last_attempt?.outcome === "will_call";
  const given = mode === "given";
  const cancelled = mode === "cancelled";
  const noshow = mode === "noshow";
  const fromIvailo = given || cancelled || noshow;
  const noAnswers = lead.no_answers ?? 0;
  // 7 опита (15.12.2026): предстоящото обаждане е седмото — не вдигне ли, картата излиза от опашката.
  const posleden = (lead.opit ?? 0) + 1 >= MAX_OPITI && lead.stage !== "lost" && lead.stage !== "won";
  const notes = lead.team_notes ?? [];
  // Текстът от гласовата бележка се добавя към черновата, каквато е В МОМЕНТА (записът е асинхронен).
  const dopalni = (t: string) => {
    const cur = readDraft(lead.id).trim();
    writeDraft(lead.id, cur ? `${cur}\n${t}` : t);
  };

  const fromForm = lead.form_answers.find((a) => a.question === "С какво се занимава")?.answer ?? null;
  const saved = splitBusiness(lead.business);
  const defaultOption = lead.business ? saved.option : fromForm ? guessBusinessOption(fromForm) : "";
  const defaultDetail = lead.business ? saved.detail : fromForm && defaultOption === "Друго" ? fromForm : "";

  const name = lead.full_name?.trim() || "Без име";
  // Първото изречение на разговора — докато с човека още не сме говорили.
  const opener =
    lead.opener_override ??
    (mode === "fresh" || mode === "waiting" || ((mode === "search" || mode === "stari") && lead.stage === "lead")
      ? openerFor(lead.offer_key ?? null, setterName)
      : null);
  const calParams = new URLSearchParams();
  if (lead.full_name) calParams.set("name", lead.full_name);
  if (lead.email) calParams.set("email", lead.email);
  calParams.set("attendeePhoneNumber", lead.phone);
  const calUrl = `${CAL_URL}?${calParams.toString()}`;

  const done = topSaved ?? (state?.ok && !state.keep ? state : null);
  if (done) {
    return (
      <article className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
        ✅ {name}: {done.message}
        <PratenoSay say={done.say} />
        <ViberSaobshtenie tekst={done.viberTekst} link={done.viberLink} />
        <VisyashtiSreshti items={done.hanging} name={name} />
      </article>
    );
  }

  return (
    <article
      id={`lead-${lead.id}`}
      className={`scroll-mt-20 rounded-2xl border p-4 ${
        cancelled || noshow
          ? "border-rose-400/30 bg-rose-400/[0.05]"
          : waiting
            ? "border-amber-400/25 bg-amber-400/[0.04]"
            : given
              ? "border-violet-400/25 bg-violet-400/[0.04]"
              : "border-white/10 bg-white/[0.04] shadow-[0_10px_40px_-30px_rgba(6,182,212,0.6)]"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-xl font-bold leading-tight text-[var(--color-text-primary)] sm:text-2xl">{name}</h3>
          {(lead.produkt || lead.offer_label || lead.tarsi_bezplatno) && (
            <p className="mt-1 flex flex-wrap gap-1.5">
              <ProduktChip produkt={lead.produkt} />
              <BezplatnoChip show={lead.tarsi_bezplatno} />
              {lead.offer_label && (
                <span className="inline-flex items-center rounded-full border border-[var(--color-accent-cyan)]/45 bg-[var(--color-accent-cyan)]/10 px-2.5 py-0.5 text-xs font-semibold text-[var(--color-accent-cyan)]">
                  {lead.offer_label}
                </span>
              )}
            </p>
          )}
          <p className="mt-0.5 text-[11px] text-[var(--color-text-tertiary)]">
            {lead.afiliat ?? SOURCE_LABEL[lead.source] ?? izvorOpisanie(lead.source) ?? lead.source}
            {lead.ad_name ? ` · ${lead.ad_name}` : ""} · {ago(lead.relead_at ?? lead.created_at, true)}
          </p>
        </div>
        {mode === "retry" && lead.next_followup_at && (
          <span className={ekBadge("amber")}>
            ⏰ {when(lead.next_followup_at)}
          </span>
        )}
        {waiting && lead.next_followup_at && (
          <span className={ekBadge(willCall ? "amber" : "neutral")}>
            {willCall ? `📲 той ще се обади · иначе ${when(lead.next_followup_at)}` : `📵 пак ${when(lead.next_followup_at)}`}
          </span>
        )}
        {given && (
          <span className={ekBadge("violet")}>
            🤝 от Ивайло
          </span>
        )}
        {cancelled && (
          <span className={ekBadge("rose")}>
            ❌ отказа срещата
          </span>
        )}
        {noshow && (
          <span className={ekBadge("rose")}>
            🙈 не се яви{lead.missed_at ? ` · ${when(lead.missed_at)}` : ""}
          </span>
        )}
      </div>
      {/* Етапът, опитът и картонът — на всяка карта (15.12.2026). */}
      <EtapOpit id={lead.id} stage={lead.stage} opit={lead.opit ?? 0} sledvasht={lead.next_followup_at} izcherpanAt={lead.izcherpan_at ?? null} />
      {/* „Как мина?“ — излиза сам, когато се върнеш от телефона (15.12.2026). */}
      <KakMina
        contactId={lead.id}
        name={name}
        note={note}
        onNote={onNote}
        onAppend={dopalni}
        onSaved={(r) => {
          writeDraft(lead.id, "");
          setTopSaved(r);
        }}
        onMeeting={() => {
          setOpen(true);
          document.getElementById(`lead-${lead.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      />
      {lead.posleden_zapis && <PosledenZapis z={lead.posleden_zapis} />}

      {/* Човек на Ивайло (Академията, говорил с него, среща в календара му) — излиза
          само в търсачката, за да знае Димитър с кого говори, ако той се обади. */}
      {lead.ivailo_note && (
        <p className="mt-3 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-sm font-semibold text-amber-100">
          {lead.ivailo_note}
          <span className="mt-0.5 block text-xs font-normal text-amber-100/80">
            Ако той ти звънне — кажи му, че Ивайло ще му се обади, и натисни „🤝 Ивайло да му звънне“.
          </span>
        </p>
      )}

      {/* „Стари и топли“: защо човекът е в списъка — „🔥 оферта пратена · последно се чухме 12.10“. */}
      {mode === "stari" && lead.given_reason && (
        <p className="mt-3 rounded-lg border border-amber-400/25 bg-amber-400/[0.06] px-3 py-2 text-xs text-amber-100">
          {lead.given_reason}
        </p>
      )}

      <div className="mt-3 flex items-stretch gap-2">
        <a
          href={`tel:${lead.phone}`}
          onClick={() => zapomniZvane(lead.id)}
          className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-xl font-bold tabular-nums tracking-wide shadow-[0_8px_24px_-12px_rgba(6,182,212,0.7)] sm:text-2xl"
          style={{ background: "var(--color-accent-cyan)", color: "var(--color-bg-void)" }}
        >
          📞 {lead.phone}
        </a>
        <CopyPhone phone={lead.phone} className="rounded-xl px-3 text-base" />
      </div>
      {/* Пряк път (30.11.2026, Сезер): свободните часове и „Записах среща“ веднага при
          отваряне на картата, докато е в разговора — същата форма и ekipAction като долу. */}
      <div className="mt-2">
        <ZapishiSreshta
          contactId={lead.id}
          hasEmail={!!lead.email}
          closers={closers}
          onSaved={(r) => {
            writeDraft(lead.id, "");
            setTopSaved(r);
          }}
        />
      </div>

      {opener && (
        <p className="mt-2 rounded-lg border border-[var(--color-accent-cyan)]/25 bg-[var(--color-accent-cyan)]/[0.06] px-3 py-2 text-sm leading-snug text-[var(--color-text-primary)]">
          <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-[var(--color-accent-cyan)]">
            💬 Започни така
          </span>
          „{opener}“
        </p>
      )}

      {lead.relead_at && (
        <p className="mt-2 rounded-lg border border-amber-400/30 bg-amber-400/[0.07] px-3 py-2 text-xs text-amber-100">
          {lead.given_reason ?? "🔁 Пак остави данни на рекламата — звънни като на нов лийд."}
          <span className="mt-0.5 block text-[10px] text-amber-100/70">
            Заявката: {when(lead.relead_at)} · картонът е от {new Date(lead.created_at).toLocaleDateString("bg-BG", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Sofia" })}
          </span>
        </p>
      )}

      {/* Уебинарите (Сезер, 02.12): бил ли е, колко е стоял, чул ли е офертата. */}
      {(lead.uebinar_istoria?.length ?? 0) > 0 && (
        <div className="mt-3 rounded-lg border border-violet-400/25 bg-violet-400/[0.06] px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-300">🎓 Уебинарите</p>
          <ul className="mt-1 space-y-0.5 text-xs text-[var(--color-text-primary)]">
            {lead.uebinar_istoria!.map((u) => (
              <li key={u.izdanie}>
                <span className="font-semibold" title={u.aktivno ? "Уебинарът, по който се звъни сега" : undefined}>
                  {u.aktivno ? "🆕 " : ""}
                  {`${Number(u.izdanie.slice(8, 10))}.${u.izdanie.slice(5, 7)}`}
                </span>
                {u.vlyazal
                  ? ` · влезе${u.minuti != null ? `, стоя ${u.minuti} мин` : ""}${u.chulOfertata ? " · чу офертата ✅" : " · тръгна преди офертата"}${u.toplinaNivo === "hot" ? " · 🔥 горещ" : u.toplinaNivo === "warm" ? " · 🔥 топъл" : u.toplinaNivo === "cold" ? " · ❄️ хладен" : ""}`
                  : " · записан, не влезе"}
                {u.zapisalChas ? " · записа си час 📅" : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Бележките — най-отгоре, най-новата първа: какво е казал човекът миналия път,
          с който и бутон да е записано („Само бележка“, „Говорихме, чуване пак“…). */}
      {notes.length > 0 && (
        <p className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-sky-200/80">
          📝 История на разговорите{notes.length > 1 ? ` · ${notes.length}` : ""}
        </p>
      )}
      {notes.length > 0 && (
        // Цялата история в кутия със скрол (11.12.2026, Тео: „няма скрол и по-старите бележки се скриват“).
        <ul aria-label="Бележки" tabIndex={0} className="mt-1 max-h-80 space-y-1.5 overflow-y-auto overscroll-contain pr-1">
          {notes.map((n, i) =>
            n.kind === "imeil" ? (
              // Отговорът на човека на наше писмо — неговите думи, затова друг цвят и без „кой“.
              <li key={`${n.at}-${i}`} className="rounded-lg border border-amber-400/30 bg-amber-400/[0.07] px-3 py-2 text-xs">
                <PokazhiVsichko prefix="📩 " text={n.body} className="text-[var(--color-text-primary)]" />
                <p className="mt-0.5 text-[10px] text-[var(--color-text-tertiary)]">
                  Писа ни · {when(n.at)}
                  {n.context ? ` · ${n.context}` : ""}
                </p>
              </li>
            ) : (
              // „История на лийда“ (30.11.2026): кой · кога · изходът, под тях целият разказ.
              <li key={`${n.at}-${i}`} className="rounded-lg border border-sky-400/25 bg-sky-400/[0.06] px-3 py-2 text-xs">
                <p className="mb-0.5 text-[10px] text-[var(--color-text-tertiary)]">
                  {n.by ?? "—"} · {when(n.at)}
                  {n.context ? ` · ${n.context}` : ""}
                </p>
                <PokazhiVsichko text={n.body} lines={4} className="text-[var(--color-text-primary)]" />
                {n.url ? (
                  <a href={n.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block font-semibold text-[var(--color-accent-cyan)] underline">
                    📎 Отвори снимките
                  </a>
                ) : null}
              </li>
            )
          )}
        </ul>
      )}
      {/* На телефона кутията със скрол не личи (15.12.2026) — казваме, че по-старите са вътре. */}
      {notes.length > 3 && <p className="mt-1 text-[10px] text-[var(--color-text-tertiary)]">↕ Всички {notes.length} са тук: превърти в кутията за по-старите.</p>}

      {(lead.form_answers.length > 0 || lead.company || lead.email) && (
        <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
          {lead.form_answers.map((a) => (
            <div key={a.question} className="contents">
              <dt className="text-[var(--color-text-tertiary)]">{a.question}</dt>
              <dd className="font-medium text-[var(--color-text-primary)]">{a.answer}</dd>
            </div>
          ))}
          {lead.company && (
            <div className="contents">
              <dt className="text-[var(--color-text-tertiary)]">Фирма</dt>
              <dd className="text-[var(--color-text-primary)]">{lead.company}</dd>
            </div>
          )}
          {lead.email && (
            <div className="contents">
              <dt className="text-[var(--color-text-tertiary)]">Имейл</dt>
              <dd className="font-mono text-xs text-[var(--color-text-secondary)]">{lead.email}</dd>
            </div>
          )}
        </dl>
      )}

      {lead.business && mode !== "fresh" && (
        <p className="mt-2 text-xs text-[var(--color-text-secondary)]">🧭 {lead.business}</p>
      )}

      {fromIvailo && lead.given_reason && (
        <p
          className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
            cancelled || noshow
              ? "border-rose-400/30 bg-rose-400/[0.07] text-rose-100"
              : "border-violet-400/25 bg-violet-400/[0.06] text-violet-100"
          }`}
        >
          {lead.given_reason}
        </p>
      )}

      {noshow && lead.missed_at && (
        <MessageBox
          title="💜 Готово съобщение след пропуснатата среща"
          formal={meetingMessage("noshow", { name: lead.full_name, whenIso: lead.missed_at, meetingUrl: lead.missed_url ?? null, setterName, formal: true })}
          informal={meetingMessage("noshow", { name: lead.full_name, whenIso: lead.missed_at, meetingUrl: lead.missed_url ?? null, setterName, formal: false })}
          phone={lead.phone}
          bookingId={lead.missed_booking_id ?? null}
          contactId={lead.id}
          kind="noshow"
        />
      )}

      {/* 🔥 Затопли (07.12.2026, оперативката): видео, отзив или PDF между обажданията — едно докосване до копиране.
          На клиент (спечелен) не се праща. */}
      {lead.stage !== "won" && <ZatopliBtn ime={lead.full_name} className="mt-3" />}

      {lead.notes && (
        <p className="mt-2 whitespace-pre-line rounded-lg bg-black/25 p-2 text-xs text-[var(--color-text-secondary)]">
          {lead.notes}
        </p>
      )}

      {lead.eli && (
        <div className="mt-2 rounded-md border border-violet-500/30 bg-violet-500/10 px-3 py-2 text-xs text-violet-200">
          <p>{lead.eli.line}</p>
          {lead.eli.summary && (
            <div className="mt-1">
              <PokazhiVsichko text={lead.eli.summary} lines={3} className="text-violet-200/80" />
            </div>
          )}
        </div>
      )}

      {lead.last_attempt && (
        <p className="mt-2 text-xs text-[var(--color-text-tertiary)]">
          Последно: {lead.last_attempt.title} · {when(lead.last_attempt.at)}
          {lead.last_attempt.by ? ` · ${lead.last_attempt.by}` : ""}
          {lead.attempts > 1 ? ` · ${lead.attempts} опита` : ""}
          {noAnswers > 1 ? ` · ${noAnswers} × не вдигна` : ""}
        </p>
      )}

      {state?.ok && state.keep && (
        <p className="mt-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
          ✅ {state.message}
        </p>
      )}

      <form action={formAction} className="mt-3 border-t border-white/5 pt-3">
        <input type="hidden" name="contact_id" value={lead.id} />

        {!open ? (
          <div className="space-y-2">
            <NoteField value={note} onChange={onNote} compact />
            <NoteSaveBtn note={note} state={state} />
            <ZapisBlok contactId={lead.id} onText={dopalni} />
            {/* 01.12.2026, Сезер: „не го виждам къде е“ — бутонът е най-горе, веднага под бележката. */}
            {lead.last_attempt?.outcome === "sent_to_webinar" && <VechePraten ime={setterName} phone={lead.phone} />}
            <PratiNaUebinaraBlok imaImeil={!!lead.email}>
              <SubmitBtn action="sent_to_webinar" className="w-full border-cyan-300/70 bg-gradient-to-r from-emerald-500/25 to-cyan-500/25 font-semibold text-cyan-50">
                <PratiLabel />
              </SubmitBtn>
            </PratiNaUebinaraBlok>
            <div className="flex flex-wrap gap-2">
              {waiting ? (
                <>
                  <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold"
                    style={{ background: "var(--color-accent-cyan)", color: "var(--color-bg-void)" }}
                  >
                    💬 Върна обаждане / говорихме…
                  </button>
                  <SubmitBtn action="no_answer" className="border-white/15 text-[var(--color-text-secondary)]">
                    📵 Пак не вдигна
                  </SubmitBtn>
                  <WillCallBtn />
                  <SubmitBtn action="hide" className="border-white/15 text-[var(--color-text-tertiary)]">
                    🙈 Скрий
                  </SubmitBtn>
                </>
              ) : (
                <>
                  <SubmitBtn action="no_answer" className="border-white/15 text-[var(--color-text-secondary)]">
                    📵 Не вдигна
                  </SubmitBtn>
                  <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-accent-cyan)]/50 px-3 py-2 text-sm font-semibold text-[var(--color-accent-cyan)]"
                  >
                    💬 Говорихме…
                  </button>
                  <WillCallBtn />
                </>
              )}
            </div>
            {posleden && (
              <p className="text-[11px] leading-snug text-rose-200/70">
                📵 Това е {MAX_OPITI}-ият опит. Не вдигне ли и сега, картата излиза от опашката и отива в „🪫 Изчерпани“.
                Етапът не се пипа и шефовете могат да я върнат.
              </p>
            )}
            {/* Кога да звънне пак — на самата карта, без да се отваря цялата форма. */}
            <RetryPicker preset={preset} onPreset={setPreset} />
          </div>
        ) : (
          <div className="space-y-3">
            <NoteField value={note} onChange={onNote} />
            <NoteSaveBtn note={note} state={state} />
            <ZapisBlok contactId={lead.id} onText={dopalni} />
            {/* Имейлът (ако картонът няма) е полето в срещата долу — едно поле „email“ във формата. */}
            <PratiNaUebinaraBlok imaImeil={!!lead.email} bezPole>
              <SubmitBtn action="sent_to_webinar" className="w-full border-cyan-300/70 bg-gradient-to-r from-emerald-500/25 to-cyan-500/25 font-semibold text-cyan-50">
                <PratiLabel />
              </SubmitBtn>
            </PratiNaUebinaraBlok>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="text-xs text-[var(--color-text-tertiary)]">
                С какво се занимава
                <select name="business" defaultValue={defaultOption} className={FIELD}>
                  <option value="">— избери —</option>
                  {BUSINESS_OPTIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-[var(--color-text-tertiary)]">
                По-точно (с две думи)
                <input
                  name="business_detail"
                  defaultValue={defaultDetail}
                  placeholder="напр. фризьорски салон в Русе"
                  className={FIELD}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-2">
                <label className="text-[11px] text-emerald-200/80">
                  📅 Среща ({MEETING_MINUTES} мин) на
                  <input
                    type="datetime-local"
                    name="meeting_at"
                    defaultValue={tomorrowAt(11)}
                    className="mt-1 w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-sm text-[var(--color-text-primary)]"
                  />
                </label>
                {closers.length > 1 && (
                  <label className="mt-1.5 block text-[11px] text-emerald-200/80">
                    👤 Кой води срещата
                    <select
                      name="closer_id"
                      defaultValue=""
                      className="mt-1 w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-sm text-[var(--color-text-primary)]"
                    >
                      <option value="">По ред — честно между клоузърите</option>
                      {closers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <FreeSlots />
                {!lead.email && (
                  <input
                    type="email"
                    name="email"
                    placeholder="имейл — за поканата с Meet линк"
                    className="mt-1 w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-xs text-[var(--color-text-primary)]"
                  />
                )}
                <label className="mt-1.5 flex items-start gap-2 text-[11px] leading-snug text-emerald-200/80">
                  <input type="checkbox" name="invite" value="1" defaultChecked className="mt-0.5 accent-emerald-400" />
                  <span>📨 Покана с Meet линк по имейл за човека. Ти получаваш готово съобщение за Viber с линка.</span>
                </label>
                <p className="mt-1 text-[10px] leading-snug text-emerald-200/50">
                  📅 Срещата влиза в календара на клоузъра и на Ивайло за всеки час; човекът с имейл получава покана с Meet линка. Записва се
                  само в часовете, в които клоузърът е на линия по графика си — свободните са горе, целият график е в „📅 Календар“.
                </p>
                <SubmitBtn action="meeting" className="mt-2 w-full border-emerald-400/60 bg-emerald-500/15 text-emerald-200">
                  ✅ Записах среща
                </SubmitBtn>
              </div>
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-2">
                <label className="text-[11px] text-sky-200/80">
                  🔁 Да звънна пак на
                  <input
                    type="datetime-local"
                    name="retry_at"
                    defaultValue={tomorrowAt(10)}
                    className="mt-1 w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-sm text-[var(--color-text-primary)]"
                  />
                </label>
                <SubmitBtn action="callback" className="mt-2 w-full border-sky-400/60 bg-sky-500/15 text-sky-200">
                  🔁 Говорихме, чуване пак
                </SubmitBtn>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-2">
              <label className="min-w-0 flex-1 text-[11px] leading-snug text-amber-200/80">
                🗣 Говорихме, но не насрочихме среща — не знае кога ще му е удобно. Картата остава под ръка и излиза пак след
                <select
                  name="talked_after"
                  defaultValue={String(TALKED_DEFAULT_DAYS)}
                  className="mx-1 rounded-md border border-white/10 bg-black/30 px-2 py-1 text-xs text-[var(--color-text-primary)]"
                >
                  {TALKED_AFTER_DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d} дни
                    </option>
                  ))}
                </select>
              </label>
              <SubmitBtn action="talked" className="border-amber-400/60 bg-amber-500/15 text-amber-200">
                🗣 Говорихме, без среща засега
              </SubmitBtn>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-500/30 bg-teal-500/5 p-2">
              <label className="min-w-0 flex-1 text-[11px] leading-snug text-teal-200/80">
                📲 Иска той да се обади — „аз ще Ви звънна“. Картата чака в „чакат обратно обаждане“; ако не се обади, излиза
                пак след
                <select
                  name="will_call_after"
                  defaultValue={String(TALKED_DEFAULT_DAYS)}
                  className="mx-1 rounded-md border border-white/10 bg-black/30 px-2 py-1 text-xs text-[var(--color-text-primary)]"
                >
                  {TALKED_AFTER_DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d} дни
                    </option>
                  ))}
                </select>
              </label>
              <SubmitBtn action="will_call" className="border-teal-400/60 bg-teal-500/15 text-teal-200">
                📲 Иска той да се обади
              </SubmitBtn>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-500/30 bg-violet-500/5 p-2">
              <p className="min-w-0 flex-1 text-[11px] leading-snug text-violet-200/80">
                🤝 Иска да се чуе направо с Ивайло — ще дойде на място, пита за цени, не иска час сега. Ивайло получава
                известие и човекът влиза в неговия списък; при теб картата изчезва.
              </p>
              <SubmitBtn action="handoff" className="border-violet-400/60 bg-violet-500/15 text-violet-200">
                🤝 Ивайло да му звънне
              </SubmitBtn>
            </div>

            <div className="space-y-2 rounded-xl border border-white/10 p-2">
              <div className="flex flex-wrap items-center gap-2">
                <RetryPicker preset={preset} onPreset={setPreset} />
                <SubmitBtn action="no_answer" className="border-white/15 text-[var(--color-text-secondary)]">
                  📵 Не вдигна
                </SubmitBtn>
              </div>
              <p className="text-[10px] text-[var(--color-text-tertiary)]">
                До {MAX_OPITI} опита по стълбата: след 3 ч, следващия работен ден 10:00, по-следващия 15:00, после след 2, 3 и 5 дни. Седми без отговор → „🪫 Изчерпани“.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {waiting && (
                <SubmitBtn action="hide" className="border-white/15 text-[var(--color-text-tertiary)]">
                  🙈 Скрий
                </SubmitBtn>
              )}
              <SubmitBtn action="not_interested" className="border-white/15 text-[var(--color-text-tertiary)]">
                ✕ Не се интересува
              </SubmitBtn>
              <SubmitBtn action="dq" className="border-rose-400/40 text-rose-200">
                🚫 Неквалифициран (DQ)
              </SubmitBtn>
              <SubmitBtn action="wrong_number" className="border-white/15 text-[var(--color-text-tertiary)]">
                ⛔ Грешен номер
              </SubmitBtn>
              <a
                href={calUrl}
                target="_blank"
                rel="noreferrer"
                className="ml-auto inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-accent-cyan)]/60"
                title="Записва в календара на Ивайло и праща покана с Meet линк на човека"
              >
                🗓 В календара с покана
              </a>
            </div>
          </div>
        )}

        {state?.error && (
          <p className="mt-2 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">{state.error}</p>
        )}
      </form>
    </article>
  );
}

/**
 * Полето за бележка — едно и също на затворената и на отворената карта, за да
 * тръгне с бутона, който и да е натиснат. До 01.10.2026 имаше поле само в
 * отворената карта, а картата показваше само „Само бележка“: написаното и
 * изпратено с „Говорихме, чуване пак“ се пазеше в базата, но не излизаше.
 *
 * „История на лийда“ (30.11.2026, Даниел Гелов): в отворената карта (там са
 * изходите на проведен разговор — среща, чуване пак, без среща, DQ, не се
 * интересува) полето е най-отгоре, голямо и с покана да се напише разказът.
 * Не е задължително — бързото отбелязване не се спира. На затворената карта
 * („Не вдигна“) остава малко и по желание.
 */
/**
 * „🎙 Кажи какво стана“ и „📎 Качи запис на разговора“ (15.12.2026) — до бележката, в
 * затворената и в отворената карта. Нищо от тях не тръгва с формата: бутоните са type=button,
 * файловото поле е без name.
 */
function ZapisBlok({ contactId, onText }: { contactId: string; onText: (t: string) => void }) {
  return (
    <div className="flex flex-wrap items-start gap-2">
      <GlasovaBelezhka contactId={contactId} onText={onText} />
      <KachiZapis contactId={contactId} />
    </div>
  );
}

function NoteField({ value, onChange, compact = false }: { value: string; onChange: (v: string) => void; compact?: boolean }) {
  if (compact) {
    return (
      <label className="block text-xs text-[var(--color-text-tertiary)]">
        📝 Бележка — тръгва с бутона, който натиснеш, или с „💾 Запиши бележката“ отдолу
        <textarea
          name="note"
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="кратко, по желание… Говорихте ли — „💬 Говорихме…“ и разкажи"
          className={FIELD}
        />
        {value.trim() && (
          <span className="mt-0.5 block text-[10px] text-[var(--color-text-tertiary)]">
            💾 Черновата се пази на това устройство, докато не натиснеш бутон.
          </span>
        )}
      </label>
    );
  }
  return (
    <label className="block rounded-xl border border-sky-400/40 bg-sky-400/[0.07] p-2 text-sm font-semibold text-sky-100">
      📝 История на разговора
      <span className="mt-0.5 block text-[11px] font-normal leading-snug text-sky-100/70">
        Разкажи как мина. Историята стои на лийда и я чете всеки след теб: клоузърът, Ивайло, мениджърът. Тръгва с бутона, който
        натиснеш долу.
      </span>
      <textarea
        name="note"
        rows={4}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Какво каза човекът, възражения, какво се разбрахте…"
        className={`${FIELD} font-normal`}
      />
      {value.trim() && (
        <span className="mt-0.5 block text-[10px] font-normal text-[var(--color-text-tertiary)]">
          💾 Черновата се пази на това устройство, докато не натиснеш бутон.
        </span>
      )}
    </label>
  );
}

/**
 * „💾 Запиши бележката“ — винаги видим, точно под полето (01.12.2026, Теодор:
 * „като пиша бележка в картона, не виждам бутон“). Дотогава затворената карта
 * нямаше бутон само за бележка — само изходите от обаждането, — а в отворената
 * „📝 Само бележка“ стоеше най-долу, след пет блока. Действието е същото
 * („note“ в app/ekip/actions.ts): картата не мърда, бележката влиза в картона.
 */
function NoteSaveBtn({ note, state }: { note: string; state: EkipActionResult | null }) {
  const { pending, data } = useFormStatus();
  const [tried, setTried] = useState(false);
  const mine = pending && data?.get("action") === "note";
  // Записано: последният отговор е от „note“ (само той връща keep) и полето е изчистено.
  const saved = !pending && !!state?.ok && !!state.keep && !note.trim();
  const failed = !pending && tried && state && !state.ok ? state.error : null;
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          name="action"
          value="note"
          disabled={pending}
          onClick={() => setTried(true)}
          className="inline-flex min-h-11 items-center justify-center gap-1 rounded-lg border border-sky-400/60 bg-sky-500/15 px-4 py-2 text-sm font-semibold text-sky-100 transition-colors hover:brightness-125 disabled:opacity-60"
        >
          {mine ? "⏳ Записва…" : "💾 Запиши бележката"}
        </button>
        {saved && <span className="text-xs font-semibold text-emerald-300">✓ Записано</span>}
      </div>
      {failed && (
        <p className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">✕ Не се записа: {failed}</p>
      )}
    </div>
  );
}

/**
 * „Не вдигна — кога пак?“ Стои и на затворената карта (първо обаждане, „пак не
 * вдигна“), и в отворената форма: Димитър иска да каже „в четвъртък“ с едно
 * докосване, без да отваря целия панел. Полетата се четат само от действието
 * „Не вдигна“ (app/ekip/actions.ts); за другите бутони са безобидни.
 */
function RetryPicker({ preset, onPreset }: { preset: string; onPreset: (v: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[11px] text-[var(--color-text-tertiary)]">⏱ Не вдигна → звъня пак:</span>
      <select
        name="retry_preset"
        value={preset}
        onChange={(e) => onPreset(e.target.value)}
        aria-label="Кога да звънна пак"
        className="rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-xs text-[var(--color-text-primary)]"
      >
        {RETRY_PRESETS.map((p) => (
          <option key={p} value={p}>
            {RETRY_PRESET_LABEL[p]}
          </option>
        ))}
      </select>
      {preset === "custom" && (
        <input
          type="datetime-local"
          name="retry_at_custom"
          defaultValue={tomorrowAt(10)}
          aria-label="Точен час за повторното звънене"
          className="rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-xs text-[var(--color-text-primary)]"
        />
      )}
    </div>
  );
}

/**
 * „Аз ще Ви звънна“ — с едно докосване от затворената карта: човекът вдигна,
 * каза, че ще се обади сам, и затвори. Проверката е след 3 дни; друг срок се
 * избира от отворената форма.
 */
function WillCallBtn() {
  return (
    <SubmitBtn action="will_call" className="border-teal-400/50 text-teal-200">
      📲 Иска той да се обади
    </SubmitBtn>
  );
}

function PratiLabel() {
  return <>🎓 Прати на уебинара ({etiketIzdanie()})</>;
}

function SubmitBtn({
  action,
  className,
  confirmText,
  children,
}: {
  action: string;
  className?: string;
  confirmText?: string;
  children: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name="action"
      value={action}
      disabled={pending}
      onClick={confirmText ? (e) => (window.confirm(confirmText) ? undefined : e.preventDefault()) : undefined}
      className={`inline-flex min-h-11 items-center justify-center gap-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors hover:brightness-125 disabled:opacity-50 ${className ?? ""}`}
    >
      {pending ? "…" : children}
    </button>
  );
}
