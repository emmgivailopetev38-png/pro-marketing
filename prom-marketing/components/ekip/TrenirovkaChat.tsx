"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TRENIROVKA_SCENARII, type DialogRed, type Razbor } from "@/lib/team/trenirovka-scenarii";

/**
 * „🏋️ Тренировка“ — човекът избира сценарий, AI-то играе лийда, той пише
 * репликите си. „Приключи“ → разбор с оценка, записва се в trenirovki.
 */
export function TrenirovkaChat() {
  const router = useRouter();
  const [sid, setSid] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogRed[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState<"reply" | "razbor" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [razbor, setRazbor] = useState<(Razbor & { saved: boolean }) | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const s = TRENIROVKA_SCENARII.find((x) => x.id === sid) ?? null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [dialog.length, busy, razbor]);

  function start(id: string) {
    const sc = TRENIROVKA_SCENARII.find((x) => x.id === id);
    if (!sc) return;
    setSid(id);
    setDialog([{ ot: "lead", text: sc.parvaReplika }]);
    setDraft("");
    setErr(null);
    setRazbor(null);
  }

  async function call(body: Record<string, unknown>) {
    const r = await fetch("/api/ekip/trenirovka", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
    if (!r.ok) throw new Error(typeof j.error === "string" ? j.error : "Нещо се обърка. Пробвай пак.");
    return j;
  }

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const text = draft.trim();
    if (!s || !text || busy) return;
    const next: DialogRed[] = [...dialog, { ot: "az", text }];
    setDialog(next);
    setDraft("");
    setErr(null);
    setBusy("reply");
    try {
      const j = await call({ scenarii_id: s.id, dialog: next });
      setDialog([...next, { ot: "lead", text: String(j.reply ?? "…") }]);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Нещо се обърка.");
    } finally {
      setBusy(null);
    }
  }

  async function finish() {
    if (!s || busy) return;
    setErr(null);
    setBusy("razbor");
    try {
      const j = await call({ scenarii_id: s.id, dialog, finish: true });
      setRazbor({ ...(j.razbor as Razbor), saved: j.saved === true });
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Нещо се обърка.");
    } finally {
      setBusy(null);
    }
  }

  if (!s) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {TRENIROVKA_SCENARII.map((x) => (
          <button
            key={x.id}
            type="button"
            onClick={() => start(x.id)}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition hover:border-[var(--color-accent-cyan)]/50"
          >
            <p className="font-semibold">{x.ime}</p>
            <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{x.opisanie}</p>
            <p className="mt-2 text-xs text-[var(--color-accent-cyan)]">🎯 {x.cel}</p>
          </button>
        ))}
      </div>
    );
  }

  const mine = dialog.filter((r) => r.ot === "az").length;
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-semibold">{s.ime}</p>
            <p className="mt-0.5 text-sm text-[var(--color-text-secondary)]">{s.opisanie}</p>
            <p className="mt-1 text-xs text-[var(--color-accent-cyan)]">🎯 {s.cel}</p>
          </div>
          <button type="button" onClick={() => setSid(null)} className="rounded-full border border-white/10 px-3 py-1 text-xs text-[var(--color-text-secondary)]">
            ← Друг сценарий
          </button>
        </div>
      </div>

      <div className="space-y-2 rounded-2xl border border-white/10 bg-black/20 p-3">
        {dialog.map((r, i) => (
          <div key={i} className={`flex ${r.ot === "az" ? "justify-end" : "justify-start"}`}>
            <p
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${
                r.ot === "az" ? "bg-[var(--color-accent-cyan)]/15 text-[var(--color-text-primary)]" : "border border-white/10 bg-white/[0.04]"
              }`}
            >
              <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-tertiary)]">
                {r.ot === "az" ? "Ти" : "Лийдът"}
              </span>
              {r.text}
            </p>
          </div>
        ))}
        {busy === "reply" && <p className="text-xs text-[var(--color-text-tertiary)]">Лийдът пише…</p>}
        <div ref={endRef} />
      </div>

      {err && <p className="rounded-lg border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">{err}</p>}

      {razbor ? (
        <div className="space-y-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.05] p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-semibold">Разборът</h2>
            <p className="text-2xl font-bold tabular-nums text-emerald-200">{razbor.ocenka}/10</p>
          </div>
          {razbor.dobre.length > 0 && (
            <div>
              <p className="text-sm font-semibold">✅ Какво беше добре</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-[var(--color-text-secondary)]">
                {razbor.dobre.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </div>
          )}
          {razbor.za_podobrenie.length > 0 && (
            <div>
              <p className="text-sm font-semibold">🔧 Какво да подобриш</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-[var(--color-text-secondary)]">
                {razbor.za_podobrenie.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </div>
          )}
          {razbor.savet && (
            <p className="rounded-lg border border-[var(--color-accent-cyan)]/30 bg-[var(--color-accent-cyan)]/[0.06] px-3 py-2 text-sm">💡 {razbor.savet}</p>
          )}
          {!razbor.saved && <p className="text-xs text-amber-300">Разборът не се записа в историята, но можеш да го прочетеш тук.</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => start(s.id)} className="rounded-xl border border-white/15 px-3 py-2 text-sm font-semibold">
              🔁 Пак същия
            </button>
            <button type="button" onClick={() => setSid(null)} className="rounded-xl border border-white/15 px-3 py-2 text-sm">
              Друг сценарий
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={send} className="space-y-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            rows={2}
            placeholder="Какво казваш…"
            disabled={!!busy}
            className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm outline-none focus:border-[var(--color-accent-cyan)]/60"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={!!busy || !draft.trim()}
              className="rounded-xl px-4 py-2 text-sm font-bold disabled:opacity-50"
              style={{ background: "var(--color-accent-cyan)", color: "var(--color-bg-void)" }}
            >
              Изпрати
            </button>
            <button
              type="button"
              onClick={finish}
              disabled={!!busy || mine < 2}
              title={mine < 2 ? "Разменете поне две реплики" : undefined}
              className="rounded-xl border border-emerald-400/50 px-4 py-2 text-sm font-semibold text-emerald-200 disabled:opacity-50"
            >
              {busy === "razbor" ? "Разборът се готви…" : "Приключи и дай разбор"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
