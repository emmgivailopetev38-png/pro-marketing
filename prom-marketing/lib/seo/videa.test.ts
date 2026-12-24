import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { VIDEA as PORTFOLIO } from "@/lib/site/portfolio";
import { VIDEA as SISTEMA } from "@/lib/site/uspehi";
import { OTZIVI_VIDEA, NELI_HORA } from "@/lib/site/otzivi-videa";
import { KACHENI, prodaljitelnost, videaOtOtzivi, videaOtPortfolio, videaOtSistemata } from "./videa";

const vsichki = [
  ...videaOtPortfolio(PORTFOLIO),
  ...videaOtSistemata(SISTEMA),
  ...videaOtOtzivi(OTZIVI_VIDEA.map((v) => v.karta)),
];

describe("VideoObject за видеата на сайта", () => {
  it("всяко видео от данните има дата на качване и получава маркиране", () => {
    // Ново видео без ред в KACHENI се изпуска — тук излиза наяве.
    expect(vsichki).toHaveLength(PORTFOLIO.length + SISTEMA.length + OTZIVI_VIDEA.length);
  });

  it("носи задължителните полета, а файловете съществуват", () => {
    for (const v of vsichki) {
      expect(v.name).toBeTruthy();
      expect(v.description).toBeTruthy();
      expect(v.uploadDate).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+\d{2}:\d{2}$/);
      expect(v.duration).toMatch(/^PT(\d+M)?\d+S$/);
      for (const url of [v.contentUrl, v.thumbnailUrl] as string[]) {
        const path = url.replace("https://promarketing.pw", "");
        expect(existsSync(join(process.cwd(), "public", path)), path).toBe(true);
      }
    }
  });

  it("имената не се повтарят", () => {
    const imena = vsichki.map((v) => v.name);
    expect(new Set(imena).size).toBe(imena.length);
  });

  it("всеки ред в KACHENI сочи истински файл", () => {
    for (const path of KACHENI.keys()) expect(existsSync(join(process.cwd(), "public", path)), path).toBe(true);
  });

  it("цитат, който не е в самото видео, не става име на видеото", () => {
    const [v] = videaOtOtzivi([NELI_HORA]);
    expect(v.name).not.toContain(NELI_HORA.quote);
  });

  it("превръща продължителността в ISO 8601", () => {
    expect(prodaljitelnost("1:15")).toBe("PT1M15S");
    expect(prodaljitelnost("0:09")).toBe("PT9S");
  });
});
