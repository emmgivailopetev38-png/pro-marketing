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
import { predi, proba, SESIYA } from "./test-pomosht";
import { chat } from "@/lib/chatbot/gotovi";
import { SAIT_TEL_DISPLAY } from "@/lib/site/kontakt";

const { prati, redove, razgovor, izvestiya } = proba(h, POST);

const STAR = { scope: "site_chatbot", visitor: {} };
const liid = (phone: string, email?: string) => ({ message: "Остави телефон", sabitie: "liid", visitor: { name: "Иван", phone, ...(email ? { email } : {}) } });
/** Разговор след изпратена форма, закачен към картон k1. */
async function sForma(phone = "0888 111 111", email?: string) {
  await prati(liid(phone, email));
  razgovor().contact_id = "k1";
}
const lenta = (vid: string, chasa: number, n = 20) => {
  h.db.store.puls_sabitia = Array.from({ length: n }, (_, i) => ({ id: `s${i}`, dedupe_key: `${vid}:${i}`, created_at: predi(chasa) }));
};
const palenDnevnik = () => {
  h.db.store.chatbot_messages = Array.from({ length: 600 }, (_, i) => ({ id: `m${i}`, conversation_id: "drug", role: "user", created_at: predi(1) }));
};

describe("написан контакт без форма", () => {
  it("телефон → едно известие в Пулс с връзка към разговора", async () => {
    await prati({ message: "звъннете ми на 0888 123 456" });
    await prati({ message: "пак аз, 0888 123 456" });
    expect(izvestiya()).toHaveLength(1);
    expect(izvestiya()[0]).toMatchObject({
      tema: "zapitvane",
      vazhnost: "normalno",
      zaglavie: "Чат на сайта: написа телефон в разговора",
      tekst: "0888123456\n„звъннете ми на 0888 123 456“\nКартон има чак след изпратена форма.",
      url: `/admin/chatbots/${razgovor().id}`,
      dedupe_key: `chat-kontakt:${razgovor().id}`,
    });
  });

  it("имейл → известие; въпрос, бутон, нашият номер и нашият имейл → без известие", async () => {
    await prati({ message: "Колко струва?" });
    await prati({ message: `Обади се: ${SAIT_TEL_DISPLAY}`, sabitie: "vrazka" });
    await prati({ message: `звънях на ${SAIT_TEL_DISPLAY}` });
    expect(h.puls).not.toHaveBeenCalled();
    await prati({ message: "искам оферта на Ivan@Firma.bg" });
    expect(izvestiya()).toHaveLength(1);
    expect(izvestiya()[0]).toMatchObject({ zaglavie: "Чат на сайта: написа имейл в разговора" });
    expect(String(izvestiya()[0].tekst)).toContain("ivan@firma.bg");
  });

  it("старият прозорец: телефон без имейл → също известие, без картон", async () => {
    await prati({ ...STAR, message: "звъннете ми на 0888 123 456" });
    expect(izvestiya()).toHaveLength(1);
    expect(h.db.store.contacts ?? []).toHaveLength(0);
  });

  it("старият прозорец прави картон → без известие за същото съобщение", async () => {
    await prati({ ...STAR, message: "Колко струва? ivan@firma.bg, 0888 123 456" });
    expect(h.db.store.contacts).toHaveLength(1);
    expect(izvestiya()).toHaveLength(0);
  });

  it("20 известия за 24 часа са таванът; телефонът пак се записва", async () => {
    lenta("chat-kontakt", 1);
    await prati({ message: "0888 123 456" });
    expect(izvestiya()).toHaveLength(0);
    expect(razgovor().visitor_phone).toBe("0888123456");
  });
  it.each([
    ["20 отпреди 25 часа", "chat-kontakt", 25, 20],
    ["19 днес", "chat-kontakt", 1, 19],
    ["20 други събития днес", "liid", 1, 20],
    ["20 отказа днес", "chat-otkaz", 1, 20],
  ])("%s не го спират", async (_, vid, chasa, n) => {
    lenta(vid, chasa, n);
    await prati({ message: "0888 123 456" });
    expect(izvestiya()).toHaveLength(1);
  });
});

