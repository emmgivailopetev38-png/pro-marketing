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

const { prati, razgovor, izvestiya, zayavka, greshki } = proba(h, POST);

const STAR = { scope: "site_chatbot", visitor: {} };
const palenDnevnik = () => {
  h.db.store.chatbot_messages = Array.from({ length: 600 }, (_, i) => ({ id: `m${i}`, conversation_id: "drug", role: "user", created_at: predi(1) }));
};

describe("контакт след отказ", () => {
  const OTKAZ = "Чат на сайта: иска да не го търсим";
  const PREDI = "Преди това в чата поиска да не го търсим.";

  it.each([
    ["Спрете да ми звъните", "0888 123 456", "0888123456"],
    ["не ми пишете повече", "имейлът ми е ivan@abv.bg", "ivan@abv.bg"],
    ["Изтрийте данните ми", "Иван Петров, 0888 123 456", "0888123456"],
    ["Махнете ме от списъка", "това е телефонът ми 0888 123 456", "0888123456"],
    ["не желая да ме търсите", "ок, 0888123456", "0888123456"],
  ])("„%s“, после „%s“ → отказ, а не нов лийд", async (otkaz, message, kontakt) => {
    // браузърът праща състоянието; кешираният и чуждият разговор го взимат от дневника
    for (const sesiya of ["brauzar-0001", "dnevnik-0001"]) {
      h.db.store.chatbot_conversations = [];
      h.db.store.puls_sabitia = [];
      await prati({ message: otkaz, sessionId: sesiya });
      expect(izvestiya()).toHaveLength(0);
      const { sastoyanie } = chat.otgovori({ tekst: otkaz });
      const { telo } = await prati({ message, sessionId: sesiya, ...(sesiya.startsWith("brauzar") ? { sastoyanie } : {}) });
      if (sesiya.startsWith("brauzar")) expect(telo.qualified).toBe(false);
      expect(izvestiya()).toHaveLength(1);
      expect(izvestiya()[0]).toMatchObject({ zaglavie: OTKAZ, vazhnost: "vazhno", dedupe_key: `chat-otkaz:${razgovor().id}:${kontakt}` });
      expect(String(izvestiya()[0].tekst).split("\n").slice(0, 3)).toEqual([kontakt, `„${message}“`, PREDI]);
      expect(razgovor()).toMatchObject({ visitor_name: null, visitor_phone: null, visitor_email: null, qualification_score: 0, status: "open" });
    }
  });

  it("името и двата контакта в отделни съобщения → отказът стои", async () => {
    await prati({ message: "Изтрийте данните ми" });
    await prati({ message: "Иван Петров" });
    await prati({ message: "0888 123 456" });
    await prati({ message: "и ivan@abv.bg" });
    expect(izvestiya().map((i) => i.zaglavie)).toEqual([OTKAZ, OTKAZ]);
    expect(razgovor()).toMatchObject({ visitor_phone: null, visitor_email: null, qualification_score: 0, status: "open" });
  });

  it("старият прозорец не прави картон от имейла след отказа", async () => {
    await prati({ ...STAR, message: "Спрете да ми пишете" });
    await prati({ ...STAR, message: "Иван Петров, 0888 123 456, ivan@abv.bg", visitor: { name: "Иван" } });
    expect(h.db.store.contacts ?? []).toHaveLength(0);
    expect(izvestiya().map((i) => i.zaglavie)).toEqual([OTKAZ]);
  });

  it("при пълен дневник: състоянието от браузъра стига", async () => {
    palenDnevnik();
    await prati({ message: "0888 123 456", sastoyanie: chat.otgovori({ tekst: "Спрете да ми звъните" }).sastoyanie });
    expect(izvestiya()).toMatchObject([{ zaglavie: OTKAZ, dedupe_key: `chat-otkaz:${SESIYA}:0888123456` }]);
  });

  it("ясна покана след отказа е контакт, но известието казва и за отказа", async () => {
    await prati({ message: "Спрете да ми пишете" });
    await prati({ message: "по-добре ми се обадете на 0888 123 456" });
    expect(izvestiya()).toHaveLength(1);
    expect(izvestiya()[0]).toMatchObject({ zaglavie: "Чат на сайта: написа телефон в разговора", vazhnost: "normalno" });
    expect(String(izvestiya()[0].tekst)).toContain(PREDI);
    expect(razgovor().visitor_phone).toBe("0888123456");
  });

  it.each(["ок", "добре", "да", "благодаря", "мерси", "ясно", "чао", "здравейте", "ok, blagodarya", "ааа"])(
    "„%s“ между отказа и номера не отменя отказа",
    async (lyubezno) => {
      for (const sesiya of ["brauzar-0001", "dnevnik-0001"]) {
        h.db.store.chatbot_conversations = [];
        h.db.store.puls_sabitia = [];
        let sastoyanie = chat.otgovori({ tekst: "Спрете да ми звъните" }).sastoyanie;
        const s = () => (sesiya.startsWith("brauzar") ? { sastoyanie } : {});
        await prati({ message: "Спрете да ми звъните", sessionId: sesiya });
        await prati({ message: lyubezno, sessionId: sesiya, ...s() });
        sastoyanie = chat.otgovori({ tekst: lyubezno }, sastoyanie).sastoyanie;
        await prati({ message: "0888 123 456", sessionId: sesiya, ...s() });
        expect(izvestiya()).toMatchObject([{ zaglavie: OTKAZ, vazhnost: "vazhno" }]);
        expect(razgovor()).toMatchObject({ visitor_phone: null, qualification_score: 0, status: "open" });
      }
    },
  );

  it("натисната връзка след „ок“ също не отменя отказа", async () => {
    await prati({ message: "Спрете да ми звъните" });
    await prati({ message: "ок" });
    await prati({ message: "Пиши ни", sabitie: "vrazka", sastoyanie: { posledno: "dobre", bransh: null, nerazbrani: 0 } });
    await prati({ message: "0888 123 456" });
    expect(izvestiya().map((i) => i.zaglavie)).toEqual([OTKAZ]);
  });

  it.each(["ок", "благодаря", "ааа"])("старият прозорец: „%s“ след отказа не прави картон", async (lyubezno) => {
    await prati({ ...STAR, message: "Спрете да ми пишете" });
    await prati({ ...STAR, message: lyubezno });
    await prati({ ...STAR, message: "Иван Петров, 0888 123 456, ivan@abv.bg" });
    // познат от браузъра: преди самото „благодаря“ стигаше за картон
    const poznat = { ...STAR, sessionId: "poznat-00001", visitor: { name: "Иван", email: "ivan@abv.bg", phone: "0888 123 456" } };
    await prati({ ...poznat, message: "Спрете да ми пишете" });
    await prati({ ...poznat, message: lyubezno });
    expect(h.db.store.contacts ?? []).toHaveLength(0);
    expect(izvestiya().map((i) => i.zaglavie)).toEqual([OTKAZ, OTKAZ]);
    expect(h.db.store.chatbot_conversations[1]).toMatchObject({ status: "open", qualification_score: 0 });
  });

  it.each(["имам въпрос", "може ли да попитам нещо", "да, интересува ме"])("„%s“ започва нов разговор: номерът е контакт", async (message) => {
    await prati({ message: "Спрете да ми пишете" });
    await prati({ message });
    await prati({ message: "0888 123 456" });
    expect(izvestiya().map((i) => i.zaglavie)).toEqual(["Чат на сайта: написа телефон в разговора"]);
  });

  it("покана след отказа влиза в разговора, а известието казва и за отказа", async () => {
    await prati({ message: "Спрете да ми звъните" });
    await prati({ message: "не, звъннете на 0888 123 456" });
    expect(izvestiya()).toMatchObject([{ zaglavie: "Чат на сайта: написа телефон в разговора" }]);
    expect(String(izvestiya()[0].tekst)).toContain(PREDI);
    expect(razgovor().visitor_phone).toBe("0888123456");
  });

  it("въпрос между отказа и номера: номерът е за въпроса", async () => {
    await prati({ message: "Спрете да ми пишете" });
    await prati({ message: "Колко струва?" });
    await prati({ message: "0888 123 456" });
    expect(izvestiya().map((i) => i.zaglavie)).toEqual(["Чат на сайта: написа телефон в разговора"]);
    expect(razgovor().visitor_phone).toBe("0888123456");
  });

  // Тук прозорецът отваря формата: екипът получава контакт, а не „иска да не го търсим“.
  it.each(["искам чатбот 0899 222 333", "трябва ми CRM 0899 222 333", "iskam chatbot 0899222333", "интересува ме реклама, 0899 222 333"])(
    "иска услуга заедно с номера: „%s“ е контакт",
    async (message) => {
      await prati({ message: "Спрете да ми звъните" });
      const { sastoyanie } = chat.otgovori({ tekst: "Спрете да ми звъните" });
      const { telo } = await prati({ message, sastoyanie });
      expect(telo.action).toBe("open_contact_form");
      expect(izvestiya()).toMatchObject([{ zaglavie: "Чат на сайта: написа телефон в разговора" }]);
      expect(String(izvestiya()[0].tekst)).toContain(PREDI);
      expect(razgovor().visitor_phone).toBe("0899222333");
    },
  );

  // Тук прозорецът оставя отговора на отказа: „не ме интересува“ само го потвърждава.
  it.each(["не ме интересува реклама 0888 123 456", "не, благодаря 0888 123 456", "не искам оферта, 0888 123 456"])(
    "„%s“ след отказа остава отказ",
    async (message) => {
      await prati({ message: "Спрете да ми звъните" });
      await prati({ message, sastoyanie: chat.otgovori({ tekst: "Спрете да ми звъните" }).sastoyanie });
      expect(izvestiya()).toMatchObject([{ zaglavie: OTKAZ, vazhnost: "vazhno" }]);
      expect(razgovor()).toMatchObject({ visitor_phone: null, qualification_score: 0, status: "open" });
    },
  );

  it("натиснал е „Остави телефон“: отказът вече не важи и номерът е контакт", async () => {
    await prati({ message: "Спрете да ми звъните" });
    let sastoyanie = chat.otgovori({ tekst: "Спрете да ми звъните" }).sastoyanie;
    await prati({ message: "абвгд ежз", sastoyanie });
    sastoyanie = chat.otgovori({ tekst: "абвгд ежз" }, sastoyanie).sastoyanie;
    expect(razgovor().meta).toMatchObject({ posledno: "iztrii-danni" });
    await prati({ message: "Остави телефон", sabitie: "forma", sastoyanie });
    expect(razgovor().meta).toMatchObject({ posledno: sastoyanie.posledno });
    await prati({ message: "0888 123 456", sastoyanie });
    expect(izvestiya()).toMatchObject([{ zaglavie: "Чат на сайта: написа телефон в разговора" }]);
    expect(razgovor().visitor_phone).toBe("0888123456");
  });

  it("отговор, който сам отваря формата, също отменя отказа", async () => {
    await prati({ message: "Спрете да ми звъните" });
    // „да“ след „искам човек“ отваря формата; тук състоянието идва от браузъра
    const sledChovek = chat.otgovori({ tekst: "искам човек" }).sastoyanie;
    expect(chat.otgovori({ tekst: "да" }, sledChovek).deistvie).toMatchObject({ vid: "forma" });
    await prati({ message: "да", sastoyanie: sledChovek });
    expect(razgovor().meta).not.toMatchObject({ posledno: "iztrii-danni" });
  });
});

