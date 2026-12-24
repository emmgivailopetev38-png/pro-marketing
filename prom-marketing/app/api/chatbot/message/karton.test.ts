// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { Podmeni } from "./test-pomosht";

const h = vi.hoisted((): Podmeni => ({ baza: null, db: null as never, sled: [], ip: 0, puls: vi.fn() }));
vi.mock("@/lib/puls/zapis", () => ({ zapishiPuls: h.puls }));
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
import { proba } from "./test-pomosht";
import { NACHALO } from "@/lib/chatbot/gotovi";

const { prati, razgovor, izvestiya } = proba(h, POST);

const VAPROS = { message: "Колко струва?" };
const liid = (name: string, phone: string) => ({ message: "Остави телефон", sabitie: "liid", visitor: { name, phone } });
const LIID = liid("Иван", "0888123456");

/** Следата, която /api/leads/submit оставя, когато формата на чата е изпратена. */
const otFormata = (contact_id: string, promeni: { phone?: string; message?: string; tip?: string; predi?: number } = {}) => ({
  id: `f-${contact_id}`,
  contact_id,
  activity_type: promeni.tip ?? "website_form",
  created_at: new Date(Date.now() - (promeni.predi ?? 0)).toISOString(),
  metadata: { phone: promeni.phone ?? "0888123456", message: promeni.message ?? "Чат на сайта · остави телефон · /" },
});
const aktivnosti = () => h.db.store.contact_activities ?? [];
const razgovori = (contact_id: string) => aktivnosti().filter((a) => a.contact_id === contact_id && a.activity_type === "chatbot");

describe("изпратената форма закача разговора", () => {
  it("към картона ѝ, без втори картон; двойното натискане не дублира", async () => {
    h.db.store.contacts = [{ id: "k1", full_name: "Иван", phone: "+359888123456", stage: "lead" }];
    h.db.store.contact_activities = [otFormata("k1")];
    await prati(VAPROS);
    await prati(LIID);
    await prati(LIID);
    expect(razgovor()).toMatchObject({ contact_id: "k1", status: "qualified", qualification_score: 100 });
    expect(h.db.store.contacts).toHaveLength(1);
    expect(aktivnosti()).toHaveLength(2);
    expect(aktivnosti()[1]).toMatchObject({
      contact_id: "k1",
      activity_type: "chatbot",
      title: "Чат на сайта · разговор",
      body: "Попита в чата:\n• Колко струва?",
      created_by: "website",
      metadata: { conversation_id: razgovor().id, dedupe_key: `chatbot:${razgovor().id}` },
    });
    // формата е изпратена: известие „написа контакт“ няма
    expect(izvestiya()).toHaveLength(0);
  });

  it("въпросите отиват в картона на формата, дори телефонът да е в друг картон", async () => {
    // имейлът е на k1, а същият телефон стои в k2: формата пише в k1 и въпросите трябва да са там
    h.db.store.contacts = [
      { id: "k1", full_name: "Иван", email: "ivan@firma.bg", phone: "0899000000", stage: "lead" },
      { id: "k2", full_name: "Друг", phone: "0888123456", stage: "lead" },
    ];
    h.db.store.contact_activities = [otFormata("k1")];
    await prati(LIID);
    expect(razgovor().contact_id).toBe("k1");
    expect(razgovori("k1")).toHaveLength(1);
  });

  it("въпросите са по реда, в който са зададени; натиснатите бутони ги няма", async () => {
    h.db.store.contact_activities = [otFormata("k1")];
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() });
    for (const t of [VAPROS, { message: "Запиши консултация", sabitie: "zapisvane" }, { message: "Как работи?" }, LIID]) {
      await prati(t);
      vi.advanceTimersByTime(5000);
    }
    expect(razgovori("k1")[0].body).toBe("Попита в чата:\n• Колко струва?\n• Как работи?");
  });

  it("въпрос в същата милисекунда като формата не се губи, а дошлият след нея не влиза", async () => {
    h.db.store.contact_activities = [otFormata("k1")];
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() });
    await prati({ message: "Здравей" });
    h.db.store.chatbot_messages.push({ id: "posle", conversation_id: razgovor().id, role: "user", content: "Дошло после", metadata: {}, created_at: new Date(Date.now() + 500).toISOString() });
    await prati(VAPROS);
    await prati(LIID);
    expect(razgovori("k1")[0].body).toContain("• Здравей");
    expect(razgovori("k1")[0].body).toContain("• Колко струва?");
    expect(razgovori("k1")[0].body).not.toContain("Дошло после");
  });

  it("от две форми със същия телефон важи последната", async () => {
    h.db.store.contact_activities = [otFormata("stara", { predi: 10 * 60_000 }), otFormata("nova", { predi: 1000 }), otFormata("sredna", { predi: 5 * 60_000 })];
    await prati(LIID);
    expect(razgovor().contact_id).toBe("nova");
  });
});