describe("нов контакт след изпратена форма", () => {
  it("друг телефон → известие; следващият въпрос не връща стария номер", async () => {
    await sForma();
    const visitor = { name: "Иван", phone: "0888 111 111" }; // помни го браузърът
    await prati({ message: "смених си номера, звъннете на 0899 222 333", visitor });
    expect(izvestiya()).toHaveLength(1);
    expect(izvestiya()[0]).toMatchObject({
      zaglavie: "Чат на сайта: написа друг телефон след формата",
      tekst: "0899222333\n„смених си номера, звъннете на 0899 222 333“",
      dedupe_key: `chat-kontakt:${razgovor().id}:0899222333`,
    });
    await prati({ message: "Колко струва?", visitor });
    expect(razgovor().visitor_phone).toBe("0899222333");
    await prati({ message: "нали записахте 0899 222 333" });
    expect(izvestiya()).toHaveLength(1);
  });

  it("телефон в чата, форма, после друг телефон → второто известие не отпада като повторно", async () => {
    await prati({ message: "0888 111 111" });
    await sForma();
    await prati({ message: "по-добре на +359 899 222 333" });
    expect(izvestiya().map((i) => i.zaglavie)).toEqual([
      "Чат на сайта: написа телефон в разговора",
      "Чат на сайта: написа друг телефон след формата",
    ]);
  });

  it.each([
    ["0888 111 111", "0888111111"],
    ["+359 888 111 111", "0888 111 111"],
    ["+359 (0) 888 111 111", "00359888111111"],
    ["888 111 111", "0888-111-111"],
  ])("същият номер, написан другояче (%s → %s) → без известие", async (vavFormata, vChata) => {
    await sForma(vavFormata);
    await prati({ message: `номерът ми е ${vChata}` });
    expect(izvestiya()).toHaveLength(0);
  });

  it("имейл: друг → известие, същият с главни букви → не", async () => {
    await sForma("0888 111 111", "ivan@firma.bg");
    await prati({ message: "пишете на IVAN@firma.bg" });
    expect(izvestiya()).toHaveLength(0);
    await prati({ message: "по-добре на office@firma.bg, телефонът е същият: 0888111111" });
    expect(izvestiya()).toHaveLength(1);
    expect(izvestiya()[0]).toMatchObject({
      zaglavie: "Чат на сайта: написа друг имейл след формата",
      dedupe_key: `chat-kontakt:${razgovor().id}:office@firma.bg`,
    });
    expect(String(izvestiya()[0].tekst).split("\n")[0]).toBe("office@firma.bg");
    // браузърът още помни имейла от формата
    await prati({ message: "Колко струва?", visitor: { name: "Иван", email: "ivan@firma.bg" } });
    expect(razgovor().visitor_email).toBe("office@firma.bg");
  });

  it("запомненото от браузъра попълва празното, без да пипа записаното", async () => {
    await prati({ message: "Здравей", visitor: { name: "Иван", phone: "0888111111" } });
    expect(razgovor()).toMatchObject({ visitor_name: "Иван", visitor_phone: "0888111111", visitor_email: null });
    await prati({ message: "Здравей", visitor: { name: "Мария", phone: "0899222333", email: "maria@firma.bg" } });
    expect(razgovor()).toMatchObject({ visitor_name: "Иван", visitor_phone: "0888111111", visitor_email: "maria@firma.bg" });
    // изпратената форма е потвърденото
    await prati({ message: "Остави телефон", sabitie: "liid", visitor: { name: "Мария", phone: "0899222333" } });
    expect(razgovor()).toMatchObject({ visitor_name: "Мария", visitor_phone: "0899222333", visitor_email: "maria@firma.bg" });
  });
});

