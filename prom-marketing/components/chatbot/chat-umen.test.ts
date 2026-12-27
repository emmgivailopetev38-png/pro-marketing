/* Прозорецът с обвивката „umen“: базата е истинската, знанията на слоевете са подставени. */
import { readFileSync } from "node:fs";
import path from "node:path";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { track } = vi.hoisted(() => ({ track: vi.fn() }));
vi.mock("@/lib/analytics/track", () => ({ track }));
vi.mock("@/lib/chatbot/gotovi/umen/znaniya", async () => {
  const { prazniZnaniya } = await import("@/lib/chatbot/gotovi/umen/test-znaniya");
  const { VODACH_DANNI } = await import("@/lib/chatbot/gotovi/umen/vodach-danni");
  return {
    ZNANIYA: {
      ...prazniZnaniya(),
      temi: { "glasov-agent": { ime: "Гласов AI агент", vid: "usluga" } },
      aspekti: { "glasov-agent": { cena: { otgovor: "Клетката за цената на агента.", butoni: [] } } },
      vodach: VODACH_DANNI,
    },
  };
});

import { chat } from "@/lib/chatbot/gotovi";
import { KLUCH_OTKAZ } from "@/lib/chatbot/gotovi/sled-otkaz";
import { umen } from "@/lib/chatbot/gotovi/umen";
import { NAMETSI, SPRI } from "@/lib/chatbot/gotovi/umen/korpus-zakon";
import { chatZapisSchema } from "@/lib/chatbot/gotovi/zapis";
import { CHAT_LIID } from "@/lib/leads/zvani-chovek";
import { bezZaFormata, dopZaLiid, reshiKazanoto } from "./chat-kazhi";
import { RAZGOVOR_KEY } from "./chat-klyuchove";
import { novRazgovor, razchetiRazgovor, type Razgovor } from "./chat-pamet";
import { belezhkaZaLiid } from "./chat-prati";
import { DNEVNIK, fetchMock, LIID, nachisto, visyashtLiid, zayavki } from "./test-pomosht";
import { useChat } from "./useChat";

beforeEach(nachisto);

const SLOENI = ["tema", "temaNa", "aspekt", "drugi", "pak", "otp", "vodach"];
const SAS_SLOEVE: Razgovor = {
  ...novRazgovor(),
  sastoyanie: { posledno: "glasov-agent:cena", bransh: "salon", nerazbrani: 0, tema: "glasov-agent", temaNa: 1, aspekt: "cena", drugi: ["srok"], otp: "0a1b2c3d", vodach: "vodach:salon" },
  forma: { telefon: "0888111222" },
  zaFormata: { ime: "Иван", koga: "утре след 14:00", kanal: "viber" },
};
/** Записът от прозореца преди обвивката: без нито едно ново поле. */
const STAR_ZAPIS = JSON.stringify({
  saobshteniya: [{ id: 1, ot: "chovek", tekst: "спрете да ми пишете" }, { id: 2, ot: "bot", tekst: "Спираме." }],
  butoni: [], sastoyanie: { posledno: KLUCH_OTKAZ, bransh: null, nerazbrani: 0 }, forma: null, otkazal: true,
});

