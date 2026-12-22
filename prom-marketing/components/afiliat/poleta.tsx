"use client";

import { useFormStatus } from "react-dom";
import type { Sastoyanie } from "@/lib/afiliat/forma";

export const POLE =
  "w-full rounded-xl border border-[var(--v2-line)] bg-[rgba(255,255,255,0.04)] px-4 py-3.5 text-[16px] text-[var(--v2-ink)] outline-none placeholder:text-[var(--v2-faint)] focus:border-[var(--v2-cyan-2)]";

export function Pole({ ime, etiket, pomosht, children, ...p }: { ime: string; etiket: string; pomosht?: string; children?: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[14.5px] font-semibold text-[var(--v2-ink)]">
        {etiket}
        {p.required ? " *" : ""}
      </span>
      {children ?? <input name={ime} className={POLE} {...p} />}
      {pomosht ? <span className="mt-1 block text-[13px] text-[var(--v2-muted)]">{pomosht}</span> : null}
    </label>
  );
}

export function Otmetka({ ime, children }: { ime: string; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-[14.5px] leading-snug text-[var(--v2-muted)]">
      <input type="checkbox" name={ime} required className="mt-0.5 h-6 w-6 shrink-0 accent-[var(--v2-cyan)]" />
      <span>{children}</span>
    </label>
  );
}

export function Izprati({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="v2-btn v2-btn-primary is-lg w-full justify-center disabled:opacity-60">
      {pending ? "Записвам…" : children}
    </button>
  );
}

export function Rezultat({ s }: { s: Sastoyanie | null }) {
  if (!s?.greshka && !s?.saobshtenie) return null;
  return (
    <p role={s.greshka ? "alert" : "status"} className="rounded-xl border px-4 py-3 text-[15px] font-semibold leading-snug" style={{ borderColor: s.greshka ? "#fb7185" : "var(--v2-mint)", color: s.greshka ? "#fda4af" : "var(--v2-mint)" }}>
      {s.greshka ?? s.saobshtenie}
    </p>
  );
}
