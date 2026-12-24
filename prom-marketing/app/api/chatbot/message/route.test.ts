// @vitest-environment node
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { createFakeSupabase, resetFakeIds, type FakeSupabase } from "@/lib/crm/fake-supabase";

/** Маршрутът на чата без мрежа: базата и after() са подменени, двигателят е истинският. */
const h = vi.hoisted(() => ({
  baza: null as unknown,
  sled: [] as Array<() => unknown>,
  ip: 0,
}));
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => {
    if (!h.baza) throw new Error("няма база, ivan@firma.bg");
    return h.baza;
  },
}));
vi.mock("next/server", async (orig) => ({
  ...(await orig<typeof import("next/server")>()),
  after: (fn: () => unknown) => void h.sled.push(fn),
}));
vi.mock("@/lib/afiliat/zakachi", () => ({ zakachiOtLink: vi.fn(async () => {}) }));

import { POST } from "./route";
import { chat, KLUCH_NERAZBRAN, NACHALO } from "@/lib/chatbot/gotovi";
import { MODEL_GOTOVI } from "@/lib/chatbot/gotovi/zapis";

const SESIYA = "sesiya-123456";
const mrezha = vi.fn(async () => new Response("{}"));
const greshki = vi.spyOn(console, "error").mockImplementation(() => {});
let db: FakeSupabase;

function zayavka(telo: Record<string, unknown>, origin = "https://promarketing.pw") {
  return new Request("https://promarketing.pw/api/chatbot/message", {
    method: "POST",
    headers: { "content-type": "application/json", origin, "x-forwarded-for": `10.0.0.${h.ip}` },
    body: JSON.stringify({ sessionId: SESIYA, ...telo }),
  });
}
/** Праща и довършва записа след отговора. */
async function prati(telo: Record<string, unknown>) {
  const res = await POST(zayavka(telo));
  for (const fn of h.sled.splice(0)) await fn();
  return { status: res.status, telo: await res.json() };
}
const redove = (role?: string) => (db.store.chatbot_messages ?? []).filter((r) => !role || r.role === role);
const razgovor = () => db.store.chatbot_conversations[0];

beforeEach(() => {
  resetFakeIds();
  db = createFakeSupabase();
  h.baza = db;
  h.sled = [];
  h.ip += 1; // нов адрес, за да не удари тавана между тестовете
  mrezha.mockClear();
  greshki.mockClear();
  vi.stubGlobal("fetch", mrezha);
});
afterEach(() => vi.unstubAllGlobals());

describe("защитите", () => {
  it("чужд сайт → 403, нищо не се записва", async () => {
    expect((await POST(zayavka({ message: "Здравей" }, "https://chuzhd.example"))).status).toBe(403);
    expect(h.sled).toHaveLength(0);
  });
  it("повече от 30 съобщения от един адрес → 429", async () => {
    for (let i = 0; i < 30; i++) expect((await POST(zayavka({ message: "Здравей" }))).status).toBe(200);
    expect((await POST(zayavka({ message: "Здравей" }))).status).toBe(429);
  });
  it("счупено тяло → 400", async () => {
    expect((await POST(zayavka({ message: "" }))).status).toBe(400);
  });
});

describe("отговорът", () => {
  it("„Колко струва?“ → готовият отговор за цена, без нито една външна заявка", async () => {
    const ochakvan = chat.otgovori({ tekst: "Колко струва?" }, NACHALO);
    expect(ochakvan.namerenie).not.toBe(KLUCH_NERAZBRAN);
    const { status, telo } = await prati({ message: "Колко струва?", sastoyanie: NACHALO });
    expect(status).toBe(200);
    expect(telo).toMatchObject({ reply: ochakvan.tekst, namerenie: ochakvan.namerenie, collect: [] });
    expect(telo.suggestions).toEqual(ochakvan.butoni.map((b) => b.tekst));
    expect(mrezha).not.toHaveBeenCalled();
  });

  it("не чака базата: записът тръгва чак след отговора", async () => {
    expect((await POST(zayavka({ message: "Колко струва?" }))).status).toBe(200);
    expect(redove()).toHaveLength(0);
    expect(h.sled).toHaveLength(1);
  });

  it("бутон с ключ → отговорът на намерението, каквото и да пише на бутона", async () => {
    const kam = chat.kluchove[0];
    const { telo } = await prati({ message: "йцукен", kam });
    expect(telo).toMatchObject({ namerenie: kam, reply: chat.otgovori({ kam }).tekst });
    expect(redove("user")[0].metadata).toMatchObject({ namerenie: kam, kam });
  });

  it("телефон в текста → старото име на действието за формата", async () => {
    const { telo } = await prati({ message: "0888 123 456" });
    expect(telo.action).toBe("open_contact_form");
    expect(razgovor().visitor_phone).toBe("0888123456");
    expect(db.store.contacts ?? []).toHaveLength(0);
  });

  it("старото тяло от кеширан прозорец минава", async () => {
    const { status, telo } = await prati({ scope: "site_chatbot", message: "Колко струва?", visitor: {}, sourceUrl: "https://promarketing.pw/" });
    expect(status).toBe(200);
    expect(telo.reply).toBe(chat.otgovori({ tekst: "Колко струва?" }).tekst);
  });

  it("базата гърми → пак 200 с отговора, а в лога няма данни на човека", async () => {
    h.baza = null;
    const { status, telo } = await prati({ message: "Колко струва?" });
    expect(status).toBe(200);
    expect(telo.reply).toBeTruthy();
    expect(greshki).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(greshki.mock.calls)).not.toContain("ivan@firma.bg");
  });
});