describe("законът: отказът гледа само ядрото", () => {
  const sledOtkaza = (r: Razgovor) => {
    for (const t of ["0888 123 456", "ок", "Иван Петров", "казвам се Мария", "0899 123 456"]) {
      const k = reshiKazanoto(r, t);
      r = k.sledvasht;
      expect(r.otkazal, t).toBe(true);
      expect(r.forma, t).toBeNull();
      expect(r, t).not.toHaveProperty("zaFormata");
      expect(k.deistvie?.vid, t).not.toBe("forma");
      expect(k.zapis?.tiho, t).toBe(true);
      for (const pole of SLOENI) expect(r.sastoyanie, t).not.toHaveProperty(pole);
    }
  };

  it.each(["спрете да ми пишете", "не това питах, спрете", "ne me tarsete"])("„%s“, а после номер и име: остава отказ", (t) => {
    const k = reshiKazanoto(SAS_SLOEVE, t);
    expect(k).toMatchObject({ spri: true, sledvasht: { otkazal: true, forma: null } });
    expect(k.zapis).not.toHaveProperty("tiho");
    sledOtkaza(k.sledvasht);
  });

  it("„казвам се Мария, 0888…“ след отказа не е покана", () => {
    for (const nachalo of ["казвам се Мария 0888123456", "Здравейте, казвам се Мария, 0888123456", "казвам се Иван Петров 0888123456", "kazvam se Maria 0888123456"]) {
      for (const otkaz of ["спрете да ми пишете", "не ме търсете", "спрете, моля"]) {
        const k = reshiKazanoto(reshiKazanoto(SAS_SLOEVE, otkaz).sledvasht, nachalo);
        expect(k, `${otkaz} → ${nachalo}`).toMatchObject({ nomerSledOtkaz: true, spri: true, sledvasht: { otkazal: true, forma: null } });
        expect(k.sledvasht).not.toHaveProperty("zaFormata");
      }
    }
  });

  it("„не ме интересува“ прибира и формата, и името, времето и канала", () => {
    const k = reshiKazanoto(SAS_SLOEVE, "не ме интересува");
    expect(k.sledvasht.forma).toBeNull();
    expect(k.sledvasht).not.toHaveProperty("zaFormata");
    expect(reshiKazanoto(k.sledvasht, "0888 123 456").sledvasht).not.toHaveProperty("zaFormata");
  });

  it("стар запис с отказ продължава да е отказ", () => {
    const r = razchetiRazgovor(STAR_ZAPIS);
    expect(r).toMatchObject({ otkazal: true, sastoyanie: { posledno: KLUCH_OTKAZ, bransh: null, nerazbrani: 0 } });
    expect(reshiKazanoto(r!, "0899 123 456")).toMatchObject({ nomerSledOtkaz: true, spri: true, sledvasht: { otkazal: true, forma: null } });
    sledOtkaza(r!);
  });

  it("всяко „спрете“ от корпуса чисти казаното за формата и паметта на слоевете", () => {
    for (const t of SPRI) {
      const { sledvasht, spri } = reshiKazanoto(SAS_SLOEVE, t);
      expect(spri, t).toBe(true);
      expect(sledvasht, t).toMatchObject({ otkazal: true, forma: null });
      expect(sledvasht, t).not.toHaveProperty("zaFormata");
      for (const pole of SLOENI) expect(sledvasht.sastoyanie, t).not.toHaveProperty(pole);
    }
  });

  it("намекът не продава и не оставя тема", () => {
    for (const t of NAMETSI) {
      const { sledvasht } = reshiKazanoto(SAS_SLOEVE, t);
      expect(sledvasht.saobshteniya.at(-1)?.tekst, t).toBe(umen.yadroZa({ tekst: t }, SAS_SLOEVE.sastoyanie).tekst);
      for (const pole of SLOENI) expect(sledvasht.sastoyanie, t).not.toHaveProperty(pole);
    }
  });

  it("нов въпрос или покана след отказа го отменят", () => {
    const r = razchetiRazgovor(STAR_ZAPIS)!;
    for (const t of ["колко струва чатбот", "не, звъннете на 0888 123 456"]) expect(reshiKazanoto(r, t).sledvasht, t).not.toHaveProperty("otkazal");
    expect(reshiKazanoto(r, "не, звъннете на 0888 123 456").sledvasht.forma).toMatchObject({ telefon: "0888123456" });
  });

  it("при отказ и бутон със слоен ключ отговаря ядрото", () => {
    const k = reshiKazanoto(razchetiRazgovor(STAR_ZAPIS)!, "Цената", "glasov-agent:cena");
    expect(k).toMatchObject({ namerenie: "nerazbran", zapis: { kam: "glasov-agent:cena", tiho: true }, sledvasht: { otkazal: true } });
    // стъпка на водача при „тихо“ не е стъпка: праща се като всичко друго
    const v = reshiKazanoto(razchetiRazgovor(STAR_ZAPIS)!, "Салон", "vodach:salon");
    expect(v.vodach).toBeUndefined();
    expect(v.zapis).toMatchObject({ kam: "vodach:salon", tiho: true });
  });

  it("в кода никой не пита отказа с показания отговор", () => {
    for (const f of ["chat-kazhi.ts", "useChat.ts"]) {
      const kod = readFileSync(path.join(__dirname, f), "utf8");
      const vikane = [...kod.matchAll(/\b(?:eOtkazSledOtkaz|oshteVazhi|eOtkaz|oshteOtkaz|zaZapis|izvesti)\(([^)]*)\)/g)].map((m) => m[1]);
      if (f === "chat-kazhi.ts") expect(vikane).toEqual(["tekst, yadro", "tekst, zaOtkaza"]);
      else expect(vikane).toEqual([]);
    }
  });
});

