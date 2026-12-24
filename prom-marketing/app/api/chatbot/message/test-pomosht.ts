/* Общото за тестовете на маршрута: базата в паметта, заявката и записът след отговора. */
import { afterEach, beforeEach, vi } from "vitest";
import { createFakeSupabase, resetFakeIds, type FakeSupabase } from "@/lib/crm/fake-supabase";

export const SESIYA = "sesiya-123456";
const CHAS = 3600_000;
/** ISO час преди толкова часа. */
export const predi = (chasa: number): string => new Date(Date.now() - chasa * CHAS).toISOString();

export type Red = Record<string, unknown>;
export interface Podmeni {
  baza: unknown;
  db: FakeSupabase;
  sled: Array<() => unknown>;
  ip: number;
  puls: ReturnType<typeof vi.fn<(s: Red) => Promise<{ id: string | null; dublirano: boolean; prateni: number }>>>;
}

export function proba(h: Podmeni, POST: (r: Request) => Promise<Response>) {
  const mrezha = vi.fn(async () => new Response("{}"));
  const greshki = vi.spyOn(console, "error").mockImplementation(() => {});

  beforeEach(() => {
    resetFakeIds();
    h.db = createFakeSupabase();
    h.baza = h.db;
    h.sled = [];
    h.ip += 1; // нов адрес, за да не удари тавана между тестовете
    mrezha.mockClear();
    greshki.mockClear();
    h.puls.mockReset();
    // Както истинският Пулс: повторен ключ не влиза втори път.
    h.puls.mockImplementation(async (s) => {
      const lenta = (h.db.store.puls_sabitia ??= []);
      if (lenta.some((x) => x.dedupe_key === s.dedupe_key)) return { id: null, dublirano: true, prateni: 0 };
      lenta.push({ ...s, id: `p${lenta.length}`, created_at: new Date().toISOString() });
      return { id: `p${lenta.length - 1}`, dublirano: false, prateni: 1 };
    });
    vi.stubGlobal("fetch", mrezha);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  function zayavka(telo: Red, origin = "https://promarketing.pw") {
    return new Request("https://promarketing.pw/api/chatbot/message", {
      method: "POST",
      headers: { "content-type": "application/json", origin, "x-forwarded-for": `10.0.0.${h.ip}` },
      body: JSON.stringify({ sessionId: SESIYA, ...telo }),
    });
  }
  /** Праща и довършва записа след отговора. */
  async function prati(telo: Red) {
    const res = await POST(zayavka(telo));
    for (const fn of h.sled.splice(0)) await fn();
    return { status: res.status, telo: await res.json() };
  }
  return {
    mrezha,
    greshki,
    zayavka,
    prati,
    redove: (role?: string) => (h.db.store.chatbot_messages ?? []).filter((r) => !role || r.role === role),
    razgovor: () => h.db.store.chatbot_conversations[0],
    /** Известията, които са стигнали до лентата в Пулс. */
    izvestiya: () => (h.db.store.puls_sabitia ?? []).filter((x) => x.zaglavie),
  };
}
