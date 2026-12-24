import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CHAT_LIID, zvaniSamoChovek } from "@/lib/leads/zvani-chovek";
import { chetiChernova, izchistiChernova, zapaziChernova } from "./chat-chernova";
import { FORMA_KEY, OT_KEY, VISITOR_KEY } from "./chat-klyuchove";
import {
  chetiPosetitel,
  chistPosetitel,
  NAI_MNOGO_SAOBSHTENIYA,
  pozvolenAdres,
  razchetiRazgovor,
  sesiya,
  SROK_MS,
  zapaziPosetitel,
  type Saobshtenie,
} from "./chat-pamet";
import { adresNaStranicata, belezhkaZaLiid, greshkaTelefon, telefonStava, vaprosite } from "./chat-prati";

const chovek = (...t: string[]): Saobshtenie[] => t.map((tekst, i) => ({ id: i + 1, ot: "chovek", tekst }));

describe("бележката на лийда", () => {
  it("започва с CHAT_LIID, затова Ели не звъни", () => {
    const m = belezhkaZaLiid("/", chovek("а", "б\nв", "г", "д"));
    expect(m).toBe(`${CHAT_LIID} · остави телефон · / · Попита: "б в / г / д"`);
    expect(zvaniSamoChovek(m)).toBe(true);
  });
  it("без въпроси няма празно „Попита“", () => {
    expect(belezhkaZaLiid("/", [{ id: 1, ot: "bot", tekst: "Здравей" }])).toBe(`${CHAT_LIID} · остави телефон · /`);
  });
  it("въпросите са до 300 знака общо и последният не се губи", () => {
    const v = vaprosite(chovek("а".repeat(900), "б".repeat(900), "кога?"));
    expect(v.length).toBeLessThanOrEqual(300);
    expect(v.endsWith("кога?")).toBe(true);
  });
  it("емоджи на границата не остава наполовина: базата би отказала целия лийд", () => {
    const tseli = (...t: string[]) => {
      const m = belezhkaZaLiid("/", chovek(...t));
      // самотна половина от емоджи: преди да стигне до базата, JSON я пише като \ud83d
      expect(m).not.toMatch(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/);
      expect(Array.from(vaprosite(chovek(...t))).length).toBeLessThanOrEqual(300);
      return m;
    };
    for (let n = 290; n <= 301; n++) tseli("а".repeat(n) + "😀 и още");
    for (let n = 90; n <= 99; n++) tseli("а".repeat(n) + "😀 и още", "б".repeat(n) + "🏨🏨🏨", "👍".repeat(200));
    // брои се по знаци: 300 емоджита се побират цели
    expect(tseli("😀".repeat(300))).toContain(`"${"😀".repeat(300)}"`);
    expect(tseli("😀".repeat(301))).toContain(`${"😀".repeat(299)}…"`);
  });
});

it("телефонът иска поне 8 цифри", () => {
  expect(["0888 123 456", "+359888123456", "02 812 345"].every(telefonStava)).toBe(true);
  expect(["", "0888", "888-12-34", "моят номер"].some(telefonStava)).toBe(false);
  expect(greshkaTelefon("0888 12")).toBe("Провери номера: трябват поне 8 цифри.");
});

describe("българският мобилен е точно 10 цифри", () => {
  it.each(["0888 123 45", "088812345", "0899 12 34 5", "098812345", "+359 888 123 45", "0888 123 4567", "00359 87 712 345", "359 98 123 45 678", "+359 (0) 899 123 45", "0878-12-34-5"])(
    "не става: %s",
    (t) => expect(greshkaTelefon(t)).toBe("Провери номера: мобилният е с 10 цифри."),
  );
  it.each(["0888 123 456", "+359888123456", "00359 888 123 456", "+359 (0) 888 123 456", "359 99 123 4567", "0987/123-456", "888 123 456", "02 812 345", "032 123 456", "+359 2 812 3456", "+44 7911 123456", "+49 89 1234567", "0049 89 123456"])(
    "става: %s",
    (t) => expect(greshkaTelefon(t)).toBeUndefined(),
  );
});

