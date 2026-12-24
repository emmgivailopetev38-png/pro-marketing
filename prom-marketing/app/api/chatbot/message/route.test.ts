// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { Podmeni } from "./test-pomosht";

/** Маршрутът на чата без мрежа: базата и after() са подменени, двигателят е истинският. */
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
import { predi, proba, SESIYA } from "./test-pomosht";
import { chat, KLUCH_NERAZBRAN, NACHALO } from "@/lib/chatbot/gotovi";
import { MODEL_GOTOVI } from "@/lib/chatbot/gotovi/zapis";
import { SAIT_TEL_DISPLAY } from "@/lib/site/kontakt";

const { prati, redove, razgovor, zayavka, mrezha, greshki } = proba(h, POST);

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
    // новият прозорец не чете отговора: бутоните му са от двигателя в браузъра
    expect(telo.suggestions).toEqual([]);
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
    expect(h.db.store.contacts ?? []).toHaveLength(0);
  });
});

describe("кешираният стар прозорец", () => {
  const STAR = { scope: "site_chatbot", visitor: {}, sourceUrl: "https://promarketing.pw/" };

  it("старото тяло минава и получава само бутони, които работят и като текст", async () => {
    const { status, telo } = await prati({ ...STAR, message: "Колко струва?" });
    expect(status).toBe(200);
    const ochakvan = chat.otgovori({ tekst: "Колко струва?" });
    expect(telo.reply).toBe(ochakvan.tekst);
    expect(telo.suggestions.length).toBeGreaterThan(0);
    expect(telo.suggestions.length).toBeLessThan(ochakvan.butoni.length);
    for (const tekst of telo.suggestions as string[]) {
      const buton = ochakvan.butoni.find((b) => b.tekst === tekst)!;
      const kato = chat.otgovori({ tekst });
      // натиснат в стария прозорец, бутонът се праща като текст и трябва да стигне същото място
      expect(buton.kam ? kato.namerenie : kato.deistvie?.vid).toBe(buton.kam ?? "zapisvane");
    }
    expect(telo.suggestions).not.toContain(`Обади се: ${SAIT_TEL_DISPLAY}`);
  });

  it("формата му не праща нищо: вместо нея получава телефона и записването", async () => {
    const { telo } = await prati({ ...STAR, message: "звъннете ми на 0888 123 456" });
    expect(telo.action).toBe("none");
    expect(telo.reply).toContain(SAIT_TEL_DISPLAY);
    expect(telo.reply).toContain("https://promarketing.pw/booking");
    // в дневника е текстът, който човекът е видял
    expect(redove("assistant")[0].content).toBe(telo.reply);
  });

  it("дълъг рекламен адрес не връща 400, а се реже; чужда схема се изхвърля", async () => {
    const dalag = `https://promarketing.pw/?fbclid=${"x".repeat(2100)}#край`;
    expect((await prati({ ...STAR, message: "Здравей", sourceUrl: dalag })).status).toBe(200);
    expect(razgovor().source_url).toBe("https://promarketing.pw/");
    h.db.store.chatbot_conversations = [];
    expect((await prati({ ...STAR, message: "Здравей", sourceUrl: "javascript:alert(1)" })).status).toBe(200);
    expect(razgovor().source_url).toBeNull();
  });
});

