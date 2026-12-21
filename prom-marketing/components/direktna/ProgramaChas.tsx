"use client";
import { useMemo, useState } from "react";
import { trackBookingSuccess } from "@/lib/cal/embed";
import type { PickerCloser } from "@/components/booking/CloserSlotPicker";
import { imeGreshka, telefonGreshka } from "@/lib/leads/direktna-funia";
import { INPUT } from "./stil";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const asDate = (day: string) => new Date(`${day}T12:00:00Z`);
const wdShort = (day: string) => asDate(day).toLocaleDateString("bg-BG", { weekday: "short", timeZone: "UTC" }).replace(".", "");
const longDay = (day: string) =>
  asDate(day).toLocaleDateString("bg-BG", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const dm = (day: string) => `${Number(day.slice(8, 10))}.${Number(day.slice(5, 7))}`;
const hhmm = (slot: string) => slot.slice(11, 16);

/**
 * Стъпка 2 на /programa: „📅 Избери час за стратегическия разговор“.
 * Часовете са общите свободни на всички клоузъри (publicCloserSlots, като
 * /razgovor); кой поема срещата, избира системата — при „зает“ опитва
 * следващия. Записът минава през същия /api/booking/kloozar като /booking:
 * картон (намира се по телефона), среща, покани до човека, клоузъра и Ивайло.
 * Име, имейл и телефон идват от формата (имейлът трябва за поканата с линка).
 * Няма часове / грешка → „Екипът ще ти звънне за час.“ — лийдът вече е записан.
 */
export function ProgramaChas({
  closers,
  todayKey,
  ime: ime0,
  telefon: tel0,
  imeil: imeil0 = "",
}: {
  closers: PickerCloser[];
  todayKey: string;
  ime: string;
  telefon: string;
  /** от формата — попълнен предварително */
  imeil?: string;
}) {
  const bySlot = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const c of closers) for (const s of c.slots) m.set(s, [...(m.get(s) ?? []), c.id]);
    return m;
  }, [closers]);
  const [taken, setTaken] = useState<Set<string>>(new Set());
  const days = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const s of [...bySlot.keys()].sort()) {
      if (taken.has(s)) continue;
      const d = s.slice(0, 10);
      m.set(d, [...(m.get(d) ?? []), s]);
    }
    return [...m.entries()];
  }, [bySlot, taken]);

  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [ime, setIme] = useState(ime0);
  const [telefon, setTelefon] = useState(tel0);
  const [email, setEmail] = useState(imeil0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState<{ slot: string; who: string; meetUrl: string | null } | null>(null);

  const activeDay = day && days.some(([d]) => d === day) ? day : (days[0]?.[0] ?? null);
  const daySlots = days.find(([d]) => d === activeDay)?.[1] ?? [];

  const head = (
    <div className="mb-6 text-center">
      <p className="text-4xl">✅</p>
      <h3 className="mt-3 font-display text-2xl font-bold text-white">Кандидатурата ти е приета.</h3>
    </div>
  );

  if (done) {
    const d = done.slot.slice(0, 10);
    return (
      <div className="rounded-2xl border border-[#4ade80]/30 bg-[#4ade80]/[0.06] p-8 text-center" role="status">
        <p className="text-4xl">📅</p>
        <h3 className="mt-3 font-display text-2xl font-bold text-white">
          Записан си: {longDay(d)}, {hhmm(done.slot)}
        </h3>
        <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-[#c9c9d1]">
          Стратегическият разговор е с {done.who} от екипа на Ивайло, по българско време. Поканата с линка е на имейла ти.
        </p>
        {done.meetUrl ? (
          <a href={done.meetUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-[#facc15] underline">
            Линк за срещата (Google Meet)
          </a>
        ) : null}
      </div>
    );
  }

  if (!days.length || failed) {
    return (
      <div className="rounded-2xl border border-[#4ade80]/30 bg-[#4ade80]/[0.06] p-8 text-center" role="status">
        {head}
        <p className="mx-auto max-w-md text-lg leading-relaxed text-white">Екипът ще ти звънне за час.</p>
      </div>
    );
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!slot || busy) return;
    const err = imeGreshka(ime) ?? telefonGreshka(telefon) ?? (EMAIL_RE.test(email.trim()) ? null : "Провери имейла — на него идва поканата.");
    if (err) return setError(err);
    setBusy(true);
    setError(null);
    try {
      const ids = [...(bySlot.get(slot) ?? [])];
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
      for (const closerId of ids) {
        const res = await fetch("/api/booking/kloozar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            closer_id: closerId,
            slot,
            name: ime.trim(),
            email: email.trim(),
            phone: telefon.trim(),
            note: "Кандидатства от /programa (директната фуния)",
            source_url: window.location.href,
          }),
        });
        const j = (await res.json().catch(() => null)) as
          | { ok: true; bookingId: string; closer?: string; meetUrl: string | null }
          | { ok: false; error: string; code?: string }
          | null;
        if (j && j.ok) {
          try {
            trackBookingSuccess({ data: { uid: `crm_${j.bookingId}` } });
          } catch {
            /* аналитиката никога не чупи записването */
          }
          setDone({ slot, who: j.closer || closers.find((c) => c.id === closerId)?.name || "консултант", meetUrl: j.meetUrl });
          return;
        }
        if (j && !j.ok && j.code === "taken") continue;
        if (j && !j.ok && j.code === "invalid") {
          setError(j.error || "Провери полетата.");
          return;
        }
        // Сървърна грешка: лийдът вече е при екипа — не държим човека тук.
        setFailed(true);
        return;
      }
      setTaken((t) => new Set(t).add(slot));
      setSlot(null);
      setError("Този час току-що се зае. Избери друг.");
    } catch {
      setError("Няма връзка. Опитай пак.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-[#111114] p-5 sm:p-8">
      {head}
      <h3 className="text-center font-display text-xl font-bold text-white md:text-2xl">📅 Избери час за стратегическия разговор</h3>
      <p className="mt-2 text-center text-sm text-[#a1a1aa]">По българско време · Google Meet или по телефона</p>

      <div className="-mx-1 mt-6 flex gap-2 overflow-x-auto px-1 pb-2">
        {days.map(([d]) => {
          const on = d === activeDay;
          return (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDay(d);
                setSlot(null);
                setError(null);
              }}
              className={`flex min-w-[68px] shrink-0 flex-col items-center rounded-xl border px-3 py-2 text-sm transition ${
                on ? "border-[#facc15] bg-[#facc15] text-[#0b0b0d]" : "border-white/15 text-white hover:border-[#facc15]/50"
              }`}
            >
              <span className="text-xs uppercase">{d === todayKey ? "днес" : wdShort(d)}</span>
              <span className="font-bold">{dm(d)}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {daySlots.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setSlot(s);
              setError(null);
            }}
            className={`rounded-lg border px-3 py-2.5 text-sm font-semibold transition ${
              s === slot ? "border-[#facc15] bg-[#facc15] text-[#0b0b0d]" : "border-white/15 text-[#facc15] hover:border-[#facc15]/60"
            }`}
          >
            {hhmm(s)}
          </button>
        ))}
      </div>

      {slot ? (
        <form onSubmit={submit} noValidate className="mt-6 grid gap-3 border-t border-white/[0.08] pt-6 sm:grid-cols-2">
          <p className="text-sm text-white sm:col-span-2">
            <strong className="first-letter:uppercase">
              {longDay(slot.slice(0, 10))}, {hhmm(slot)}
            </strong>{" "}
            · 60 мин
          </p>
          <input value={ime} onChange={(e) => setIme(e.target.value)} placeholder="Име *" autoComplete="name" maxLength={80} className={INPUT} />
          <input
            value={telefon}
            onChange={(e) => setTelefon(e.target.value)}
            type="tel"
            inputMode="tel"
            placeholder="Телефон *"
            autoComplete="tel"
            maxLength={30}
            className={INPUT}
          />
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            placeholder="Имейл * (за поканата с линка)"
            autoComplete="email"
            maxLength={200}
            className={`${INPUT} sm:col-span-2`}
          />
          {error ? <p className="rounded-xl bg-[#f87171]/10 px-4 py-3 text-sm text-[#fca5a5] sm:col-span-2">{error}</p> : null}
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-[#facc15] px-7 py-4 text-base font-bold text-[#0b0b0d] transition hover:bg-[#fde047] disabled:opacity-60 sm:col-span-2"
          >
            {busy ? "Записвам…" : "Запази часа →"}
          </button>
        </form>
      ) : error ? (
        <p className="mt-4 rounded-xl bg-[#f87171]/10 px-4 py-3 text-sm text-[#fca5a5]">{error}</p>
      ) : null}
    </div>
  );
}