describe("адресът в дневника", () => {
  const na = (adres: string) => {
    window.history.replaceState(null, "", adres);
    return adresNaStranicata().replace(window.location.origin, "");
  };
  afterEach(() => window.history.replaceState(null, "", "/"));

  it("само страницата и utm етикетите", () => {
    expect(na("/?utm_source=fb&fbclid=ABC123")).toBe("/?utm_source=fb");
    expect(na("/uslugi?gclid=1&utm_source=google&utm_campaign=%D0%BB%D1%8F%D1%82%D0%BE&email=a%40b.bg&wbraid=2#roi")).toBe(
      "/uslugi?utm_source=google&utm_campaign=%D0%BB%D1%8F%D1%82%D0%BE",
    );
    expect(na("/?fbclid=1&_gl=2&msclkid=3&ttclid=4&my_utm_x=5")).toBe("/");
    expect(na("/booking#utm_source=x")).toBe("/booking");
  });
  it("до 2000 знака: дългият етикет отпада цял, другите остават", () => {
    expect(na(`/?utm_source=fb&utm_content=${"x".repeat(3000)}&utm_medium=cpc`)).toBe("/?utm_source=fb&utm_medium=cpc");
  });
});

describe("черновата на формата", () => {
  beforeEach(() => sessionStorage.clear());

  it("празното поле се помни като празно, липсващото и повреденото не", () => {
    zapaziChernova({ ime: "Мария", telefon: "0899", imeil: "" });
    expect(chetiChernova()).toEqual({ ime: "Мария", telefon: "0899", imeil: "" });
    sessionStorage.setItem(FORMA_KEY, JSON.stringify({ ime: 5, telefon: "1".repeat(41), imeil: "a@b.bg", drugo: "x" }));
    expect(chetiChernova()).toEqual({ imeil: "a@b.bg" });
    izchistiChernova();
    expect(chetiChernova()).toEqual({});
  });
  it.each(["{", "null", "[]", "7", '"низ"'])("повреден запис: %s", (z) => {
    sessionStorage.setItem(FORMA_KEY, z);
    expect(chetiChernova()).toEqual({});
  });
});

describe("паметта", () => {
  it("пази последните 40 съобщения и маха чуждите бутони и бранш", () => {
    const r = razchetiRazgovor(
      JSON.stringify({
        saobshteniya: chovek(...Array.from({ length: 60 }, (_, i) => `в${i}`)),
        butoni: [
          { tekst: "лош", deistvie: { vid: "vrazka", adres: "javascript:alert(1)" } },
          { tekst: "добър", deistvie: { vid: "vrazka", adres: "/blog" } },
        ],
        sastoyanie: { posledno: "ceni", bransh: "нещо", nerazbrani: -4 },
      }),
    );
    expect(r?.saobshteniya).toHaveLength(NAI_MNOGO_SAOBSHTENIYA);
    expect(r?.saobshteniya.at(-1)?.tekst).toBe("в59");
    expect(r?.butoni.map((b) => b.tekst)).toEqual(["добър"]);
    expect(r?.sastoyanie).toEqual({ posledno: "ceni", bransh: null, nerazbrani: 0 });
  });
  it("чужди адреси не минават", () => {
    expect(["//zlo.bg", "/\\zlo.bg", "https://zlo.bg", "javascript:1", 5, "/\t/zlo.bg", "/\n//zlo.bg", "/a b"].some(pozvolenAdres)).toBe(false);
    expect(["/uslugi", "tel:+359", "viber://chat", "mailto:a@b.bg"].every(pozvolenAdres)).toBe(true);
  });
  it("негоден имейл не спира записа", () => {
    expect(chistPosetitel({ name: "Ани", email: "ани", phone: 5 })).toEqual({ name: "Ани" });
  });
});

describe("срокът в браузъра (политиката, раздел 2в)", () => {
  beforeEach(() => localStorage.clear());

  it("името, телефонът и номерът на разговора се изтриват след 12 месеца", () => {
    zapaziPosetitel({ name: "Мария", phone: "0888123456" });
    const nomer = sesiya();
    expect(chetiPosetitel()).toEqual({ name: "Мария", phone: "0888123456" });
    expect(sesiya()).toBe(nomer);
    localStorage.setItem(OT_KEY, String(Date.now() - SROK_MS - 1000));
    expect(chetiPosetitel()).toEqual({});
    expect(sesiya()).not.toBe(nomer);
    // срокът тръгва наново
    expect(Number(localStorage.getItem(OT_KEY))).toBeGreaterThan(Date.now() - 5000);
  });

  it("преди срока нищо не се пипа", () => {
    zapaziPosetitel({ name: "Мария" });
    const nomer = sesiya();
    localStorage.setItem(OT_KEY, String(Date.now() - SROK_MS + 60_000));
    expect(chetiPosetitel()).toEqual({ name: "Мария" });
    expect(sesiya()).toBe(nomer);
  });

  it("запис от стария чат, без дата, започва да брои от първото ползване", () => {
    localStorage.setItem(VISITOR_KEY, JSON.stringify({ name: "Стар" }));
    expect(chetiPosetitel()).toEqual({ name: "Стар" });
    expect(Number(localStorage.getItem(OT_KEY))).toBeGreaterThan(0);
  });
});
