"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { viberForward } from "@/lib/partnyor/rules";

/** Заявка към /api/partnyor/<token> + статус под бутона. */
export function useApi(token: string) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; text: string; key: string } | null>(null);

  async function send<T extends Record<string, unknown>>(key: string, payload: Record<string, unknown>): Promise<(T & { ok: true }) | null> {
    setBusy(key);
    setStatus(null);
    try {
      const res = await fetch(`/api/partnyor/${token}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; error?: string } & T;
      if (!res.ok || !j.ok) {
        setStatus({ ok: false, text: j.error ?? "Нещо не мина. Опитай пак след малко.", key });
        return null;
      }
      setStatus({ ok: true, text: j.message ?? "Готово.", key });
      router.refresh();
      return j as T & { ok: true };
    } catch {
      setStatus({ ok: false, text: "Няма връзка. Опитай пак.", key });
      return null;
    } finally {
      setBusy(null);
    }
  }

  return { busy, status, send };
}

export function Status({ s, k }: { s: { ok: boolean; text: string; key: string } | null; k: string }) {
  if (!s || s.key !== k) return null;
  return <p className={`pt-status ${s.ok ? "ok" : "err"}`}>{s.text}</p>;
}

/** „📋 Копирай“ + „Прати във Viber“ за готов текст. */
export function KopiraiViber({ text, small }: { text: string; small?: boolean }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }
  const cls = small ? "pt-b sm" : "pt-b";
  return (
    <div className="pt-row" style={{ marginTop: 8 }}>
      <button type="button" className={cls} onClick={copy}>
        {copied ? "✅ Копирано" : "📋 Копирай"}
      </button>
      <a className={`${cls} vb`} href={viberForward(text)}>
        💬 Прати във Viber
      </a>
    </div>
  );
}

export function fmtDen(iso: string): string {
  return new Date(iso).toLocaleString("bg-BG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Sofia" });
}

export function fmtDenKratko(iso: string): string {
  return new Date(iso).toLocaleDateString("bg-BG", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Sofia" });
}