describe("„спрете да ме търсите“", () => {
  const OTKAZ = "Чат на сайта: иска да не го търсим";
  const PROCHETI = "Прочети го: ако е отказ, спри обажданията и съобщенията към този човек.";

  it.each([
    ["не ми звънете на 0888 123 456", "0888123456"],
    ["не ми звънете на +359 888 123 456", "+359888123456", "0888123456"],
    ["отпишете ме, имейлът ми е ivan@abv.bg", "ivan@abv.bg"],
    ["стоп 0888123456", "0888123456"],
    ["ne mi zvunete na 0888123456", "0888123456"],
    ["изтрийте ми номера 0888 123 456 и ivan@abv.bg", "0888123456 · ivan@abv.bg", "0888123456+ivan@abv.bg"],
    ["махнете номера ми от базата: 0888 123 456", "0888123456"],
  ])("„%s“ → известие за отказ, а контактът не става лийд", async (message, kontakt, klyuch = kontakt) => {
    const { telo } = await prati({ message });
    expect(telo).toMatchObject({ namerenie: "iztrii-danni", qualified: false, action: "none" });
    expect(izvestiya()).toHaveLength(1);
    expect(izvestiya()[0]).toMatchObject({
      tema: "zapitvane",
      vazhnost: "vazhno",
      zaglavie: OTKAZ,
      tekst: `${kontakt}\n„${message}“\n${PROCHETI}`,
      url: `/admin/chatbots/${razgovor().id}`,
      dedupe_key: `chat-otkaz:${razgovor().id}:${klyuch}`,
    });
    expect(razgovor()).toMatchObject({ visitor_phone: null, visitor_email: null, qualification_score: 0, status: "open", contact_id: null });
    expect(redove("user")[0].content).toBe(message);
  });

  it("без контакт: в празен разговор → нищо; в разговор с телефон → едно известие", async () => {
    await prati({ message: "спрете да ми звъните", sessionId: "druga-sesiya-0" });
    expect(h.puls).not.toHaveBeenCalled();
    h.db.store.chatbot_conversations = [];
    await prati({ message: "0888 123 456" });
    await prati({ message: "спрете да ми звъните" });
    await prati({ message: "изтрийте ми номера 0888 123 456" });
    expect(izvestiya().map((i) => i.zaglavie)).toEqual(["Чат на сайта: написа телефон в разговора", OTKAZ]);
    expect(String(izvestiya()[1].tekst)).toMatch(/^0888123456\n/);
  });

  it("при наличен картон → връзка към него; оценката и статусът не мърдат", async () => {
    await sForma();
    Object.assign(razgovor(), { status: "open", qualification_score: 30 });
    await prati({ message: "не ми звънете повече" });
    expect(izvestiya()).toHaveLength(1);
    expect(izvestiya()[0]).toMatchObject({ zaglavie: OTKAZ, url: "/admin/clients/k1" });
    expect(razgovor()).toMatchObject({ status: "open", qualification_score: 30, visitor_phone: "0888 111 111", contact_id: "k1" });
  });

  it("отказ с друг номер не сменя записания и не излиза като „друг телефон“", async () => {
    await sForma();
    await prati({ message: "не ми звънете на 0899 222 333" });
    expect(izvestiya().map((i) => i.zaglavie)).toEqual([OTKAZ]);
    expect(razgovor().visitor_phone).toBe("0888 111 111");
  });

  it("само картон, без телефон и имейл в разговора → известие без ред за контакт", async () => {
    await prati({ message: "Здравей" });
    razgovor().contact_id = "k7";
    await prati({ message: "не искам да ме търсите" });
    expect(izvestiya()[0]).toMatchObject({ url: "/admin/clients/k7", tekst: `„не искам да ме търсите“\n${PROCHETI}` });
  });

  it("старият прозорец: отказ с имейл → известие, без картон и без „квалифициран“", async () => {
    // „оферта“ и „среща“ вдигат оценката над 60: без проверката за отказ това ставаше картон
    const { telo } = await prati({ ...STAR, message: "Спрете да ми пишете за оферта и среща на ivan@abv.bg", visitor: { name: "Иван" } });
    expect(telo).toMatchObject({ namerenie: "iztrii-danni", qualified: false });
    expect(h.db.store.contacts ?? []).toHaveLength(0);
    expect(izvestiya().map((i) => i.zaglavie)).toEqual([OTKAZ]);
    expect(razgovor()).toMatchObject({ visitor_name: null, visitor_email: null, status: "open", qualification_score: 0 });
  });

  it("старият прозорец: отказ в разговор с вече записан имейл → пак без картон", async () => {
    await prati({ message: "пишете ми на ivan@abv.bg" });
    await prati({ ...STAR, message: "Спрете да ми пишете за оферта и среща" });
    expect(h.db.store.contacts ?? []).toHaveLength(0);
    expect(izvestiya()[1]).toMatchObject({ zaglavie: OTKAZ });
    expect(razgovor()).toMatchObject({ visitor_email: "ivan@abv.bg", contact_id: null });
  });

  it("браузърът помни човека, а разговорът е нов → знаем кой е", async () => {
    await prati({ message: "не ми звънете", visitor: { name: "Иван", phone: "0888111111" } });
    expect(String(izvestiya()[0].tekst)).toMatch(/^0888111111\n/);
    expect(razgovor().visitor_phone).toBeNull();
  });

  it("отказът има свой таван: 20 написани номера не го спират, 20 отказа го спират", async () => {
    lenta("chat-kontakt", 1, 20);
    await prati({ message: "стоп 0888123456" });
    expect(izvestiya()).toHaveLength(1);
    lenta("chat-otkaz", 1, 20);
    await prati({ message: "стоп 0888123456", sessionId: "druga-sesiya-1" });
    expect(izvestiya()).toHaveLength(0);
    lenta("chat-otkaz", 25, 20);
    await prati({ message: "стоп 0888123456", sessionId: "druga-sesiya-2" });
    expect(izvestiya()).toHaveLength(1);
  });

  it("покана с отрицание не е отказ", async () => {
    await prati({ message: "не ми пишете, а ми звъннете на 0888 123 456" });
    expect(izvestiya().map((i) => i.zaglavie)).toEqual(["Чат на сайта: написа телефон в разговора"]);
    expect(razgovor().visitor_phone).toBe("0888123456");
  });
});