describe("втори отказ в същия разговор", () => {
  const redove1 = () => izvestiya().map((i) => String(i.tekst).split("\n")[0]);

  it.each([
    [["не ми звънете на 0888 111 111", "и на 0899 222 333 не ми звънете"], ["0888111111", "0899222333"]],
    [["откъде имате номера ми 0888 111 111", "изтрийте ми данните ivan@abv.bg"], ["0888111111", "ivan@abv.bg"]],
    [["0888 111 111", "СТОП", "не ми звънете на 0899 222 333"], ["0888111111", "0888111111", "0899222333"]],
    [["не ми звънете на 0888 111 111", "изтрийте 0888 111 111 и ivan@abv.bg, не ми пишете"], ["0888111111", "0888111111 · ivan@abv.bg"]],
  ])("%j → всеки нов контакт стига до Ивайло", async (saobshteniya, ochakvani) => {
    for (const message of saobshteniya) await prati({ message });
    expect(redove1()).toEqual(ochakvani);
  });

  it("същият номер, написан другояче → без второ известие", async () => {
    await prati({ message: "не ми звънете на 0888 111 111" });
    await prati({ message: "казах, не ми звънете на +359888111111" });
    expect(redove1()).toEqual(["0888111111"]);
  });
});

describe("отказ на друг човек в същия разговор", () => {
  const forma = (phone: string) => ({ message: "Остави телефон", sabitie: "liid", visitor: { name: "Иван", phone } });
  const SPRI = { message: "спрете да ми звъните" };
  const otkazi = () => izvestiya().filter((i) => String(i.zaglavie).includes("не го търсим")).map((i) => [String(i.tekst).split("\n")[0], i.url]);

  it("две форми, по един отказ след всяка → две известия, всяко към своя картон", async () => {
    await prati(forma("0888 111 111"));
    razgovor().contact_id = "k1";
    await prati(SPRI);
    await prati(SPRI);
    await prati(forma("0899 222 333"));
    razgovor().contact_id = "k2";
    await prati(SPRI);
    await prati(SPRI);
    expect(otkazi()).toEqual([["0888 111 111", "/admin/clients/k1"], ["0899 222 333", "/admin/clients/k2"]]);
  });

  it("нов номер след отказа, после пак отказ → второ известие, с новия номер", async () => {
    for (const message of ["0888 111 111", "спрете да ми звъните", "обадете ми се на 0899 222 333", "не ми звънете", "не ми звънете"]) await prati({ message });
    expect(otkazi().map(([k]) => k)).toEqual(["0888111111", "0899222333"]);
  });

  it("помни го само браузърът → един отказ, едно известие", async () => {
    const visitor = { email: "Ivan@abv.bg" };
    await prati({ ...SPRI, visitor });
    await prati({ message: "ок", visitor });
    await prati({ ...SPRI, visitor });
    expect(otkazi()).toHaveLength(1);
  });
});

