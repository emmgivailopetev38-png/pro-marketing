import { describe, expect, it } from "vitest";
import { BAZA } from "../baza";
import { ASPEKTI_BRANSHOVE } from "./aspekti-branshove";
import { PO_CHAS } from "./tekstove";
import { proveriTekst } from "./zakoni";
import { umen } from "./index";
import { ZNANIYA } from "./znaniya";

/* Един факт се казва еднакво навсякъде (крайната проверка от 27.12.2026). */

const kletka = (tema: string, a: keyof (typeof ZNANIYA.aspekti)[string]): string => ZNANIYA.aspekti[tema]?.[a]?.otgovor ?? "";
const baza = (kluch: string) => BAZA.namereniya.find((n) => n.kluch === kluch)!;

describe("текстовете не си противоречат", () => {
  it("чатбот, който чете наличности: един срок по двата пътя", () => {
    for (const t of [kletka("magazin", "srok"), kletka("chat-agent", "srok")]) expect(t).toContain("3 до 5 седмици");
    expect(kletka("magazin", "srok")).not.toContain("2 до 4 седмици");
  });

  it("6 до 10 седмици са за CRM, а не за CRM с гласов агент", () => {
    expect(baza("srok").otgovor).toMatch(/собствен CRM с AI 6 до 10 седмици/);
    expect(baza("srok").otgovor).not.toMatch(/свързан с гласов|имейл последователност/);
  });

  it("камерите: клипът се праща, затова не обещаваме, че записът не излиза от обекта", () => {
    expect(kletka("kameri", "kak")).toMatch(/Viber/);
    expect(kletka("kameri", "kak")).not.toMatch(/не напуска/);
  });

  it("на място идваме само в Пловдив и наблизо", () => {
    for (const a of ["srok", "integracii"] as const) expect(kletka("kameri", a)).not.toMatch(/на място/);
    for (const t of [baza("telefon").otgovor, baza("firma").otgovor, PO_CHAS.kontakt.v, PO_CHAS.kontakt.izvan]) expect(t).toContain("в Пловдив, там и наблизо идваме на място, а с останалите работим онлайн");
  });

  it("не обещаваме, че ще вдигнем, нито бърз резултат", () => {
    expect(PO_CHAS.kontakt.v).not.toMatch(/вдигаме/);
    expect(baza("skapo").otgovor).not.toMatch(/резултат/);
  });

  it("цената на рекламите започва с цената на нашата работа", () => {
    expect(kletka("reklami", "cena")).toMatch(/^Цената за нашата работа/);
  });

  it("цената по браншове не завършва с едно и също изречение", () => {
    const krai = Object.values(ASPEKTI_BRANSHOVE).flatMap((k) => (k.cena ? [k.cena.otgovor.split(/(?<=\.)\s/).at(-1)] : []));
    expect(new Set(krai).size).toBe(krai.length);
  });

  it("сменените текстове в базата минават законите", () => {
    for (const k of ["srok", "telefon", "firma", "imam-chas", "skapo", "chatgpt-sam", "gotov-bot"]) {
      const n = baza(k);
      for (const t of [n.otgovor, ...(n.otgovorPak ? [n.otgovorPak] : [])]) expect(proveriTekst(t, { kluch: k }), t).toEqual([]);
    }
  });
});

it("„откажете ми часа“ е за записания час, а не отказ и не ново записване", () => {
  // в таблиците на базата не влиза: там „откажете“ минава за тръгване (otdrapva.ts), а законът го решава преди него
  for (const tekst of ["откажете ми часа", "искам да откажа консултацията"])
    expect(umen.reshi({ tekst }).pokazano, tekst).toMatchObject({ namerenie: "imam-chas", pat: "yadro" });
});
