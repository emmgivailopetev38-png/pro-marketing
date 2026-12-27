// @vitest-environment node
/* Прозорецът с обвивката „umen“ (v: 2): дневникът пази показаното, а отказът се решава само по ядрото. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { Podmeni, Red } from "./test-pomosht";

const h = vi.hoisted((): Podmeni => ({ baza: null, db: null as never, sled: [], ip: 0, puls: vi.fn() }));
vi.mock("@/lib/puls/zapis", () => ({ zapishiPuls: h.puls }));
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => h.baza }));
vi.mock("next/server", async (orig) => ({
  ...(await orig<typeof import("next/server")>()),
  after: (fn: () => unknown) => void h.sled.push(fn),
}));
vi.mock("@/lib/afiliat/zakachi", () => ({ zakachiOtLink: vi.fn(async () => {}) }));

import { novRazgovor, type Razgovor as VBrauzara } from "@/components/chatbot/chat-pamet";
import { reshiKazanoto } from "@/components/chatbot/chat-kazhi";
import { KANAL_IME } from "@/components/chatbot/chat-prati";
import { chat, NACHALO, type Sastoyanie } from "@/lib/chatbot/gotovi";
import { umen } from "@/lib/chatbot/gotovi/umen";
import { segaVSofia } from "@/lib/chatbot/gotovi/umen/chas";
import { KORPUS, POPRAVKA_SPRI } from "@/lib/chatbot/gotovi/umen/korpus-zakon";
import type { ChatZapis } from "@/lib/chatbot/gotovi/zapis";
import { eOtkaz, KLUCH_OTKAZ, oshteOtkaz, zaZapis } from "./razgovor";
import { POST } from "./route";
import { predi, proba, SESIYA } from "./test-pomosht";

const { prati, redove, razgovor, izvestiya, zayavka, greshki } = proba(h, POST);
const v2 = (telo: Red) => prati({ v: 2, ...telo });
const posledenChovek = () => redove("user").at(-1)!;
const posledenBot = () => redove("assistant").at(-1)!;

/** Говори като истинския прозорец: същото решение и същата заявка. Връща разговора в браузъра. */
async function kazhi(r: VBrauzara, tekst: string, kam?: string): Promise<VBrauzara> {
  const k = reshiKazanoto(r, tekst, kam, { sega: segaVSofia(new Date()) });
  if (k.zapis) await v2(k.zapis);
  return k.sledvasht;
}

describe("дневникът пази показаното", () => {
  it("„за колко време“ след „гласов агент“ → клетката на темата, а ядрото е до нея", async () => {
    let r = await kazhi(novRazgovor(), "гласов агент");
    r = await kazhi(r, "за колко време");
    expect(posledenBot()).toMatchObject({ content: r.saobshteniya.at(-1)!.tekst, metadata: { namerenie: "glasov-agent:srok" } });
    const m = posledenChovek().metadata as Red;
    expect(m).toMatchObject({ namerenie: "glasov-agent:srok", pat: "aspekt", yadro: "srok" });
    expect((m.kand as string[]).length).toBeLessThanOrEqual(3);
    for (const k of m.kand as string[]) expect(k).toMatch(/^[a-z][a-z0-9-]*:\d+(\.\d{1,2})?$/);
    expect(razgovor().meta).toMatchObject({ posledno: "glasov-agent:srok", tema: "glasov-agent" });
  });

  it("същият ключ като ядрото → `yadro` липсва", async () => {
    await v2({ message: "Колко струва?" });
    expect(posledenChovek().metadata).toMatchObject({ namerenie: "ceni", pat: "yadro" });
    expect(posledenChovek().metadata).not.toHaveProperty("yadro");
  });

  it("без v → нито едно ново поле, и отговорът е на стария двигател", async () => {
    await prati({ message: "гласов агент" });
    await prati({ message: "за колко време", sastoyanie: umen.otgovori({ tekst: "гласов агент" }).sastoyanie });
    expect(posledenChovek().metadata).toEqual({ namerenie: "srok", tochki: chat.otgovori({ tekst: "за колко време" }).tochki });
    expect(posledenBot().content).toBe(chat.otgovori({ tekst: "за колко време" }).tekst);
    expect(Object.keys(razgovor().meta as Red).sort()).toEqual(["bransh", "posledno"]);
  });

  it("изборът във водача остава в разговора и след следващ въпрос", async () => {
    await v2({ message: "Няколко на седмица", kam: "vodach:salon:telefon:malko", sastoyanie: NACHALO });
    expect(posledenChovek().metadata).toMatchObject({ kam: "vodach:salon:telefon:malko", namerenie: "vodach:salon:telefon:malko", pat: "buton" });
    expect(razgovor().meta).toMatchObject({ vodach: "vodach:salon:telefon:malko" });
    await v2({ message: "Колко струва?", sastoyanie: NACHALO });
    expect(razgovor().meta).toMatchObject({ vodach: "vodach:salon:telefon:malko", posledno: "ceni" });
  });

  it("изборът по средата на водача не влиза в разговора (политиката, раздел 2в)", async () => {
    let r = await kazhi(novRazgovor(), "Кое е за мен?", "koe-e-za-men");
    r = await kazhi(r, "салон");
    expect(r.sastoyanie.vodach).toBe("vodach:salon");
    expect(razgovor().meta).not.toHaveProperty("vodach");
  });

  it("отговорът до браузъра не чака обвивката: показаното се смята чак след него", async () => {
    const reshi = vi.spyOn(umen, "reshi");
    expect((await POST(zayavka({ v: 2, message: "Колко струва?" }))).status).toBe(200);
    expect(reshi).not.toHaveBeenCalled();
    await h.sled.pop()!();
    expect(reshi).toHaveBeenCalledTimes(1);
    reshi.mockRestore();
  });
});

