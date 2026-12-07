/**
 * Помощниците в браузъра: localStorage (винаги в try/catch — демото работи
 * и без него), PDF от маршрута, споделяне, снимка, SHA-256.
 */
import { sha256Hex, type ProtokolZapis } from "@/lib/protokol/logika";

/* ───────────── localStorage ───────────── */

export const kluch = (firma: string, ime: string) => `pm_protokol_${firma}_${ime}`;

export function chetiJson<T>(k: string, rezerva: T): T {
  try {
    const v = window.localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : rezerva;
  } catch {
    return rezerva;
  }
}

export function pishiJson(k: string, v: unknown): boolean {
  try {
    window.localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}

export function iztrii(k: string): void {
  try {
    window.localStorage.removeItem(k);
  } catch {}
}

/**
 * Архивът с протоколите. Подписаното съдържание не се пипа (иначе SHA-256 вече
 * не съвпада), затова при пълна памет махаме цели протоколи — най-старите.
 */
export function zapaziArhiv(k: string, arhiv: ProtokolZapis[]): { ok: boolean; premahnati: number; zapazeni: ProtokolZapis[] } {
  for (let premahnati = 0; premahnati < arhiv.length; premahnati++) {
    const zapazeni = arhiv.slice(0, arhiv.length - premahnati);
    if (pishiJson(k, zapazeni)) return { ok: true, premahnati, zapazeni };
  }
  return { ok: false, premahnati: 0, zapazeni: arhiv };
}

/* ───────────── SHA-256 ───────────── */

export async function sha256(tekst: string): Promise<string> {
  try {
    if (globalThis.crypto?.subtle) {
      const d = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(tekst));
      return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
    }
  } catch {}
  return sha256Hex(tekst);
}

/* ───────────── PDF ───────────── */

export async function vzemiPdf(zapis: ProtokolZapis): Promise<Blob> {
  const r = await fetch("/api/demo/protokol/pdf", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(zapis),
  });
  if (!r.ok) {
    let poruka = "PDF-ът не се създаде. Опитайте пак.";
    try {
      const j = (await r.json()) as { greshka?: string };
      if (j.greshka) poruka = j.greshka;
    } catch {}
    throw new Error(poruka);
  }
  return r.blob();
}

export function svali(blob: Blob, ime: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = ime;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * „Прати на клиента“: системното споделяне с PDF файла (Viber, имейл…).
 * Където го няма — PDF-ът се сваля и се отваря имейл до клиента.
 */
export async function prati(
  blob: Blob,
  ime: string,
  p: { zaglavie: string; tekst: string; email: string }
): Promise<"spodeleno" | "otkazano" | "rezerva"> {
  const fail = new File([blob], ime, { type: "application/pdf" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [fail] })) {
    try {
      await nav.share({ files: [fail], title: p.zaglavie, text: p.tekst });
      return "spodeleno";
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return "otkazano";
    }
  }
  svali(blob, ime);
  const tyalo = `${p.tekst}\n\nPDF-ът е свален на устройството, прикачете го към писмото.`;
  window.location.href = `mailto:${encodeURIComponent(p.email)}?subject=${encodeURIComponent(p.zaglavie)}&body=${encodeURIComponent(tyalo)}`;
  return "rezerva";
}

/* ───────────── снимка ───────────── */

/** Снимката от камерата → JPEG до 1280 px по дългата страна (обикновено 150–400 KB). */
export async function kompresiraiSnimka(fail: File, maks = 1280, kachestvo = 0.78): Promise<string> {
  const url = URL.createObjectURL(fail);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Снимката не може да се отвори."));
      i.src = url;
    });
    const k = Math.min(1, maks / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round(img.naturalWidth * k));
    const h = Math.max(1, Math.round(img.naturalHeight * k));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Снимката не може да се обработи.");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return c.toDataURL("image/jpeg", kachestvo);
  } finally {
    URL.revokeObjectURL(url);
  }
}