describe("отказ, докато известието за номера още се праща", () => {
  it.each([
    ["0888 111 111", "спрете да ми звъните"],
    ["Иван, 0888 111 111", "всъщност не ми звънете"],
    ["ivan@abv.bg", "не ми пишете"],
  ])("„%s“ → „%s“: излизат и двете известия", async (kontakt, otkaz) => {
    await prati({ message: "Колко струва?" });
    const lenta = h.puls.getMockImplementation()!;
    let pusni = () => {};
    const push = new Promise<void>((gotovo) => (pusni = gotovo));
    h.puls.mockImplementationOnce(async (s) => {
      const res = await lenta(s);
      await push;
      return res;
    });
    await POST(zayavka({ message: kontakt }));
    const parvo = h.sled.splice(0).map((fn) => fn());
    await vi.waitFor(() => expect(izvestiya()).toHaveLength(1));
    await prati({ message: otkaz });
    pusni();
    await Promise.all(parvo);
    expect(izvestiya().map((i) => i.zaglavie)).toEqual([`Чат на сайта: написа ${kontakt.includes("@") ? "имейл" : "телефон"} в разговора`, "Чат на сайта: иска да не го търсим"]);
  });

  it("записът в разговора гърми → известието пак тръгва", async () => {
    h.baza = {
      from(t: string) {
        const q = h.db.from(t);
        if (t === "chatbot_conversations") q.update = (() => ({ eq: async () => ({ error: { code: "57014" } }) })) as unknown as typeof q.update;
        return q;
      },
    };
    await prati({ message: "0888 111 111" });
    expect(izvestiya()).toHaveLength(1);
    expect(greshki).toHaveBeenCalledTimes(1);
  });
});
