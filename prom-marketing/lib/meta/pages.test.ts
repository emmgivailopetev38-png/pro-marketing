import { describe, expect, it } from "vitest";
import { IVAILO_PAGE_ID, PRO_MARKETING_PAGE_ID, isNashaStranica, stranicaZaToken } from "./pages";

describe("с токена на коя страница се чете лийдът", () => {
  it("наша страница — със своя токен (иначе Meta: „(#10) … insufficient privileges on the page“)", () => {
    expect(stranicaZaToken(IVAILO_PAGE_ID, PRO_MARKETING_PAGE_ID)).toBe(IVAILO_PAGE_ID);
    expect(stranicaZaToken(PRO_MARKETING_PAGE_ID, PRO_MARKETING_PAGE_ID)).toBe(PRO_MARKETING_PAGE_ID);
    expect(stranicaZaToken(` ${IVAILO_PAGE_ID} `, PRO_MARKETING_PAGE_ID)).toBe(IVAILO_PAGE_ID);
  });

  it("непозната или липсваща — по стария път, с основната", () => {
    expect(stranicaZaToken("106532484251875", PRO_MARKETING_PAGE_ID)).toBe(PRO_MARKETING_PAGE_ID);
    expect(stranicaZaToken(null, PRO_MARKETING_PAGE_ID)).toBe(PRO_MARKETING_PAGE_ID);
    expect(stranicaZaToken("", PRO_MARKETING_PAGE_ID)).toBe(PRO_MARKETING_PAGE_ID);
  });

  it("основната от env е наша, дори да не е в списъка", () => {
    expect(stranicaZaToken("123456789", "123456789")).toBe("123456789");
  });

  it("нашите са двете", () => {
    expect(isNashaStranica(PRO_MARKETING_PAGE_ID)).toBe(true);
    expect(isNashaStranica(IVAILO_PAGE_ID)).toBe(true);
    expect(isNashaStranica("106532484251875")).toBe(false);
    expect(isNashaStranica(undefined)).toBe(false);
  });
});
