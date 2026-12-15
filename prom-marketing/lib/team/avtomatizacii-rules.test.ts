import { describe, expect, it } from "vitest";
import { bezopasenLink, broiNeshta, filtrirai, normalizirai } from "./avtomatizacii-rules";
import { GRUPI, type Grupa } from "./avtomatizacii-danni";

const G: Grupa[] = [
  {
    emoji: "📞",
    zaglavie: "Обаждания",
    opisanie: "Отговор до минути",
    neshta: [
      { ime: "Гласов агент", zaKogo: "Зъболекари", bolka: "Изпуснати обаждания", kakvoPravi: "Вдига и записва час", primer: "Клиника в Русе", nivo: "Ниво 2" },
      { ime: "SMS след обаждане", zaKogo: "Сервизи", bolka: "Забравят", kakvoPravi: "Праща SMS", primer: "Автосервиз" },
    ],
  },
  { emoji: "📅", zaglavie: "Срещи", opisanie: "Напомняния", neshta: [{ ime: "Напомняне", zaKogo: "Всички", bolka: "Неявили се", kakvoPravi: "Праща напомняне", primer: "CRM" }] },
];

describe("„Какво автоматизираме“ — търсачката", () => {
  it("празна заявка → всичко", () => {
    expect(broiNeshta(filtrirai(G, "  "))).toBe(3);
  });
  it("търси без значение от главни букви, във всички полета, вкл. групата и нивото", () => {
    expect(filtrirai(G, "ЗЪБОЛЕКАРИ").map((g) => g.neshta.map((a) => a.ime))).toEqual([["Гласов агент"]]);
    expect(broiNeshta(filtrirai(G, "обаждания"))).toBe(2);
    expect(broiNeshta(filtrirai(G, "ниво 2"))).toBe(1);
  });
  it("всички думи трябва да ги има; празните групи отпадат", () => {
    expect(filtrirai(G, "сервизи sms").map((g) => g.zaglavie)).toEqual(["Обаждания"]);
    expect(filtrirai(G, "няма такова")).toEqual([]);
  });
  it("normalizirai маха ударенията и излишните интервали", () => {
    expect(normalizirai("  Зъ̀бо   ЛЕКАР ")).toBe("зъбо лекар");
  });
  it("линкът към демото е само http(s)", () => {
    expect(bezopasenLink("https://promarketing.pw/demo/x")).toBe("https://promarketing.pw/demo/x");
    expect(bezopasenLink("/demo/firma")).toBe("/demo/firma");
    expect(bezopasenLink("/demo/zayavki/primer")).toBe("/demo/zayavki/primer");
    expect(bezopasenLink("https://evil.com/demo/x")).toBeNull();
    expect(bezopasenLink("//evil.com/demo/x")).toBeNull();
    expect(bezopasenLink("/ekip/ceni")).toBeNull();
    expect(bezopasenLink("javascript:alert(1)")).toBeNull();
    expect(bezopasenLink(undefined)).toBeNull();
  });
  it("данните спазват схемата: всяка група има поне едно нещо с попълнени задължителни полета", () => {
    for (const g of GRUPI) {
      expect(g.neshta.length).toBeGreaterThan(0);
      for (const a of g.neshta) for (const k of ["ime", "zaKogo", "bolka", "kakvoPravi", "primer"] as const) expect(a[k].trim()).not.toBe("");
    }
  });
});
