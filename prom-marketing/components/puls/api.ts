// Заявките към сървъра на „Пулс“. Викат се само в живия режим.
import type { PulsNastroiki, PulsSabitie, PulsTema, PulsUstroistvo } from "@/lib/puls/types";

export class PulsGreshka extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

async function vikni<T>(pat: string, method = "GET", tialo?: unknown): Promise<T> {
  const r = await fetch(`/api/puls/${pat}`, {
    method,
    cache: "no-store",
    headers: tialo === undefined ? undefined : { "Content-Type": "application/json" },
    body: tialo === undefined ? undefined : JSON.stringify(tialo),
  });
  const j = (await r.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!r.ok || !j) throw new PulsGreshka(j?.error ?? "Сървърът не отговори.", r.status);
  return j;
}

export const pulsApi = {
  lenta(a: { tema?: PulsTema | null; predi?: string | null; limit: number }) {
    const q = new URLSearchParams({ limit: String(a.limit) });
    if (a.tema) q.set("tema", a.tema);
    if (a.predi) q.set("predi", a.predi);
    return vikni<{ sabitia: PulsSabitie[]; neprocheteni: number }>(`lenta?${q}`);
  },
  procheteno: (id?: string) => vikni<{ ok: true; neprocheteni: number }>("procheteno", "POST", id ? { id } : {}),
  abonirai: (a: { endpoint: string; keys: { p256dh: string; auth: string }; ustroistvo: string }) => vikni<{ ok: true }>("abonament", "POST", a),
  otpishi: (a: { endpoint?: string; id?: string }) => vikni<{ ok: true }>("abonament", "DELETE", a),
  nastroiki: () => vikni<{ nastroiki: PulsNastroiki; ustroistva: PulsUstroistvo[] }>("nastroiki"),
  zapisNastroiki: (n: PulsNastroiki) => vikni<{ ok: true }>("nastroiki", "POST", n),
  test: () => vikni<{ ok: true; prateni: number }>("test", "POST", {}),
};

/** Грешката като изречение за екрана. */
export function greshkaTekst(e: unknown, kakvo: string): string {
  if (e instanceof PulsGreshka && (e.status === 401 || e.status === 403)) return "Входът ти е изтекъл. Влез отново в CRM-а и отвори приложението пак.";
  if (typeof navigator !== "undefined" && !navigator.onLine) return "Няма интернет. Опитай пак, когато се върне.";
  return `${kakvo} Опитай пак след малко.`;
}
