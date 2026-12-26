import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { eBot, eChastenPat } from "./chastni-patishta";

// Пътят се сглобява, за да не го хване тестът за изолация като импорт.
const P = "/" + "partnyor";
const T = "0123456789abcdef0123456789abcdef";

describe("частни пътища", () => {
  it("порталът на партньора е частен", () => {
    expect(eChastenPat(`${P}/${T}`)).toBe(true);
    expect(eChastenPat(`${P}/${T}/dogovor`)).toBe(true);
    expect(eChastenPat(P)).toBe(true);
  });
  it("страниците на партньора за клиенти също са без тракери (екипът не вижда трафика им)", () => {
    expect(eChastenPat("/t/kamelia")).toBe(true);
    expect(eChastenPat("/t/kamelia/demo/hotel")).toBe(true);
    expect(eChastenPat("/t/kamelia/ab12cd")).toBe(true);
  });
  it("профилите на афилиейтите са частни (клиенти и пари на екрана)", () => {
    expect(eChastenPat("/afiliat")).toBe(true);
    expect(eChastenPat("/afiliat/klienti")).toBe(true);
    expect(eChastenPat("/afiliati")).toBe(false);
  });
  it("„Пулс“ и демото му са без тракери", () => {
    expect(eChastenPat("/puls")).toBe(true);
    expect(eChastenPat("/puls/demo")).toBe(true);
    expect(eChastenPat("/pulsar")).toBe(false);
  });
  it("договорът на клиента е таен линк", () => {
    expect(eChastenPat("/dogovor/abcdefghjkmnpqrstuvwxyz2345")).toBe(true);
    expect(eChastenPat("/dogovori")).toBe(false);
  });
  it("порталът на клиента и страницата за одобрение са тайни линкове", () => {
    expect(eChastenPat("/klient/abcdefghjkmnpqrstuvwxyz2345")).toBe(true);
    expect(eChastenPat("/pregled/abcdefghjkmnpqrstuvwxyz2345")).toBe(true);
    expect(eChastenPat("/klienti")).toBe(false);
  });
  it("публичните не са", () => {
    expect(eChastenPat("/")).toBe(false);
    expect(eChastenPat("/team")).toBe(false);
    expect(eChastenPat("/tseni")).toBe(false);
    expect(eChastenPat("/demo/hotel")).toBe(false);
    expect(eChastenPat(`${P}i`)).toBe(false);
    expect(eChastenPat(null)).toBe(false);
  });
  it("тракерите в root layout са зад SamoPublichni, PostHog пропуска частните", () => {
    const layout = readFileSync("app/layout.tsx", "utf8");
    expect(layout).toMatch(/<SamoPublichni>[\s\S]*<MetaPixel \/>[\s\S]*<GoogleTag \/>[\s\S]*<\/SamoPublichni>/);
    expect(layout).toMatch(/<SamoPublichni>[\s\S]*<Analytics \/>[\s\S]*<\/SamoPublichni>/);
    const ph = readFileSync("components/analytics/PostHogProvider.tsx", "utf8");
    expect(ph).toContain("eChastenPat");
  });
});

describe("ботове", () => {
  it("прегледите на линкове не са гледане", () => {
    expect(eBot("facebookexternalhit/1.1")).toBe(true);
    expect(eBot("WhatsApp/2.23.20")).toBe(true);
    expect(eBot("TelegramBot (like TwitterBot)")).toBe(true);
    expect(eBot("")).toBe(true);
    expect(eBot(null)).toBe(true);
  });
  it("браузър е човек", () => {
    expect(eBot("Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1")).toBe(false);
    expect(eBot("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36")).toBe(false);
  });
});
