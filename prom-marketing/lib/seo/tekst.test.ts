import { describe, expect, it } from "vitest";
import { bezVrazki, broiDumi, parcheta, tekstNaBlok, vatreshniVrazki } from "./tekst";

describe("текст с връзки", () => {
  it("текст без връзки остава едно парче", () => {
    expect(parcheta("Обикновен текст.")).toEqual([{ t: "Обикновен текст." }]);
  });

  it("разбива вътрешна и външна връзка", () => {
    expect(
      parcheta("Виж [AI чатбота](/ai-chatbot) и [регламента](https://eur-lex.europa.eu/x) тук."),
    ).toEqual([
      { t: "Виж " },
      { t: "AI чатбота", href: "/ai-chatbot" },
      { t: " и " },
      { t: "регламента", href: "https://eur-lex.europa.eu/x" },
      { t: " тук." },
    ]);
  });

  it("не пипа квадратни скоби, които не са връзка", () => {
    expect(parcheta("Цена [ориентир] (300 €)")).toEqual([{ t: "Цена [ориентир] (300 €)" }]);
    expect(parcheta("[текст](javascript:alert(1))")).toEqual([{ t: "[текст](javascript:alert(1))" }]);
    expect(parcheta("[текст](http://nesigurno.example)")).toEqual([{ t: "[текст](http://nesigurno.example)" }]);
  });

  it("bezVrazki оставя само анкора", () => {
    expect(bezVrazki("Виж [AI чатбота](/ai-chatbot) тук.")).toBe("Виж AI чатбота тук.");
    // два пъти подред, за да хване забравен lastIndex при регекс с флаг g
    expect(bezVrazki("[а](/a) и [б](/b)")).toBe("а и б");
    expect(bezVrazki("[а](/a) и [б](/b)")).toBe("а и б");
  });

  it("vatreshniVrazki връща само пътищата от сайта", () => {
    expect(vatreshniVrazki("[а](/ai-crm) [б](https://example.com) [в](/rakovodstva/x)")).toEqual([
      "/ai-crm",
      "/rakovodstva/x",
    ]);
  });

  it("брои думите без синтаксиса на връзките и през всички видове блокове", () => {
    expect(tekstNaBlok({ type: "p", text: "Едно [две три](/x) четири" })).toBe("Едно две три четири");
    expect(
      broiDumi([
        {
          blocks: [
            { type: "p", text: "Едно [две три](/x) четири" },
            { type: "ul", items: ["пет", "шест [седем](/y)"] },
            { type: "table", head: ["осем"], rows: [["девет", "десет"]] },
          ],
        },
      ]),
    ).toBe(10);
  });
});
