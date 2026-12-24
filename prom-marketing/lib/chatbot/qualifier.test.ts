import { describe, expect, it } from "vitest";
import { extractIdentity, qualifyTurn } from "./qualifier";

const ocenka = (message: string, visitor?: { name?: string; email?: string; phone?: string }) =>
  qualifyTurn({ scope: "site_chatbot", message, userTurns: 1, visitor });

describe("точките за намерение на кирилица", () => {
  it.each([
    ["Колко струва?", 25],
    ["Каква е цената?", 25],
    ["Искам среща", 30],
    ["Запишете ме за консултация", 30],
    ["Кога може да говорим", 30],
    ["Правите ли автоматизации?", 20],
    ["Рекламите ми не вървят", 15],
    ["Имам фирма за климатици", 10],
    ["имам CRM", 20],
  ])("„%s“ → %i", (tekst, tochki) => {
    expect(ocenka(tekst).score).toBe(tochki);
  });

  it("няколко намерения се събират", () => {
    const r = ocenka("Колко струва гласов агент за моята фирма?");
    expect(r.score).toBe(55);
    expect(r.reasons).toEqual(["запитване за цена", "интерес към CRM/автоматизация", "бизнес контекст"]);
  });

  it.each(["В центъра сме", "Когато стане", "Колкото повече", "Нямам нищо срещу това", "Здравей", "безценно"])(
    "„%s“ не носи точки",
    (tekst) => expect(ocenka(tekst).score).toBe(0)
  );
});

describe("кога е квалифициран", () => {
  it("цена + имейл в текста стига", () => {
    const r = ocenka("Колко струва? ivan@firma.bg", { email: "ivan@firma.bg" });
    expect(r.score).toBe(75);
    expect(r.qualified).toBe(true);
  });
  it("без имейл не е, колкото и точки да има", () => {
    expect(ocenka("Искам среща, колко струва автоматизация за фирма", { name: "Иван", phone: "0888123456" }).qualified).toBe(false);
  });
});

it("extractIdentity вади телефон и имейл от текста", () => {
  expect(extractIdentity("звънни на 0888 123 456 или Ivan@Firma.bg")).toEqual({ email: "ivan@firma.bg", phone: "0888123456" });
});