describe("телефонът в дневника", () => {
  it.each(["0888.123.456", "0888/123456", "(0888) 123 456", "+359 (888) 123 456"])("хваща и „%s“", async (message) => {
    await prati({ message });
    expect(String(razgovor().visitor_phone).replace(/^\+359/, "0")).toBe("0888123456");
  });

  it("ЕИК, дата и нашият номер не сменят записания телефон", async () => {
    await prati({ message: "0888 123 456" });
    await prati({ message: "ЕИК 123456789" });
    await prati({ message: "на 28 12 2026 14 часа" });
    await prati({ message: `звънях на ${SAIT_TEL_DISPLAY} и никой не вдига` });
    await prati({ message: `Обади се: ${SAIT_TEL_DISPLAY}`, sabitie: "vrazka" });
    expect(razgovor().visitor_phone).toBe("0888123456");
  });

  it("по-късна заявка с остарял прочит не трие телефона, статуса и оценката", async () => {
    await prati({ message: "Остави телефон", sabitie: "liid", visitor: { name: "Иван", phone: "0888123456" } });
    expect(razgovor()).toMatchObject({ visitor_phone: "0888123456", status: "qualified", qualification_score: 100 });
    razgovor().contact_id = "k1";
    // втората заявка е прочела разговора, преди първата да запише
    const ostarial = { ...razgovor(), visitor_name: null, visitor_phone: null, contact_id: null, status: "open", qualification_score: 0 };
    h.baza = {
      from(t: string) {
        const q = h.db.from(t);
        if (t === "chatbot_conversations") q.maybeSingle = (async () => ({ data: ostarial, error: null })) as typeof q.maybeSingle;
        return q;
      },
    };
    await prati({ message: "Колко струва?" });
    expect(razgovor()).toMatchObject({ visitor_name: "Иван", visitor_phone: "0888123456", status: "qualified", contact_id: "k1", qualification_score: 100 });
    expect(greshki).not.toHaveBeenCalled();
  });
});

describe("дневникът", () => {
  it("базата гърми → пак 200 с отговора, а в лога няма данни на човека", async () => {
    h.baza = null;
    const { status, telo } = await prati({ message: "Колко струва?" });
    expect(status).toBe(200);
    expect(telo.reply).toBeTruthy();
    expect(greshki).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(greshki.mock.calls)).not.toContain("ivan@firma.bg");
  });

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
    expect(h.db.store.chatbot_conversations).toHaveLength(1);
    expect(redove()).toHaveLength(4);
  });

  it("надпревара: другата заявка е създала разговора между четенето и записа", async () => {
    let parvo = true;
    h.baza = {
      from(t: string) {
        const q = h.db.from(t);
        if (t === "chatbot_conversations" && parvo) {
          q.insert = ((row: Record<string, unknown>) => {
            parvo = false;
            h.db.store[t] = [{ ...row, id: "drugata" }];
            return { select: () => ({ single: async () => ({ data: null, error: { code: "23505" } }) }) };
          }) as unknown as typeof q.insert;
        }
        return q;
      },
    };
    await prati({ message: "Колко струва?" });
    expect(h.db.store.chatbot_conversations).toHaveLength(1);
    expect(redove().map((r) => r.conversation_id)).toEqual(["drugata", "drugata"]);
    expect(greshki).not.toHaveBeenCalled();
  });

  const pulen = (role: string, chasa = 1, n = 600) => {
    h.db.store.chatbot_messages = Array.from({ length: n }, (_, i) => ({ id: `m${i}`, conversation_id: "drug", role, created_at: predi(chasa) }));
  };
  it("600 съобщения от хора за 24 часа → не се пише, но се отговаря", async () => {
    pulen("user");
    const { telo } = await prati({ message: "Колко струва?" });
    expect(telo.reply).toBeTruthy();
    expect(redove()).toHaveLength(600);
    expect(h.db.store.chatbot_conversations ?? []).toHaveLength(0);
  });
  it.each([
    ["599 съобщения", "user", 1, 599],
    ["600 отговора на бота", "assistant", 1, 600],
    ["600 съобщения отпреди 25 часа", "user", 25, 600],
  ])("%s не са пълен дневник", async (_, role, chasa, n) => {
    pulen(role, chasa, n);
    await prati({ message: "Колко струва?" });
    expect(redove()).toHaveLength(n + 2);
  });
  it("третото съобщение вдига оценката с 10", async () => {
    await prati({ message: "йцукен" });
    await prati({ message: "фывапр" });
    expect(razgovor().qualification_score).toBe(0);
    await prati({ message: "шщзхъ" });
    expect(razgovor().qualification_score).toBe(10);
  });
});