describe("показаното", () => {
  it("бутонът към клетка показва нея и се праща със състоянието ПРЕДИ него", () => {
    const r = novRazgovor();
    const k = reshiKazanoto(r, "Колко струва?", "glasov-agent:cena");
    expect(k.sledvasht.saobshteniya.at(-1)).toEqual({ id: 3, ot: "bot", tekst: "Клетката за цената на агента." });
    expect(k.sledvasht.sastoyanie).toMatchObject({ tema: "glasov-agent", aspekt: "cena" });
    expect(k.zapis).toEqual({ message: "Колко струва?", kam: "glasov-agent:cena", sastoyanie: r.sastoyanie });
    expect(r).toEqual(novRazgovor());
  });

  it("поздравът идва от обвивката", () => {
    expect(novRazgovor()).toEqual({ saobshteniya: [{ id: 1, ot: "bot", tekst: umen.pozdravZa(null).otgovor }], butoni: umen.pozdravZa(null).butoni, sastoyanie: { posledno: null, bransh: null, nerazbrani: 0 }, forma: null });
  });

  it("часът стига до обвивката", () => {
    const reshi = vi.spyOn(umen, "reshi");
    reshiKazanoto(novRazgovor(), "къде сте", undefined, { sega: { den: 1, minuti: 600 } });
    expect(reshi.mock.calls[0][2]).toEqual({ sega: { den: 1, minuti: 600 }, tiho: false });
    reshi.mockRestore();
  });
});

describe("казаното за формата", () => {
  it("трупа се, новото замества старото, а бутоните и въпросите не го губят", () => {
    let r = reshiKazanoto(novRazgovor(), "Иван съм, звъннете ми утре след 14 на 0888 123 456").sledvasht;
    expect(r).toMatchObject({ zaFormata: { ime: "Иван", koga: "утре след 14:00" }, forma: { telefon: "0888123456" } });
    r = reshiKazanoto(r, "Колко струва?", "ceni").sledvasht;
    r = reshiKazanoto(r, "по-добре ми пишете във вайбър на 0888 123 456").sledvasht;
    expect(r.zaFormata).toEqual({ ime: "Иван", koga: "утре след 14:00", kanal: "viber" });
  });

  it("маха се поле по поле и не остава празен обект", () => {
    const r = bezZaFormata({ ...SAS_SLOEVE, zaFormata: { koga: "утре", kanal: "viber" } }, "koga");
    expect(r.zaFormata).toEqual({ kanal: "viber" });
    expect(bezZaFormata(r, "kanal")).not.toHaveProperty("zaFormata");
    expect(bezZaFormata(novRazgovor(), "koga")).toEqual(novRazgovor());
  });

  it("от паметта се чете само познатото", () => {
    const sas = (zaFormata: unknown, sastoyanie: unknown = SAS_SLOEVE.sastoyanie) => razchetiRazgovor(JSON.stringify({ ...SAS_SLOEVE, zaFormata, sastoyanie }));
    expect(sas(SAS_SLOEVE.zaFormata)).toEqual(SAS_SLOEVE);
    expect(sas({ ime: "<b>", koga: "когато и да е · Тема: x", kanal: "fax" })).not.toHaveProperty("zaFormata");
    expect(sas("x")).not.toHaveProperty("zaFormata");
    expect(sas({ ime: "Иван", kanal: 5 })?.zaFormata).toEqual({ ime: "Иван" });
    expect(sas(null, { posledno: "ceni", bransh: null, nerazbrani: 1, tema: "Иван Петров", drugi: "x", otp: "z" })?.sastoyanie).toEqual({ posledno: "ceni", bransh: null, nerazbrani: 1 });
  });
});