describe("контакт с друго намерение", () => {
  it("записан час с вече познат номер → известие, и то едно", async () => {
    await sForma("0888 123 456");
    await prati({ message: "искам да преместя часа си, 0888 123 456" });
    await prati({ message: "искам да преместя часа си, 0888 123 456" });
    expect(izvestiya()).toHaveLength(1);
    expect(izvestiya()[0]).toMatchObject({
      zaglavie: "Чат на сайта: пише за записан час",
      tekst: "0888123456\n„искам да преместя часа си, 0888 123 456“",
      dedupe_key: `chat-kontakt:${razgovor().id}:imam-chas:0888123456`,
    });
  });

  it("без картон: номер, после записан час, после работа → по едно за всяко", async () => {
    await prati({ message: "0888 123 456" });
    await prati({ message: "искам да преместя часа си, 0888 123 456" });
    await prati({ message: "търся работа, телефон 0888 123 456" });
    expect(izvestiya().map((i) => i.zaglavie)).toEqual([
      "Чат на сайта: написа телефон в разговора",
      "Чат на сайта: пише за записан час",
      "Чат на сайта: търси работа при нас",
    ]);
  });

  it.each([
    ["искам да преместя часа си, 0888 123 456", "пише за записан час"],
    ["търся работа, телефон 0888 123 456", "търси работа при нас"],
    ["имам предложение за вас, 0888 123 456", "има предложение към нас"],
  ])("„%s“ → заглавието казва какво иска, телефонът се записва", async (message, izvestie) => {
    expect(chat.otgovori({ tekst: message }).sKontakt).toBe(izvestie);
    await prati({ message });
    expect(izvestiya()).toHaveLength(1);
    expect(izvestiya()[0]).toMatchObject({ zaglavie: `Чат на сайта: ${izvestie}`, tekst: `0888123456\n„${message}“`, vazhnost: "normalno" });
    expect(razgovor().visitor_phone).toBe("0888123456");
  });

  it("старият прозорец: „търся работа“ с имейл → известие, а не картон при продажбите", async () => {
    await prati({ ...STAR, message: "търся работа, пишете ми на ivan@abv.bg", visitor: { name: "Иван" } });
    expect(h.db.store.contacts ?? []).toHaveLength(0);
    expect(izvestiya().map((i) => i.zaglavie)).toEqual(["Чат на сайта: търси работа при нас"]);
  });
});

describe("пълен дневник", () => {
  it("нов разговор: контактът и отказът пак стигат до Ивайло, без ред в дневника", async () => {
    palenDnevnik();
    await prati({ message: "звъннете ми на 0888 123 456" });
    await prati({ message: "стоп 0888123456" });
    expect(redove()).toHaveLength(600);
    expect(h.db.store.chatbot_conversations ?? []).toHaveLength(0);
    expect(izvestiya()).toMatchObject([
      { dedupe_key: `chat-kontakt:${SESIYA}`, url: "/admin/chatbots" },
      { dedupe_key: `chat-otkaz:${SESIYA}:0888123456`, url: "/admin/chatbots" },
    ]);
  });

  it("започнат разговор: същият ключ и връзка, затова без второ известие", async () => {
    await prati({ message: "0888 123 456" });
    palenDnevnik();
    await prati({ message: "0888 123 456, чакам" });
    expect(h.puls).toHaveBeenCalledTimes(2);
    expect(izvestiya()).toHaveLength(1);
    expect(h.puls.mock.calls[1][0]).toMatchObject({ url: `/admin/chatbots/${razgovor().id}`, dedupe_key: `chat-kontakt:${razgovor().id}` });
  });

  it("с картон: същият номер → нищо; друг номер → известие; въпрос → нищо", async () => {
    await sForma();
    palenDnevnik();
    await prati({ message: "0888111111" });
    await prati({ message: "Колко струва?" });
    expect(h.puls).not.toHaveBeenCalled();
    await prati({ message: "новият ми номер е 0899 222 333" });
    expect(izvestiya().map((i) => i.zaglavie)).toEqual(["Чат на сайта: написа друг телефон след формата"]);
  });
});
