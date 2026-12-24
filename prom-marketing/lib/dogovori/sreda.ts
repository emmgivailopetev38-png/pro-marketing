/** Дребното, което ползват всички сървърни файлове на договорите (24.12.2026). */
import "server-only";

export type Rez<T = object> = ({ ok: true } & T) | { ok: false; greshka: string; poleta?: Record<string, string> };
export const ne = (greshka: string, poleta?: Record<string, string>) => ({ ok: false as const, greshka, ...(poleta ? { poleta } : {}) });

/** Откъде идва заявката. Взима се от headers() в действието: clientIp(...) и user-agent. */
export interface Otkade {
  ip: string | null;
  ua: string | null;
}

const SITE = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw").replace(/\/$/, "");
/** Страницата на клиента. Търговецът я копира и я праща сам. */
export const dogovorAdres = (token: string) => `${SITE()}/dogovor/${token}`;
export const dogovorEkipPat = (id: string) => `/ekip/dogovori/${id}`;
export const dogovorEkipAdres = (id: string) => `${SITE()}${dogovorEkipPat(id)}`;

/** В логовете: само id и стъпка. Имейл или токен в текста на грешката се заличават. */
export function logGreshka(stapka: string, id: string | null, e: unknown): void {
  const t = e instanceof Error ? e.message : typeof e === "string" ? e : "грешка";
  console.error(`[dogovori] ${stapka} ${id ?? ""}:`, t.replace(/[^\s<>"']+@[^\s<>"']+/g, "***").replace(/[a-z2-9]{24,40}/g, "***").slice(0, 300));
}
