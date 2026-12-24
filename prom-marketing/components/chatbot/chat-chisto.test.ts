import { describe, expect, it } from "vitest";
import { CHAT_LIID, zvaniSamoChovek } from "@/lib/leads/zvani-chovek";
import { chistPosetitel, NAI_MNOGO_SAOBSHTENIYA, pozvolenAdres, razchetiRazgovor, type Saobshtenie } from "./chat-pamet";
import { belezhkaZaLiid, telefonStava, vaprosite } from "./chat-prati";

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
});

it("телефонът иска поне 8 цифри", () => {
  expect(["0888 123 456", "+359888123456", "02 812 345"].every(telefonStava)).toBe(true);
  expect(["", "0888", "888-12-34", "моят номер"].some(telefonStava)).toBe(false);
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
    expect(["//zlo.bg", "/\\zlo.bg", "https://zlo.bg", "javascript:1", 5].some(pozvolenAdres)).toBe(false);
    expect(["/uslugi", "tel:+359", "viber://chat", "mailto:a@b.bg"].every(pozvolenAdres)).toBe(true);
  });
  it("негоден имейл не спира записа", () => {
    expect(chistPosetitel({ name: "Ани", email: "ани", phone: 5 })).toEqual({ name: "Ани" });
  });
});
