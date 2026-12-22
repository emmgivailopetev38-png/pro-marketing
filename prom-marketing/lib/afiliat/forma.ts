import { normalizeBgPhone } from "@/lib/leads/obuchenie-az";
import { phoneKey9 } from "@/lib/team/manager-rules";

/* Полетата от формите: чисти, къси, без линкове в имената. */

export type Poleta = Record<string, string>;
export interface Sastoyanie {
  ok?: boolean;
  greshka?: string;
  saobshtenie?: string;
  /** въведеното се връща, за да не се пише наново след грешка */
  poleta?: Poleta;
}

const LINK_RE = /https?:|www\.|:\/\//i;

export function pole(fd: FormData, ime: string, max: number): string {
  const v = fd.get(ime);
  return typeof v === "string" ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, max) : "";
}

export function imeOk(v: string): boolean {
  return v.length >= 2 && /\p{L}{2}/u.test(v) && !LINK_RE.test(v);
}

export function telefon(raw: string): { phone: string; key: string } | null {
  const phone = normalizeBgPhone(raw);
  const key = phoneKey9(phone);
  return phone && key ? { phone, key } : null;
}

export function imeilOk(v: string): boolean {
  return /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(v);
}