describe("бележката на лийда", () => {
  it("казаното в чата е пред въпроса; без него низът е старият", () => {
    const s = [{ id: 1, ot: "chovek" as const, tekst: "цена?" }];
    expect(belezhkaZaLiid("/", s, { koga: "утре след 14:00", kanal: "viber", bransh: "Салон", tema: "Гласов AI агент", vodach: "Бавя офертите" })).toBe(
      `${CHAT_LIID} · остави телефон · / · Удобно време: утре след 14:00 · Канал: Viber · Бранш: Салон · Тема: Гласов AI агент · Водач: Бавя офертите · Попита: "цена?"`,
    );
    expect(belezhkaZaLiid("/", s, {})).toBe(belezhkaZaLiid("/", s));
  });

  it("взима се от разговора с думи, а не с ключове", () => {
    expect(dopZaLiid(novRazgovor())).toEqual({});
    expect(dopZaLiid({ ...SAS_SLOEVE, sastoyanie: { ...SAS_SLOEVE.sastoyanie, vodach: undefined } })).toEqual({ koga: "утре след 14:00", kanal: "viber", bransh: "салон", tema: "Гласов AI агент" });
    expect(dopZaLiid({ ...novRazgovor(), sastoyanie: { posledno: "advokati", bransh: null, nerazbrani: 0, tema: "advokati" } })).toEqual({ bransh: "Адвокатска кантора" });
    expect(dopZaLiid({ ...novRazgovor(), sastoyanie: { posledno: "vodach:stroitelstvo:oferti:mnogo", bransh: null, nerazbrani: 0, tema: "avtomatizacii" } })).toEqual({
      bransh: "Строителство и ремонти", tema: "Автоматизации", vodach: "Бавя офертите, Десетки на ден",
    });
  });
});

