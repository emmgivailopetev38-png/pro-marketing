"use client";
import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { ekipAction } from "@/app/ekip/actions";
import { TALKED_AFTER_DAYS, TALKED_DEFAULT_DAYS } from "@/lib/team/retry-rules";
import type { EkipActionResult } from "@/lib/team/types";
import { GlasovaBelezhka } from "./GlasovaBelezhka";

/**
 * „Как мина?“ (15.12.2026, Ивайло: „Сезер да си записва разговорите максимално лесно“).
 * Натиснеш ли телефона на картата, картата помни „звъня от 14:05“. Върнеш ли се в
 * страницата, излиза голям лист с изходите: едно докосване = записано през същото
 * ekipAction, следващият опит се насрочва сам по стълбата на 7-те опита.
 */
const KLUCH = "pm-ekip-zvanya";
/** След толкова време листът не излиза — разговорът е стар. */
const ZVANE_TTL_MS = 2 * 60 * 60 * 1000;

type Zvane = { id: string; at: number };
let pamet: Zvane | null = null;

export function zapomniZvane(id: string): void {
  pamet = { id, at: Date.now() };
  try {
    window.sessionStorage.setItem(KLUCH, JSON.stringify(pamet));
  } catch {
    // частен режим — остава в паметта на страницата
  }
}

function procheti(): Zvane | null {
  try {
    const raw = window.sessionStorage.getItem(KLUCH);
    if (raw) return JSON.parse(raw) as Zvane;
  } catch {
    // няма sessionStorage
  }
  return pamet;
}

const KRAI = "pm-zvane-krai";

function zabravi(): void {
  pamet = null;
  try {
    window.sessionStorage.removeItem(KLUCH);
  } catch {
    // нищо
  }
  // Същият лийд може да е на страницата два пъти (търсачка + списък): другият лист се затваря,
  // за да не се запише второ обаждане.
  try {
    window.dispatchEvent(new Event(KRAI));
  } catch {
    // нищо
  }
}

function chas(ms: number): string {
  return new Date(ms).toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Sofia" });
}

