"use client";
import { useState } from "react";
import { phoneKey } from "@/lib/team/prospects-rules";

/**
 * Малкият бутон 📋 до телефона на лийда (30.11.2026, Сезер): кликът по номера
 * звъни, а сетърът често иска само да го копира (Viber, WhatsApp, бележка).
 * Копира номера като +359…; не намери ли български номер — копира го както е.
 */
export function CopyPhone({ phone, className = "" }: { phone: string | null | undefined; className?: string }) {
  const [done, setDone] = useState(false);
  const raw = String(phone ?? "").trim();
  if (!raw) return null;
  const k = phoneKey(raw);
  const value = k ? `+${k}` : raw;

  async function copy(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Стар браузър или без https: резервен път през скрито поле.
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {}
      ta.remove();
    }
    setDone(true);
    setTimeout(() => setDone(false), 1500);
  }

  return (
    <button
      type="button"
      onClick={copy}
      title="Копирай номера"
      aria-label="Копирай номера"
      className={`inline-flex items-center justify-center rounded-md border border-white/15 px-1.5 py-0.5 text-xs leading-none text-[var(--color-text-secondary)] hover:border-[var(--color-accent-cyan)]/50 hover:text-[var(--color-accent-cyan)] ${className}`}
    >
      {done ? "✓" : "📋"}
    </button>
  );
}