describe("useChat", () => {
  const pusni = () => renderHook(() => useChat()).result;
  const kazhi = (c: ReturnType<typeof pusni>, tekst: string, kam?: string) => act(() => void c.current.kazhi(tekst, kam ? "buton" : "tekst", kam));

  it("междинните избори на водача остават в браузъра, крайният се праща", () => {
    const c = pusni();
    for (const [t, kam] of [["Кое е за мен?", "koe-e-za-men"], ["Салон", "vodach:salon"], ["Пропускам обаждания", "vodach:salon:telefon"]]) kazhi(c, t, kam);
    expect(zayavki(DNEVNIK)).toEqual([]);
    expect(track.mock.calls).toEqual([["chat_vodach", { stapka: "vodach" }], ["chat_vodach", { stapka: "vodach:salon" }], ["chat_vodach", { stapka: "vodach:salon:telefon" }]]);
    kazhi(c, "Десетки на ден", "vodach:salon:telefon:mnogo");
    expect(zayavki(DNEVNIK)).toHaveLength(1);
    expect(zayavki(DNEVNIK)[0]).toMatchObject({ v: 2, kam: "vodach:salon:telefon:mnogo", sastoyanie: { vodach: "vodach:salon:telefon" } });
    expect(track).toHaveBeenLastCalledWith("chat_message", { namerenie: "vodach:salon:telefon:mnogo", ot: "buton" });
  });

  it("написано по средата на водача е обикновено съобщение и се праща", () => {
    const c = pusni();
    kazhi(c, "Кое е за мен?", "koe-e-za-men");
    kazhi(c, "спрете да ми пишете");
    expect(zayavki(DNEVNIK)).toHaveLength(1);
    expect(zayavki(DNEVNIK)[0]).toMatchObject({ message: "спрете да ми пишете", sastoyanie: { vodach: "vodach" } });
    expect(c.current.razgovor.otkazal).toBe(true);
  });

  it("всяка заявка е с v: 2, след отказ и с tiho, и минава през схемата на сървъра", () => {
    const c = pusni();
    for (const t of ["колко струва", "спрете", "0888 123 456"]) kazhi(c, t);
    act(() => c.current.deistvai({ tekst: "Остави телефон" }, { vid: "forma" }));
    const z = zayavki(DNEVNIK);
    expect(z.map((x) => [x.v, x.tiho])).toEqual([[2, undefined], [2, undefined], [2, true], [2, undefined]]);
    for (const x of z) expect(chatZapisSchema.parse(x).sastoyanie).toEqual(x.sastoyanie);
    expect(c.current.razgovor.otkazal).toBeUndefined();
  });

  it("времето и каналът тръгват с лийда, махнатото не, а след изпращането се чистят", async () => {
    const c = pusni();
    kazhi(c, "Иван съм, пишете ми във вайбър утре след 14 на 0888 123 456");
    expect(c.current.razgovor.zaFormata).toEqual({ ime: "Иван", koga: "утре след 14:00", kanal: "viber" });
    act(() => c.current.mahniKanal());
    expect(JSON.parse(sessionStorage.getItem(RAZGOVOR_KEY)!).zaFormata).toEqual({ ime: "Иван", koga: "утре след 14:00" });
    const otgovori = visyashtLiid();
    let krai: Promise<unknown> = Promise.resolve();
    act(() => void (krai = c.current.ostaviTelefon({ ime: "Иван", telefon: "0888123456" })));
    expect(zayavki(LIID)[0].message).toContain(" · Удобно време: утре след 14:00 · Попита:");
    expect(zayavki(LIID)[0].message).not.toContain("Канал");
    await act(async () => { otgovori(true); await krai; });
    expect(c.current.razgovor.zaFormata).toBeUndefined();
    expect(Object.keys(localStorage).some((k) => localStorage.getItem(k)!.includes("утре"))).toBe(false);
  });

  it("неуспешното изпращане пази удобното време за следващия опит", async () => {
    const c = pusni();
    kazhi(c, "звъннете ми утре след 14 на 0888 123 456");
    fetchMock.mockImplementation(async () => ({ ok: false, json: async () => ({}) }));
    await act(async () => void (await c.current.ostaviTelefon({ ime: "Иван", telefon: "0888123456" })));
    expect(c.current.razgovor.zaFormata).toEqual({ koga: "утре след 14:00" });
    act(() => c.current.mahniKoga());
    expect(c.current.razgovor.zaFormata).toBeUndefined();
  });

  it("отказ, докато формата пътува, се повтаря след лийда както е бил", async () => {
    const c = pusni();
    kazhi(c, "звъннете ми на 0888 123 456");
    const otgovori = visyashtLiid();
    let krai: Promise<unknown> = Promise.resolve();
    act(() => void (krai = c.current.ostaviTelefon({ ime: "Иван", telefon: "0888123456" })));
    kazhi(c, "спрете");
    kazhi(c, "0888 123 456");
    await act(async () => { otgovori(true); await krai; });
    expect(zayavki(DNEVNIK).at(-1)).toMatchObject({ v: 2, message: "спрете", visitor: { phone: "0888123456" } });
    expect(c.current.razgovor).toMatchObject({ otkazal: true, forma: null });
  });
});

it("ядрото остава същото: „спрете“ е бутонът на отказа", () => {
  expect(chat.otgovori({ kam: KLUCH_OTKAZ }).spri).toBe(true);
});
