// @vitest-environment node
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { IVAILO_KONTAKT, SAIT_KONTAKT, SAIT_TEL, SAIT_TEL_DISPLAY, SAIT_TEL_HREF, SAIT_TEL_INTL, SAIT_VIBER } from "./kontakt";

const ROOT = path.resolve(__dirname, "../..");

/** Общият сайт за посетители: номерът идва само от константите, никога твърдо вписан. */
const SAIT = [
  "components/landing/Navbar.tsx",
  "components/landing/Footer.tsx",
  "components/landing/StickyMobileCTA.tsx",
  "components/landing/v2/NavbarV2.tsx",
  "components/landing/v2/FooterV2.tsx",
  "components/landing/v2/ExpertV2.tsx",
  "components/landing/v2/QuickLeadFormV2.tsx",
  "components/landing/v2/RoiCalculatorV2.tsx",
  "components/landing/v2/ConversionFloats.tsx",
  // 24.12.2026: /booking е в components/booking; телефонът е в страницата и във формата.
  "components/booking/BookingStranica.tsx",
  "components/booking/FormaBooking.tsx",
  "components/audit/AuditLanding.tsx",
  "components/pitch/ClosingCTA.tsx",
  // 24.12.2026: чатът е с готови отговори; телефонът е в текстовете им, не в маршрута.
  "lib/chatbot/gotovi/baza.ts",
  "components/seo/ConversionSeoBlock.tsx",
  "components/seo/PillarPage.tsx",
  "app/ai-avtomatizacia-plovdiv/page.tsx",
];

/** ⛔ Партньорските страници: телефонът на сайта никога не стига дотам. */
const PARTNYORSKI = ["app/t", "app/partnyor", "lib/partnyor", "components/partnyor"];

const IVAILO = /877\s?399\s?963/;
const SEZER = /888\s?803\s?176/;

function walk(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx|js|mjs)$/.test(name)) out.push(full);
  }
  return out;
}

describe("телефонът на сайта", () => {
  it("константите са един и същ номер в различните изгледи", () => {
    expect(SAIT_TEL).toBe("+359877399963");
    expect(SAIT_TEL_DISPLAY).toBe("0877 399 963");
    expect(SAIT_TEL_INTL).toBe("+359 877 399 963");
    expect(SAIT_TEL_HREF).toBe("tel:+359877399963");
    expect(SAIT_VIBER).toBe("viber://chat?number=%2B359877399963");
    expect(SAIT_TEL_DISPLAY.replace(/\s/g, "").slice(1)).toBe(SAIT_TEL.slice(4));
    expect(SAIT_TEL_INTL.replace(/\s/g, "")).toBe(SAIT_TEL);
  });

  it("общият сайт ползва константите, без твърдо вписан номер и без номера на Сезер", () => {
    for (const f of SAIT) {
      const src = readFileSync(path.join(ROOT, f), "utf8");
      expect(src, f).not.toMatch(IVAILO);
      expect(src, f).not.toMatch(SEZER);
      expect(src, f).toMatch(/@\/lib\/site\/kontakt/);
    }
  });

  it("/otzivi взима номера от общото меню и футър, без свой вписан номер", () => {
    const src = readFileSync(path.join(ROOT, "app/otzivi/page.tsx"), "utf8");
    expect(src).toMatch(/<NavbarV2 light \/>/);
    expect(src).toMatch(/<FooterV2 light \/>/);
    expect(src).not.toMatch(IVAILO);
    expect(src).not.toMatch(SEZER);
  });

  it("плаващият бутон е Viber, не WhatsApp", () => {
    const src = readFileSync(path.join(ROOT, "components/landing/v2/ConversionFloats.tsx"), "utf8");
    expect(src).toMatch(/SAIT_VIBER/);
    expect(src).not.toMatch(/wa\.me/);
  });

  it("⛔ партньорските страници нямат телефона на сайта", () => {
    const files = PARTNYORSKI.flatMap((d) => walk(path.join(ROOT, d)));
    expect(files.length).toBeGreaterThan(5);
    for (const f of files) {
      const src = readFileSync(f, "utf8");
      expect(src, f).not.toMatch(SEZER);
      expect(src, f).not.toMatch(/@\/lib\/site\/kontakt/);
    }
  });

  it("⛔ /targovci, /en и /ivailo-petev подават номера на Ивайло на общата навигация и футъра", () => {
    for (const f of ["app/targovci/page.tsx", "app/en/page.tsx", "app/ivailo-petev/page.tsx"]) {
      const src = readFileSync(path.join(ROOT, f), "utf8");
      expect(src, f).toMatch(/<NavbarV2 tel=\{IVAILO_KONTAKT\} light( lang="en")? \/>/);
      expect(src, f).toMatch(/<FooterV2 tel=\{IVAILO_KONTAKT\} light( lang="en")? \/>/);
      expect(src, f).not.toMatch(SEZER);
    }
    expect(IVAILO_KONTAKT.href).toBe("tel:+359877399963");
    expect(SAIT_KONTAKT.href).toBe(SAIT_TEL_HREF);
  });

  it("JSON-LD схемата остава с номера от Google Business профила", () => {
    const seo = readFileSync(path.join(ROOT, "lib/seo/site.ts"), "utf8");
    expect(seo).toMatch(IVAILO);
    expect(seo).not.toMatch(SEZER);
  });
});