describe("чужда следа не закача нищо", () => {
  // всяка примамка е сама: иначе един филтър скрива липсата на друг
  it.each([
    ["форма с друг телефон в същия миг", otFormata("k1", { phone: "0899000000" })],
    ["същият телефон, но форма от Академията", otFormata("k1", { message: "Академия · достъп до курса" })],
    ["същият телефон от /booking", otFormata("k1", { message: "/booking без свободни часове" })],
    ["бележка със същите данни", otFormata("k1", { tip: "note" })],
    ["формата е отпреди 16 минути", otFormata("k1", { predi: 16 * 60_000 })],
  ])("%s", async (_, sleda) => {
    h.db.store.contacts = [{ id: "k1", full_name: "Клиент", phone: "0888123456", stage: "won" }];
    h.db.store.contact_activities = [sleda];
    await prati({ message: "чужд текст" });
    await prati(LIID);
    expect(aktivnosti()).toHaveLength(1);
    expect(razgovor()).toMatchObject({ contact_id: null, visitor_phone: "0888123456", status: "qualified" });
  });

  it("няма следа изобщо → само телефонът в разговора", async () => {
    await prati(LIID);
    expect(h.db.store.contacts ?? []).toHaveLength(0);
    expect(aktivnosti()).toHaveLength(0);
    expect(razgovor()).toMatchObject({ visitor_phone: "0888123456", status: "qualified", contact_id: null });
  });

  it("въпросите вече са в картона, а разговорът го е изпуснал → връзката се връща без втори запис", async () => {
    await prati(VAPROS);
    h.db.store.contact_activities = [
      otFormata("k1"),
      { id: "a1", contact_id: "k1", activity_type: "chatbot", metadata: { dedupe_key: `chatbot:${razgovor().id}` } },
    ];
    await prati(LIID);
    expect(razgovor().contact_id).toBe("k1");
    expect(razgovori("k1")).toHaveLength(1);
  });
});

describe("втора форма от същия браузър", () => {
  async function dvama(posleParvata: () => void = () => {}) {
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() });
    const stapka = async (t: Record<string, unknown>) => {
      await prati(t);
      vi.advanceTimersByTime(5000);
    };
    h.db.store.contact_activities = [otFormata("k1")];
    await stapka({ message: "Правите ли сайтове?" });
    await stapka(LIID);
    posleParvata();
    await stapka(VAPROS);
    await stapka({ message: "Как работи?" });
    h.db.store.contact_activities.push(otFormata("k2", { phone: "0899222333" }));
    await stapka(liid("Мария", "0899222333"));
  }

  it("разговорът минава към новия картон, а в него влизат само въпросите след първата форма", async () => {
    await dvama();
    expect(razgovor()).toMatchObject({ contact_id: "k2", visitor_name: "Мария", visitor_phone: "0899222333" });
    expect(razgovori("k1").map((a) => a.body)).toEqual(["Попита в чата:\n• Правите ли сайтове?"]);
    expect(razgovori("k2").map((a) => a.body)).toEqual(["Попита в чата:\n• Колко струва?\n• Как работи?"]);
  });

  it("първото закачане не е успяло → нищо не се реже и въпросите не се губят", async () => {
    await dvama(() => {
      h.db.store.contact_activities = [];
      razgovor().contact_id = null;
    });
    expect(razgovori("k2").map((a) => a.body)).toEqual(["Попита в чата:\n• Правите ли сайтове?\n• Колко струва?\n• Как работи?"]);
  });

  it("новата форма не е намерена → старата връзка остава", async () => {
    h.db.store.contact_activities = [otFormata("k1")];
    await prati(LIID);
    await prati(liid("Мария", "0899222333"));
    expect(razgovor()).toMatchObject({ contact_id: "k1", visitor_phone: "0899222333" });
  });
});

describe("емоджи на границата на рязането", () => {
  // 299 букви и емоджи: рязане по кодови единици оставя половин знак и Postgres отказва реда
  const message = `${"а".repeat(299)}😀 и още`;
  const celi = (x: unknown) => {
    const s = String(x);
    expect(/[\uD800-\uDFFF]/u.test(s)).toBe(false);
    expect(s).toContain("…");
  };

  it("въпросите в картона", async () => {
    h.db.store.contact_activities = [otFormata("k1")];
    await prati({ message });
    await prati(LIID);
    celi(razgovori("k1")[0].body);
  });
  it("известието за контакт и за отказ", async () => {
    await prati({ message: `0888 123 456 ${"а".repeat(286)}😀 и още` });
    await prati({ message: `не ми звънете ${"а".repeat(285)}😀 и още`, sastoyanie: NACHALO });
    expect(izvestiya()).toHaveLength(2);
    for (const i of izvestiya()) celi(i.tekst);
  });
  it("картонът от стария прозорец", async () => {
    await prati({ message: `Колко струва? Искам среща. ivan@firma.bg ${"а".repeat(158)}😀 и още`, scope: "site_chatbot" });
    celi(aktivnosti()[0].body);
  });
});

describe("картон от стария прозорец", () => {
  it("имейл в текста: старият прозорец прави картон, новият чака формата", async () => {
    const message = "Колко струва? ivan@firma.bg";
    await prati({ message });
    expect(h.db.store.contacts ?? []).toHaveLength(0);
    await prati({ message, scope: "site_chatbot" });
    expect(h.db.store.contacts).toHaveLength(1);
    expect(h.db.store.contacts[0]).toMatchObject({ email: "ivan@firma.bg", source: "site_chatbot" });
  });
  it("следващ въпрос не връща оставилия телефон в „отворен“", async () => {
    await prati(LIID);
    await prati({ message: "Здравей" });
    expect(razgovor()).toMatchObject({ status: "qualified", qualification_score: 100 });
  });
});
