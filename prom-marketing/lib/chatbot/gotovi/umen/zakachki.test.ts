import { describe, expect, it } from "vitest";
import { stariTablici } from "../stari-tablici";
import { KLUCH_NERAZBRAN } from "../tipove";
import { ZAKACHKI, zakachka } from "./zakachki";
import { proveriTekst } from "./zakoni";

describe("zakachka", () => {
  it.each([
    "разкажи виц", "кажи виц", "ей, кажи ми един виц де", "kaji vic", "знаеш ли виц", "какво е времето", "какво е времето в русе", "какво е времето в София утре", "утре вали ли",
    "колко е часът", "kolko e chasa", "коя дата е днес", "хаха", "хахахаха", "haha", "хехе", "ахаха", "lol", "на колко години си", "обичаш ли бира", "обичаш ли ме", "обичам те",
    "а кой ще спечели мача", "кой спечели мача", "колко е 5 по 7", "2+2", "изпей ми песен", "напиши ми стихотворение", "скучно ми е", "тест", "проба", "весела коледа",
    "честита нова година", "аааа", "ъъъ", "хм",
  ])("„%s“ → готов ред", (tekst) => expect(zakachka(tekst, ZAKACHKI)).toEqual(expect.any(String)));

  it.each([
    "какво е времето за изработка", "колко време отнема", "колко е цената", "колко е", "часът за консултация", "искам час", "виц за сайта ми", "хаха тъпак", "тестов период",
    "искам тест", "обичаш ли да ми звъниш", "кой печели от това", "напиши ми пост", "напиши ми оферта", "весела фирма", "спрете", "не", "да", "", "???", "0888 123 456", "24/7",
  ])("„%s“ → null", (tekst) => expect(zakachka(tekst, ZAKACHKI)).toBeNull());

  it("не взима нито едно старо изречение с отговор", () => {
    const s = stariTablici();
    const hvanati = [...s.ochakvano.filter(([, k]) => !k.includes(KLUCH_NERAZBRAN)), ...s.neE, ...s.vsePak].map(([t]) => t).filter((t) => zakachka(t, ZAKACHKI) !== null);
    expect(hvanati).toEqual([]);
  });

  it.each(ZAKACHKI.map((z) => [z.otgovor]))("минава законите: %s", (otgovor) => {
    expect(proveriTekst(otgovor)).toEqual([]);
    expect(otgovor.length).toBeLessThanOrEqual(170);
  });

  it("без знания няма закачки", () => expect(zakachka("хаха", [])).toBeNull());
});