describe("законът: ядрото решава отказа", () => {
  const SLED = chat.otgovori({ tekst: "Спрете да ми звъните" }).sastoyanie;
  const reshenie = (message: string, sastoyanie: Sastoyanie, sV2: boolean) => {
    const z: ChatZapis = { sessionId: SESIYA, message, sastoyanie, sourceUrl: undefined, ...(sV2 ? { v: 2 as const } : {}) };
    const r = (sV2 ? umen.yadroZa : chat.otgovori)({ tekst: message }, sastoyanie);
    return { otkaz: eOtkaz(z, r, null), oshte: oshteOtkaz(z, r, null), vliza: zaZapis(z, r, null) };
  };
  // Единственото различно: „не това питах, спрете“ старият двигател не разбира, а новият го чува като отказ.
  const novi = new Set(POPRAVKA_SPRI);

  it.each([["от начало", NACHALO], ["след „спрете“", SLED]])("целият корпус %s: същото с v: 2 и без него", (_, s) => {
    const razlichni = KORPUS.filter((t) => JSON.stringify(reshenie(t, s, true)) !== JSON.stringify(reshenie(t, s, false)));
    expect(razlichni.filter((t) => !novi.has(t))).toEqual([]);
  }, 60_000);
  it.each(POPRAVKA_SPRI)("„%s“ е отказ с v: 2", (t) => {
    expect(reshenie(t, NACHALO, true)).toEqual({ otkaz: true, oshte: true, vliza: { name: null, email: null, phone: null } });
  });

  const REDICA = ["Спрете да ми звъните", "0888 123 456", "Иван Петров", "0899 123 456"];
  const chisto = () => {
    expect(razgovor().meta).toMatchObject({ posledno: KLUCH_OTKAZ, tema: null, vodach: null });
    expect(razgovor()).toMatchObject({ status: "open", visitor_name: null, visitor_phone: null, contact_id: null, qualification_score: 0 });
    expect(h.db.store.contacts ?? []).toHaveLength(0);
    expect(izvestiya().map((i) => i.zaglavie)).toEqual(Array(2).fill("Чат на сайта: иска да не го търсим"));
  };

  it("„спрете“ → номер → име → друг номер, както ги праща прозорецът: остава отказ, няма лийд", async () => {
    let r = novRazgovor();
    for (const t of REDICA) {
      r = await kazhi(r, t);
      // в дневника е точно това, което човекът е видял
      expect(posledenBot().content).toBe(r.saobshteniya.at(-1)!.tekst);
    }
    expect(redove("user").slice(1).map((x) => (x.metadata as Red).pat)).toEqual(["tiho", "tiho", "tiho"]);
    chisto();
  });
  it("същото без състояние (нов раздел): помни се по дневника", async () => {
    for (const message of REDICA) await v2({ message });
    chisto();
  });
  it.each([["с v: 2", { v: 2 }], ["без v", {}]])("„казвам се Мария 0888…“ след отказа не е лийд (%s)", async (_, v) => {
    for (const message of ["спрете да ми пишете", "казвам се Мария 0888123456", "Здравейте, казвам се Мария, 0888123456"]) await prati({ ...v, message });
    expect(razgovor()).toMatchObject({ status: "open", visitor_phone: null, contact_id: null, meta: { posledno: KLUCH_OTKAZ } });
    expect(new Set(izvestiya().map((i) => i.zaglavie))).toEqual(new Set(["Чат на сайта: иска да не го търсим"]));
  });
  it.each([["с v: 2", { v: 2 }], ["без v", {}]])("възражение с номер след отказа не е лийд (%s)", async (_, v) => {
    for (const message of ["спрете да ми звъните", "скъпо е 0888 123 456", "имам си човек 0888 123 456", "клиентите не искат робот 0888 123 456", "пробвах не стана ivan@abv.bg"]) await prati({ ...v, message });
    expect(razgovor()).toMatchObject({ status: "open", visitor_phone: null, visitor_email: null, contact_id: null, meta: { posledno: KLUCH_OTKAZ } });
    expect(new Set(izvestiya().map((i) => i.zaglavie))).toEqual(new Set(["Чат на сайта: иска да не го търсим"]));
  });
  it("„не ме интересува цената, звъннете 0888…“ е лийд и след отказа", async () => {
    let r = await kazhi(novRazgovor(), "Спрете да ми звъните");
    r = await kazhi(r, "не ме интересува цената, звъннете 0888 123 456");
    expect(r.forma).toMatchObject({ telefon: "0888123456" });
    expect(razgovor()).toMatchObject({ visitor_phone: "0888123456" });
    expect(izvestiya().at(-1)!.zaglavie).not.toMatch(/отказва|не го търсим/);
  });
  it("пълен дневник: `tiho` стига, за да е номерът отказ, а не лийд", async () => {
    h.db.store.chatbot_messages = Array.from({ length: 600 }, (_, i) => ({ id: `m${i}`, conversation_id: "drug", role: "user", created_at: predi(1) }));
    await v2({ message: "0888 123 456", tiho: true, sastoyanie: { ...NACHALO, posledno: "dobre" } });
    expect(izvestiya()).toHaveLength(1);
    expect(izvestiya()[0]).toMatchObject({ zaglavie: "Чат на сайта: иска да не го търсим", vazhnost: "vazhno" });
  });
  it("`tiho` без v: 2 не значи нищо", async () => {
    await prati({ message: "0888 123 456", tiho: true });
    expect(razgovor()).toMatchObject({ visitor_phone: "0888123456" });
  });
  it("след отказ истински въпрос го отменя, и темата пак се помни", async () => {
    let r = await kazhi(novRazgovor(), "Спрете да ми звъните");
    r = await kazhi(r, "Колко струва гласов агент?");
    await kazhi(r, "а за колко време");
    expect(razgovor().meta).not.toMatchObject({ posledno: KLUCH_OTKAZ });
  });

  it("никъде в маршрута показаното не решава за отказа", () => {
    for (const f of ["route.ts", "izvestiya.ts"]) {
      const kod = readFileSync(join(__dirname, f), "utf8");
      const vikaniya = [...kod.matchAll(/\b(?:eOtkazSledOtkaz|oshteVazhi|eOtkaz|oshteOtkaz|zaZapis|izvesti|nameriIliSazdai)\(([^\n]*)/g)].map((m) => m[1]);
      expect(vikaniya.length).toBeGreaterThan(0);
      expect(vikaniya.filter((a) => /pokazano|vDnevnika/.test(a))).toEqual([]);
    }
  });
});

describe("таванът по адрес", () => {
  const dotavana = async (n = 30) => {
    for (let i = 0; i < n; i++) await POST(zayavka({ v: 2, message: "Здравей" }));
    h.sled.length = 0;
  };
  it("31-вото съобщение е 429, но „спрете да ми звъните на …“ се записва и известието тръгва", async () => {
    await dotavana();
    expect((await v2({ message: "Колко струва?" })).status).toBe(429);
    expect(redove()).toHaveLength(0);
    expect((await v2({ message: "Спрете да ми звъните на 0888 123 456" })).status).toBe(200);
    expect(redove("user")).toHaveLength(1);
    expect(izvestiya()).toHaveLength(1);
    // и номерът след него
    expect((await v2({ message: "0899 123 456", tiho: true })).status).toBe(200);
    expect(izvestiya()).toHaveLength(2);
  });
  it("бутон, форма и счупено тяло над тавана са 429", async () => {
    await dotavana();
    for (const telo of [{ message: "Остави телефон", sabitie: "liid" }, { message: "Цени", kam: "ceni" }, { message: "" }]) {
      const res = await POST(zayavka({ v: 2, ...telo }));
      expect(res.status).toBe(429);
      expect(res.headers.get("Retry-After")).toBe("600");
    }
  });
  it("цикъл със „спрете“ също има край", async () => {
    await dotavana();
    const statusi: number[] = [];
    for (let i = 0; i < 31; i++) statusi.push((await POST(zayavka({ v: 2, message: "спрете" }))).status);
    expect(statusi.filter((s) => s === 200)).toHaveLength(30);
    expect(statusi.at(-1)).toBe(429);
  });
});

describe("известието носи удобното време и канала", () => {
  const T = "Пишете ми във вайбър утре след 14 на 0888 123 456";
  it("редовете са същите като във формата", async () => {
    const r = await kazhi(novRazgovor(), T);
    expect(r.zaFormata?.koga).toBeTruthy();
    expect(izvestiya()[0].tekst).toContain(`\nУдобно време: ${r.zaFormata!.koga}\nКанал: ${KANAL_IME[r.zaFormata!.kanal!]}\n`);
  });
  it.each([
    ["без v", { message: T }],
    ["без казано време и канал", { v: 2, message: "0888 123 456" }],
    ["отказ", { v: 2, message: "Не ми звънете утре след 14 на 0888 123 456" }],
    ["номер след отказ", { v: 2, message: "0888 123 456 утре след 14", tiho: true }],
  ])("%s → няма такива редове", async (_, telo) => {
    await prati(telo);
    expect(izvestiya()).toHaveLength(1);
    expect(izvestiya()[0].tekst).not.toMatch(/Удобно време|Канал:/);
    expect(greshki).not.toHaveBeenCalled();
  });
});