function tomorrowAt(hour: number): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(hour)}:00`;
}

export function KakMina({
  contactId,
  name,
  note,
  onNote,
  onAppend,
  onSaved,
  onMeeting,
}: {
  contactId: string;
  name: string;
  note: string;
  onNote: (t: string) => void;
  /** допълва черновата с текста от гласовата бележка (чете я в момента, не от затварянето) */
  onAppend: (t: string) => void;
  onSaved: (r: EkipActionResult) => void;
  /** „Записах среща“ — отваря формата на картата с часовете */
  onMeeting: () => void;
}) {
  const [ot, setOt] = useState<number | null>(null);
  const [panel, setPanel] = useState<"" | "talked" | "callback">("");
  const [state, action] = useActionState<EkipActionResult | null, FormData>(async (prev, fd) => {
    const r = await ekipAction(prev, fd);
    if (r?.ok) {
      zabravi();
      setOt(null);
      onSaved(r);
    }
    return r;
  }, null);

  useEffect(() => {
    const proveri = () => {
      if (document.visibilityState !== "visible") return;
      const z = procheti();
      if (z && z.id === contactId && Date.now() - z.at < ZVANE_TTL_MS && Date.now() - z.at > 1500) setOt(z.at);
    };
    const krai = () => setOt(null);
    document.addEventListener("visibilitychange", proveri);
    window.addEventListener("focus", proveri);
    window.addEventListener(KRAI, krai);
    return () => {
      document.removeEventListener("visibilitychange", proveri);
      window.removeEventListener("focus", proveri);
      window.removeEventListener(KRAI, krai);
    };
  }, [contactId]);

  if (ot == null) return null;
  const zatvori = () => {
    zabravi();
    setOt(null);
  };
  const golqm = "flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-base font-bold";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" role="dialog" aria-modal="true" aria-label="Как мина разговорът">
      <form action={action} className="max-h-[92vh] w-full max-w-md space-y-2 overflow-y-auto rounded-t-3xl border border-white/10 bg-[var(--color-bg-void)] p-4 sm:rounded-3xl">
        <input type="hidden" name="contact_id" value={contactId} />
        <input type="hidden" name="note" value={note} />
        <input type="hidden" name="retry_preset" value="auto" />
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-lg font-bold">Как мина?</p>
            <p className="truncate text-xs text-[var(--color-text-tertiary)]">
              {name} · звъня от {chas(ot)}
            </p>
          </div>
          <button type="button" onClick={zatvori} className="min-h-11 rounded-xl px-3 text-sm text-[var(--color-text-tertiary)]" aria-label="Затвори">
            ✕
          </button>
        </div>

        <Izhod action="no_answer" className={`${golqm} border-white/20 bg-white/[0.06]`}>📵 Не вдигна</Izhod>
        <button type="button" onClick={() => setPanel(panel === "talked" ? "" : "talked")} className={`${golqm} border-amber-400/60 bg-amber-500/15 text-amber-100`}>
          🗣 Говорихме
        </button>
        {panel === "talked" && (
          <div className="space-y-2 rounded-2xl border border-amber-400/30 p-3">
            <BelezhkaPole note={note} onNote={onNote} onAppend={onAppend} contactId={contactId} />
            <label className="block text-xs text-amber-100/80">
              Звънни пак след
              <select name="talked_after" defaultValue={String(TALKED_DEFAULT_DAYS)} className="ml-2 min-h-11 rounded-lg border border-white/15 bg-black/30 px-2 text-sm">
                {TALKED_AFTER_DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d} дни
                  </option>
                ))}
              </select>
            </label>
            <Izhod action="talked" className={`${golqm} border-amber-400/60 bg-amber-500/25 text-amber-50`}>✓ Запиши</Izhod>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            zatvori();
            onMeeting();
          }}
          className={`${golqm} border-emerald-400/60 bg-emerald-500/15 text-emerald-100`}
        >
          📅 Записах среща
        </button>
        <button type="button" onClick={() => setPanel(panel === "callback" ? "" : "callback")} className={`${golqm} border-sky-400/60 bg-sky-500/15 text-sky-100`}>
          🔁 Да звънна пак
        </button>
        {panel === "callback" && (
          <div className="space-y-2 rounded-2xl border border-sky-400/30 p-3">
            <label className="block text-xs text-sky-100/80">
              Кога
              <input type="datetime-local" name="retry_at" defaultValue={tomorrowAt(10)} className="mt-1 min-h-11 w-full rounded-lg border border-white/15 bg-black/30 px-2 text-sm" />
            </label>
            <BelezhkaPole note={note} onNote={onNote} onAppend={onAppend} contactId={contactId} />
            <Izhod action="callback" className={`${golqm} border-sky-400/60 bg-sky-500/25 text-sky-50`}>✓ Запиши</Izhod>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Izhod action="dq" className={`${golqm} border-rose-400/50 text-rose-100`}>🚫 Не е за нас</Izhod>
          <Izhod action="wrong_number" className={`${golqm} border-white/15 text-[var(--color-text-secondary)]`}>⛔ Грешен номер</Izhod>
        </div>
        <Izhod action="not_interested" className={`${golqm} min-h-12 border-white/10 text-sm text-[var(--color-text-tertiary)]`}>
          ✕ Не се интересува
        </Izhod>
        {state && !state.ok && <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{state.error}</p>}
      </form>
    </div>
  );
}

/** Бележката по желание — същата чернова като на картата; гласовата бележка я допълва. */
function BelezhkaPole({
  note,
  onNote,
  onAppend,
  contactId,
}: {
  note: string;
  onNote: (t: string) => void;
  onAppend: (t: string) => void;
  contactId: string;
}) {
  return (
    <div className="space-y-2">
      <textarea
        value={note}
        onChange={(e) => onNote(e.target.value)}
        rows={3}
        placeholder="Какво каза, по желание…"
        aria-label="Бележка към разговора"
        className="w-full rounded-lg border border-white/15 bg-black/30 px-3 py-2 text-sm"
      />
      <GlasovaBelezhka contactId={contactId} golqm onText={onAppend} />
    </div>
  );
}

function Izhod({ action, className, children }: { action: string; className: string; children: React.ReactNode }) {
  const { pending, data } = useFormStatus();
  const mine = pending && data?.get("action") === action;
  return (
    <button type="submit" name="action" value={action} disabled={pending} className={`${className} disabled:opacity-60`}>
      {mine ? "⏳ Записва…" : children}
    </button>
  );
}
