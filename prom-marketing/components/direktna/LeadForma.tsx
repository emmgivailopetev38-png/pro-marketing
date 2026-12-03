"use client";
import { useState } from "react";
import { track } from "@/lib/analytics/track";
import { newEventId, track as pixelTrack } from "@/lib/meta/pixel-client";
import { imeGreshka, telefonGreshka, type Stranica } from "@/lib/leads/direktna-funia";
import type { VslQuestion } from "@/lib/site/vsl";
import type { PickerCloser } from "@/components/booking/CloserSlotPicker";
import { ProgramaChas } from "./ProgramaChas";
import { INPUT } from "./stil";


const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"] as const;

/** UTM-ите и fbclid от адреса (рекламата ги слага). */
function fromUrl(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    const q = new URLSearchParams(window.location.search);
    for (const k of UTM_KEYS) {
      const v = q.get(k);
      if (v) out[k] = v.slice(0, k === "fbclid" ? 500 : 200);
    }
  } catch {
    /* без UTM */
  }
  return out;
}

/**
 * Формата на директната фуния → POST /api/lead. Задължителни: име и телефон.
 * Lead към пиксела тръгва САМО след успешен запис, със същия event_id, който
 * сървърът праща през Conversions API (Meta го брои веднъж).
 * /programa: въпросите отгоре, а след успеха — изборът на час (ProgramaChas).
 */
export function LeadForma({
  stranica,
  questions = [],
  submitLabel,
  closers = [],
  todayKey = "",
}: {
  stranica: Stranica;
  questions?: VslQuestion[];
  submitLabel: string;
  /** /programa: живите свободни часове на клоузърите (от сървъра) */
  closers?: PickerCloser[];
  todayKey?: string;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [ime, setIme] = useState("");
  const [telefon, setTelefon] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const set = (k: string, v: string) => setAnswers((a) => ({ ...a, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "sending") return;
    const err = imeGreshka(ime) ?? telefonGreshka(telefon);
    if (err) return setError(err);
    setState("sending");
    setError(null);
    const eventId = newEventId();
    try {
      const r = await fetch("/api/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ stranica, ime, telefon, otgovori: answers, event_id: eventId, website, ...fromUrl() }),
      });
      const j = (await r.json().catch(() => null)) as { ok?: boolean; already?: boolean; error?: string } | null;
      if (!r.ok || !j?.ok) throw new Error(j?.error || "Не успяхме да я изпратим. Опитай пак след малко.");
      // Повторно изпращане до 10 мин не е нов лийд — сървърът не праща второ събитие, браузърът също.
      if (!j.already) {
        pixelTrack("Lead", { eventID: eventId, params: { content_name: stranica, content_category: "direktna_funia" } });
      }
      track("direktna_lead", { stranica, filled: Object.values(answers).filter((v) => v.trim()).length });
      setState("done");
    } catch (err2) {
      setState("idle");
      setError(err2 instanceof Error ? err2.message : "Не успяхме да я изпратим. Опитай пак след малко.");
    }
  }

  if (state === "done") {
    if (stranica === "programa") {
      return <ProgramaChas closers={closers} todayKey={todayKey} ime={ime} telefon={telefon} />;
    }
    return (
      <div className="rounded-2xl border border-[#4ade80]/30 bg-[#4ade80]/[0.06] p-8 text-center" role="status">
        <p className="text-4xl">✅</p>
        <p className="mx-auto mt-3 max-w-md text-lg leading-relaxed text-white">
          Готово! Очаквай обаждане от екипа на Ивайло — същия или следващия работен ден. Ако не вдигнеш, пробваме пак.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6 rounded-2xl border border-white/10 bg-[#111114] p-5 sm:p-8">
      {questions.map((q, i) => (
        <fieldset key={q.key}>
          <legend className="mb-2 flex gap-2 text-base font-semibold text-white">
            <span className="text-[#facc15]">{i + 1}.</span>
            {q.label}
          </legend>
          {q.choices ? (
            <div className="flex flex-wrap gap-2">
              {q.choices.map((ch) => {
                const on = answers[q.key] === ch;
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => set(q.key, on ? "" : ch)}
                    aria-pressed={on}
                    className={`rounded-full border px-4 py-2 text-sm transition ${
                      on ? "border-[#facc15] bg-[#facc15] font-semibold text-[#0b0b0d]" : "border-white/15 text-[#d4d4d8] hover:border-[#facc15]/50"
                    }`}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>
          ) : q.long ? (
            <textarea
              value={answers[q.key] ?? ""}
              onChange={(e) => set(q.key, e.target.value)}
              placeholder={q.hint}
              rows={q.key === "sega" ? 4 : 3}
              maxLength={3000}
              className={`${INPUT} resize-y leading-relaxed`}
            />
          ) : (
            <input value={answers[q.key] ?? ""} onChange={(e) => set(q.key, e.target.value)} placeholder={q.hint} maxLength={300} className={INPUT} />
          )}
        </fieldset>
      ))}

      <div className={`grid gap-4 sm:grid-cols-2 ${questions.length ? "border-t border-white/[0.08] pt-6" : ""}`}>
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-white">Име *</span>
          <input required minLength={2} maxLength={80} autoComplete="name" value={ime} onChange={(e) => setIme(e.target.value)} className={INPUT} />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-white">Телефон *</span>
          <input
            required
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={30}
            placeholder="0888 123 456"
            value={telefon}
            onChange={(e) => setTelefon(e.target.value)}
            className={INPUT}
          />
        </label>
      </div>

      {/* Капан за ботове — човек не го вижда. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
        aria-hidden
      />

      {error && <p className="rounded-xl bg-[#f87171]/10 px-4 py-3 text-sm text-[#fca5a5]">{error}</p>}

      <button
        type="submit"
        disabled={state === "sending"}
        className="w-full rounded-full bg-[#facc15] px-7 py-4 text-base font-bold text-[#0b0b0d] transition hover:bg-[#fde047] disabled:opacity-60"
      >
        {state === "sending" ? "Изпращам…" : submitLabel}
      </button>
      <p className="text-center text-xs leading-relaxed text-[#6b6b74]">
        Обаждането е безплатно и без задължение. Данните ти остават при нас —{" "}
        <a href="/privacy" className="underline hover:text-[#a1a1aa]">
          Политика за поверителност
        </a>
      </p>
    </form>
  );
}
