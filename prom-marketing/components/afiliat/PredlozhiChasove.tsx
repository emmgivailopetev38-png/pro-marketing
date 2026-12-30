"use client";

import { predlozhiChasove } from "@/lib/afiliat/sreshta-rules";
import { SpodeliTekst } from "./Spodeli";

/** Как партньорът си говори с човека: сменя готовите съобщения. */
export function TiVie({ vie, setVie }: { vie: boolean; setVie: (v: boolean) => void }) {
  return (
    <div role="group" aria-label="Обръщение в съобщението" className="mt-4 flex gap-2">
      {([false, true] as const).map((v) => (
        <button
          key={String(v)}
          type="button"
          aria-pressed={v === vie}
          onClick={() => setVie(v)}
          className={`min-h-[44px] rounded-xl border px-4 text-[15px] font-bold ${v === vie ? "border-[var(--v2-cyan-2)] bg-[var(--v2-cyan-2)] text-white" : "border-[var(--v2-line)] bg-white text-[var(--v2-ink)]"}`}
        >
          {v ? "на Вие" : "на ти"}
        </button>
      ))}
    </div>
  );
}

/** „💬 Предложи часове“: партньорът праща часовете в чата, човекът отговаря, партньорът натиска часа отдолу. */
export function PredlozhiChasove({ chasove, vie, setVie }: { chasove: string[]; vie: boolean; setVie: (v: boolean) => void }) {
  const tekst = predlozhiChasove(chasove, vie);
  if (!tekst) return null;
  return (
    <section className="v2-card mb-7 min-w-0 max-w-[640px] p-5" style={{ transform: "none" }}>
      <h2 className="text-[19px] font-extrabold leading-snug">💬 Предложи часове</h2>
      <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--v2-muted)]">Прати му най-близките свободни часове в чата. Щом ти отговори, избери часа отдолу и го запиши.</p>
      <TiVie vie={vie} setVie={setVie} />
      <p className="mt-4 whitespace-pre-line break-words rounded-xl border border-[var(--v2-line)] bg-white p-4 text-[15.5px] leading-relaxed">{tekst}</p>
      <SpodeliTekst tekst={tekst} />
    </section>
  );
}
