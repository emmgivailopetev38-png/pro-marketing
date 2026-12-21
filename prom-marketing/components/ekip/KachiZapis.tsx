"use client";
import { useRef, useState } from "react";
import { SAGLASIE_TEKST } from "@/lib/team/razgovor-zapis-rules";
import { kachiZapis, prodalzhitelnost } from "./zapis-kachi";

/**
 * „📎 Качи запис на разговора“ — файлът от записващото приложение на телефона (до 50 MB).
 * Качва се направо в частния бъкет; преписът идва във фон и излиза в картона.
 * Полето е БЕЗ name — не тръгва с формата на картата.
 */
export function KachiZapis({ contactId }: { contactId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [st, setSt] = useState<{ s: "idle" | "kachva" | "gotovo" | "greshka"; tekst?: string }>({ s: "idle" });

  const izbran = async (file: File | undefined) => {
    if (!file) return;
    setSt({ s: "kachva" });
    const sekundi = await prodalzhitelnost(file);
    const res = await kachiZapis({ contactId, vid: "razgovor", file, name: file.name, sekundi });
    if (input.current) input.current.value = "";
    if (!res.ok) setSt({ s: "greshka", tekst: res.error });
    else setSt({ s: "gotovo", tekst: "✓ Записът е качен. Преписът ще излезе в картона след минута-две." });
  };

  return (
    <div className="space-y-1">
      <input
        ref={input}
        type="file"
        accept="audio/*,.m4a,.mp3,.wav,.aac,.amr,.ogg,.opus,.3gp"
        className="hidden"
        onChange={(e) => izbran(e.target.files?.[0])}
        aria-label="Файл със записа на разговора"
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={st.s === "kachva"}
        className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-[var(--color-text-primary)] disabled:opacity-60"
      >
        {st.s === "kachva" ? "⏳ Качва…" : "📎 Качи запис на разговора"}
      </button>
      <p className="text-[10px] leading-snug text-[var(--color-text-tertiary)]">{SAGLASIE_TEKST}</p>
      {st.s === "gotovo" && <p className="text-xs text-emerald-300">{st.tekst}</p>}
      {st.s === "greshka" && <p className="text-xs text-red-300">{st.tekst}</p>}
    </div>
  );
}
