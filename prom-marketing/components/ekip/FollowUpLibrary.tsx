"use client";
import { useState } from "react";
import {
  FOLLOW_UP,
  FOLLOW_UP_GRAFIK,
  FOLLOW_UP_GRAFIK_MSG,
  FOLLOW_UP_VIDEA,
  followUpText,
  materialLink,
  type FollowUpMaterial,
  type FollowUpMsg,
  type FollowUpPat,
} from "@/lib/team/follow-up";

type Tab = FollowUpPat | "videa" | "grafik";
type Forma = "auto" | "ti" | "vie";

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "pari", label: "💜 Пари с AI" },
  { id: "biznes", label: "🏢 Бизнес" },
  { id: "videa", label: "🎥 Видео отзиви" },
  { id: "grafik", label: "📆 Графикът" },
];

/**
 * Follow-up библиотеката: човекът каза X → пращаш материала за X с готовото
 * съобщение (името му, „ти“ или „Вие“, линкът и подписът са вътре).
 */
export function FollowUpLibrary() {
  const [tab, setTab] = useState<Tab>("pari");
  const [ime, setIme] = useState("");
  const [forma, setForma] = useState<Forma>("auto");
  const [copied, setCopied] = useState<string | null>(null);

  const formFor = (pat: FollowUpPat): "ti" | "vie" => (forma === "auto" ? (pat === "pari" ? "ti" : "vie") : forma);

  async function copy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied((c) => (c === id ? null : c)), 1800);
    } catch {
      setCopied(null);
    }
  }

  const btn = "rounded-md border px-2.5 py-1 text-xs font-semibold";
  const msgFor = (m: FollowUpMsg, pat: FollowUpPat) => m[formFor(pat)];

  function card(m: FollowUpMaterial) {
    const link = materialLink(m);
    // „и за двата пътя“: формата (ти/Вие) следва отворения раздел
    const pat: FollowUpPat = m.oba && (tab === "pari" || tab === "biznes") ? tab : m.pat;
    const text = followUpText(msgFor(m.msg, pat), ime, link);
    return (
      <li key={m.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
        <div className="flex flex-wrap gap-1.5">
          {m.kazva.map((k) => (
            <span key={k} className="rounded-full border border-amber-300/30 bg-amber-400/[0.06] px-2 py-0.5 text-[11px] text-amber-100">
              „{k}“
            </span>
          ))}
        </div>
        <p className="mt-2 text-sm font-semibold">
          {m.pdf ? "📄 " : "🔗 "}
          {m.title}
          {m.pages ? <span className="font-normal text-[var(--color-text-tertiary)]"> · {m.pages} стр.</span> : null}
        </p>
        <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">{m.about}</p>
        {m.chesto && <p className="mt-0.5 text-[11px] text-[var(--color-text-tertiary)]">Колко често: {m.chesto}</p>}
        <p className="mt-2 whitespace-pre-wrap rounded-lg border border-white/10 bg-black/20 p-2 text-xs leading-relaxed text-[var(--color-text-secondary)]">{text}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => copy(`${m.id}-msg`, text)} className={`${btn} border-[var(--color-accent-cyan)]/50 text-[var(--color-accent-cyan)]`}>
            {copied === `${m.id}-msg` ? "✓ копирано" : "📋 Копирай съобщението"}
          </button>
          {link && (
            <a href={link} target="_blank" rel="noreferrer" className={`${btn} border-white/20 text-[var(--color-text-secondary)]`}>
              {m.pdf ? "📄 Отвори PDF" : "🔗 Отвори"}
            </a>
          )}
          {link && (
            <button type="button" onClick={() => copy(`${m.id}-link`, link)} className={`${btn} border-white/20 text-[var(--color-text-secondary)]`}>
              {copied === `${m.id}-link` ? "✓ копирано" : "🔗 Само линка"}
            </button>
          )}
        </div>
      </li>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-secondary)]">
        <label className="flex items-center gap-2">
          Името му:
          <input
            value={ime}
            onChange={(e) => setIme(e.target.value)}
            placeholder="напр. Мария"
            className="w-36 rounded-md border border-white/15 bg-black/20 px-2 py-1 text-sm"
          />
        </label>
        <span className="ml-1">Пишеш му на:</span>
        {(["auto", "ti", "vie"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setForma(f)}
            className={`rounded-md border px-2 py-0.5 ${forma === f ? "border-[var(--color-accent-cyan)]/60 text-[var(--color-accent-cyan)]" : "border-white/15"}`}
          >
            {f === "auto" ? "както е прието" : f === "ti" ? "„ти“" : "„Вие“"}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${tab === t.id ? "border-violet-300/60 bg-violet-500/15" : "border-white/10 bg-white/[0.02]"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {(tab === "pari" || tab === "biznes") && (
        <ul className="space-y-2">
          {FOLLOW_UP.filter((m) => m.pat === tab || m.oba).map(card)}
        </ul>
      )}

      {tab === "videa" && (
        <ul className="space-y-2">
          <li className="text-xs text-[var(--color-text-secondary)]">Видеата са по-долу в „⭐ Отзиви на доволни клиенти“: сваляш краткото (9:16) и го пращаш като видео, после това съобщение.</li>
          {FOLLOW_UP_VIDEA.map((v) => {
            const pat: FollowUpPat = v.id === "kati-mentorska" ? "pari" : "biznes";
            const text = followUpText(msgFor(v.msg, pat), ime);
            return (
              <li key={v.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                <p className="text-sm font-semibold">🎥 {v.koi}</p>
                <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">За: {v.za}</p>
                <p className="mt-2 whitespace-pre-wrap rounded-lg border border-white/10 bg-black/20 p-2 text-xs leading-relaxed text-[var(--color-text-secondary)]">{text}</p>
                <button type="button" onClick={() => copy(`${v.id}-msg`, text)} className={`${btn} mt-2 border-[var(--color-accent-cyan)]/50 text-[var(--color-accent-cyan)]`}>
                  {copied === `${v.id}-msg` ? "✓ копирано" : "📋 Копирай съобщението"}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {tab === "grafik" && (
        <div className="space-y-2">
          <ol className="space-y-1.5">
            {FOLLOW_UP_GRAFIK.map((g) => (
              <li key={g.den} className="rounded-lg border border-white/10 px-3 py-2 text-sm">
                <span className="font-semibold">{g.den}:</span> <span className="text-[var(--color-text-secondary)]">{g.kakvo}</span>
              </li>
            ))}
          </ol>
          <ul className="space-y-2">
            {FOLLOW_UP_GRAFIK_MSG.map((g) => {
              const text = followUpText(msgFor(g.msg, "pari"), ime);
              return (
                <li key={g.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  <p className="text-sm font-semibold">{g.den}</p>
                  <p className="mt-2 whitespace-pre-wrap rounded-lg border border-white/10 bg-black/20 p-2 text-xs leading-relaxed text-[var(--color-text-secondary)]">{text}</p>
                  <button type="button" onClick={() => copy(`${g.id}-msg`, text)} className={`${btn} mt-2 border-[var(--color-accent-cyan)]/50 text-[var(--color-accent-cyan)]`}>
                    {copied === `${g.id}-msg` ? "✓ копирано" : "📋 Копирай съобщението"}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="text-[11px] text-[var(--color-text-tertiary)]">
            [ден] и [час] ги сменяш в чата, преди да пратиш. Каже ли „спрете“, спираш всичко и затваряш картона.
          </p>
        </div>
      )}
    </div>
  );
}
