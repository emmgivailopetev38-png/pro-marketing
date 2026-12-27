// @vitest-environment node
import { describe, expect, it } from "vitest";
import { OBUCHENIE, OBUCHENIE_S_LINK, OBUCHENIE_SLED_DA, OBUCHENIE_VAPROS, POSTOVE, SAOBSHTENIA, sLink, SAOBSHTENIA_VAPROS } from "@/lib/afiliat/tekstove";
import { pomoshtnik as p } from "../index";
import { OBUCHENIE_NISHKA, OBUCHENIE_PROBA, OBUCHENIE_ZAMKI } from "../proverka/obuchenie";
import { GOST, NACHALO, type Kontekst, type Otgovor } from "../tipove";
import { KLUCH_OBUCHENIE, OBUCHENIE_TEMI } from "./obuchenie-bez-firma";

const LINK = "https://promarketing.pw/r/primer";
const VLYAZAL: Kontekst = { vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", grad: "Пловдив", linkPrezentacia: LINK, linkNachalo: "https://promarketing.pw/r/primer2", chisla: null };
const VSICHKI = [...OBUCHENIE_VAPROS, ...OBUCHENIE_SLED_DA, ...OBUCHENIE_S_LINK];
const natisni = (kluch: string, k: Kontekst = VLYAZAL) => p.otgovori({ kam: kluch }, NACHALO, k);
const tekstNa = (x: Otgovor) => x.blokove.flatMap((b) => (b.vid === "tekst" ? [b.tekst] : b.vid === "spisak" ? b.redove : [])).join("\n");

describe("готовите съобщения за обучението", () => {
  it.each(VSICHKI.map((g) => [g.id, g] as const))("%s: текстът е от константата, с личния линк", (id, g) => {
    const b = natisni(id).blokove.find((x) => x.vid === "gotov");
    expect(b?.vid === "gotov" && b.tekst).toBe(sLink(g.tekst, LINK));
    expect(b?.vid === "gotov" && b.gotovZaPrashtane).toBe(true);
  });
  it("до всяко се стига от менюто с най-много две натискания", () => {
    const kam = (kluch: string) => natisni(kluch).butoni.flatMap((x) => (x.kam ? [x.kam] : []));
    const parvo = kam(KLUCH_OBUCHENIE);
    const dostapni = new Set([...parvo, ...parvo.flatMap(kam)]);
    for (const g of VSICHKI) expect(dostapni, g.id).toContain(g.id);
  });
  it("без линк в текста гостът може да го прати, с линк не може", () => {
    for (const g of VSICHKI) {
      const otg = natisni(g.id, GOST);
      const b = otg.blokove.find((x) => x.vid === "gotov");
      const iskaLink = g.tekst.includes("{LINK}");
      expect(b?.vid === "gotov" && b.gotovZaPrashtane, g.id).toBe(!iskaLink);
      expect(tekstNa(otg).includes("С профил твоят линк влиза"), g.id).toBe(iskaLink);
    }
  });
});

describe("менюто и числата", () => {
  it("на кого и редът са дума по дума от Материали", () => {
    expect(tekstNa(natisni(KLUCH_OBUCHENIE))).toBe(`${OBUCHENIE.zaKogo}\n${OBUCHENIE.red}`);
    expect(natisni(KLUCH_OBUCHENIE).butoni).toContainEqual({ tekst: "Всички в „Материали“", deistvie: { vid: "stranica", adres: "/afiliat/materiali#obuchenie" } });
  });
  it("броят в менюто със съобщения идва от масивите", () => {
    expect(tekstNa(natisni("saobshtenia"))).toContain(`Имам ${SAOBSHTENIA_VAPROS.length + SAOBSHTENIA.length} готови съобщения до фирми и ${VSICHKI.length} за AI обучение`);
    expect(tekstNa(natisni("materiali"))).toContain(`${SAOBSHTENIA_VAPROS.length + SAOBSHTENIA.length} съобщения до фирми, ${POSTOVE.length} поста за групи`);
    expect(tekstNa(natisni("materiali"))).toContain(`${VSICHKI.length} текста за AI обучение: първите са въпрос без линк`);
  });
  it.each(["podhodyashti-firmi", "akademia", "saobshtenia", "kogo-ne", "bransh-krasota", "bransh-schetovodstvo", "bransh-advokati"])("от %s има бутон към менюто", (kluch) => {
    for (const k of [GOST, VLYAZAL]) expect(natisni(kluch, k).butoni.map((x) => x.kam)).toContain(KLUCH_OBUCHENIE);
  });
});

describe("отговорите", () => {
  it("кратки, без забраненото и без обещания за фирми", () => {
    for (const x of OBUCHENIE_TEMI)
      for (const k of [GOST, VLYAZAL]) {
        const otg = x.otgovor(k, NACHALO, "");
        expect(x.etiket.length, x.kluch).toBeLessThanOrEqual(30);
        expect(otg.butoni.length, x.kluch).toBeLessThanOrEqual(6);
        expect(otg.butoni.filter((b) => b.glaven).length, x.kluch).toBeLessThanOrEqual(1);
        expect(new Set(otg.butoni.map((b) => b.tekst)).size, x.kluch).toBe(otg.butoni.length);
        for (const b of otg.butoni) expect(b.tekst.length, b.tekst).toBeLessThanOrEqual(30);
        expect(tekstNa(otg).split(/\s+/).length, x.kluch).toBeLessThanOrEqual(85);
        expect(tekstNa(otg), x.kluch).not.toMatch(/[—–]|Petev\.ai|гарант|демо|тестов|с Ивайло|ще (?:из|пе)карваш|€|undefined|\{LINK\}/i);
      }
  });
  it.each(OBUCHENIE_TEMI.map((x) => [x.etiket, x.kluch] as const))("етикетът „%s“ води до %s", (x, kluch) => expect(p.otgovori({ tekst: x }, NACHALO, GOST).tema).toBe(kluch));
});

describe("разпознаването", () => {
  it("пробата е поне 35 изречения и поне 8 капана", () => {
    expect(OBUCHENIE_PROBA.length).toBeGreaterThanOrEqual(35);
    expect(OBUCHENIE_ZAMKI.length).toBeGreaterThanOrEqual(8);
  });
  it.each(OBUCHENIE_ZAMKI)("„%s“ не отваря раздела", (x) => {
    for (const k of [GOST, VLYAZAL]) expect(OBUCHENIE_TEMI.map((y) => y.kluch)).not.toContain(p.otgovori({ tekst: x }, NACHALO, k).tema);
  });
  it.each(OBUCHENIE_NISHKA)("след %s „%s“ → %s", (predi, x, kluch) => {
    for (const k of [GOST, VLYAZAL]) expect(p.otgovori({ tekst: x }, p.otgovori({ kam: predi }, NACHALO, k).sastoyanie, k).tema).toBe(kluch);
  });
});