describe("дневникът", () => {
  it("ред на човека и ред на бота, в този ред", async () => {
    const { telo } = await prati({ message: "Колко струва?" });
    const [chovek, bot] = redove();
    expect(chovek).toMatchObject({ role: "user", content: "Колко струва?", metadata: { namerenie: telo.namerenie } });
    expect(bot).toMatchObject({ role: "assistant", content: telo.reply, model: MODEL_GOTOVI, latency_ms: 0, metadata: { namerenie: telo.namerenie } });
    expect(String(bot.created_at) > String(chovek.created_at)).toBe(true);
    expect(razgovor()).toMatchObject({ session_id: SESIYA, status: "open", meta: { posledno: telo.namerenie, bransh: null } });
  });

  it("неразбран въпрос се отбелязва за /admin/chatbots", async () => {
    await prati({ message: "йцукен фывапр" });
    expect(redove("user")[0].metadata).toMatchObject({ namerenie: KLUCH_NERAZBRAN, tochki: 0 });
  });

  it("бутон с действие → само ред на човека", async () => {
    const { telo } = await prati({ message: "Запиши консултация", sabitie: "zapisvane" });
    expect(telo).toMatchObject({ reply: "", action: "none", namerenie: null });
    expect(redove("user")[0].metadata).toMatchObject({ sabitie: "zapisvane" });
    expect(redove("assistant")).toHaveLength(0);
  });

  it("второ съобщение влиза в същия разговор", async () => {
    await prati({ message: "Здравей" });
    await prati({ message: "Колко струва?" });
    expect(db.store.chatbot_conversations).toHaveLength(1);
    expect(redove()).toHaveLength(4);
  });

  it("надпревара: другата заявка е създала разговора между четенето и записа", async () => {
    let parvo = true;
    h.baza = {
      from(t: string) {
        const q = db.from(t);
        if (t === "chatbot_conversations" && parvo) {
          q.insert = ((row: Record<string, unknown>) => {
            parvo = false;
            db.store[t] = [{ ...row, id: "drugata" }];
            return { select: () => ({ single: async () => ({ data: null, error: { code: "23505" } }) }) };
          }) as unknown as typeof q.insert;
        }
        return q;
      },
    };
    await prati({ message: "Колко струва?" });
    expect(db.store.chatbot_conversations).toHaveLength(1);
    expect(redove().map((r) => r.conversation_id)).toEqual(["drugata", "drugata"]);
    expect(greshki).not.toHaveBeenCalled();
  });

  it("над дневния таван не се пише, но се отговаря", async () => {
    h.baza = {
      from: (t: string) => {
        const q = db.from(t);
        q.then = ((ok: (v: unknown) => unknown) => Promise.resolve({ data: null, count: 600, error: null }).then(ok)) as typeof q.then;
        return q;
      },
    };
    const { telo } = await prati({ message: "Колко струва?" });
    expect(telo.reply).toBeTruthy();
    expect(redove()).toHaveLength(0);
  });
});

describe("картонът", () => {
  const LIID = { message: "Остави телефон", sabitie: "liid", visitor: { name: "Иван", phone: "0888123456" } };

  it("изпратена форма → закача разговора към картона, без втори картон", async () => {
    db.store.contacts = [{ id: "k1", full_name: "Иван", phone: "+359888123456", stage: "lead" }];
    await prati({ message: "Колко струва?" });
    await prati(LIID);
    await prati(LIID); // двойно натискане
    expect(razgovor()).toMatchObject({ contact_id: "k1", status: "qualified", qualification_score: 100 });
    expect(db.store.contacts).toHaveLength(1);
    expect(db.store.contact_activities).toHaveLength(1);
    expect(db.store.contact_activities[0]).toMatchObject({
      contact_id: "k1",
      title: "Чат на сайта · разговор",
      body: "Попита в чата:\n• Колко струва?",
      metadata: { dedupe_key: `chatbot:${razgovor().id}` },
    });
  });

  it("няма картон с този телефон → само телефонът в разговора", async () => {
    await prati(LIID);
    expect(db.store.contacts ?? []).toHaveLength(0);
    expect(razgovor()).toMatchObject({ visitor_phone: "0888123456", status: "qualified", contact_id: null });
  });

  it("следващ въпрос не връща оставилия телефон в „отворен“", async () => {
    await prati(LIID);
    await prati({ message: "Здравей" });
    expect(razgovor()).toMatchObject({ status: "qualified", qualification_score: 100 });
  });

  it("имейл в текста: старият прозорец прави картон, новият чака формата", async () => {
    const message = "Колко струва? ivan@firma.bg";
    await prati({ message });
    expect(db.store.contacts ?? []).toHaveLength(0);
    await prati({ message, scope: "site_chatbot" });
    expect(db.store.contacts).toHaveLength(1);
    expect(db.store.contacts[0]).toMatchObject({ email: "ivan@firma.bg", source: "site_chatbot" });
  });
});
