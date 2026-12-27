// @vitest-environment node
import { describe, expect, it } from "vitest";
import { nameriDopalnenie, tochnoDopalnenie } from "./dopalnenia";
import type { Dopalnenie } from "./tipove";

const d = (id: string, vapros: string, ...oshte: string[]): Dopalnenie => ({ id, vapros, oshte, otgovor: `отговор ${id}` });

const DOP: Dopalnenie[] = [
  d("reklama", "може ли да рекламирам с моя линк във фейсбук", "платена реклама в instagram"),
  d("otstapka", "колко получава клиентът отстъпка"),
  d("chuzhbina", "мога ли да намирам фирми в Германия", "клиенти от чужбина"),
  d("pensioner", "пенсионер съм, може ли да участвам", "пенсионерка съм"),
  d("nomer", "сменям си телефонния номер, какво става с профила", ""),
  d("zapis", "мога ли да получа записа от срещата с клиента"),
  d("bez-firma", "може ли клиент без регистрирана фирма"),
  d("reviut", "може ли да ми платите в Revolut"),
];

describe("намира същия въпрос, казан другояче", () => {
  it.each([
    ["мога ли да пускам платена реклама с линка", "reklama"],
    ["moje li da reklamiram s linka vav facebook", "reklama"],
    ["искам да пусна реклама в instagram", "reklama"],
    ["колко отстъпка получава клиентът", "otstapka"],
    ["може ли фирми от Германия", "chuzhbina"],
    ["имам клиенти в чужбина", "chuzhbina"],
    ["аз съм пенсионерка", "pensioner"],
    ["Пенсионер съм, може ли да участвам?", "pensioner"],
    ["смених си номера на телефона", "nomer"],
    ["давате ли записа от срещата", "zapis"],
    ["клиентът е без регистрирана фирма", "bez-firma"],
    ["плащате ли в revolut", "reviut"],
  ])("„%s“ → %s", (x, id) => expect(nameriDopalnenie(x, DOP)?.id).toBe(id));
});

describe("не намира, когато не е същото", () => {
  it.each([
    "колко получавам",
    "колко получавам от клиент",
    "къде ми е линкът",
    "как работи линкът",
    "мога ли да участвам",
    "кога е срещата с клиента",
    "клиент с регистрирана фирма",
    "как да си направя профил",
    "сменям си паролата",
    "дай ми пост за фейсбук",
    "колко клиенти от Германия имате",
    "кога ми плащате",
    "фирма",
    "реклама",
    "",
    "и да ли на",
    "вчера говорих с един собственик на сервиз и той каза, че ще помисли за цената, после ме попита за реклама и за още сто неща, а накрая ми поиска линка",
  ])("„%s“", (x) => expect(nameriDopalnenie(x, DOP)).toBeNull());

  it("обърнатият въпрос е друг въпрос", () => {
    const l = [d("a", "работи ли линкът във фейсбук")];
    expect(nameriDopalnenie("не работи линкът във фейсбук", l)).toBeNull();
    expect(nameriDopalnenie("линкът работи ли във фейсбук", l)?.id).toBe("a");
  });
});

it("печели най-близкият, а при равенство по-горният", () => {
  const l = [d("a", "реклама с линка във фейсбук и тикток"), d("b", "реклама с линка"), d("c", "реклама с линка")];
  expect(nameriDopalnenie("реклама с линка", l)?.id).toBe("b");
  expect(nameriDopalnenie("каквото и да е", [])).toBeNull();
});

describe("различната дума прави друг въпрос", () => {
  it.each([
    ["може ли да намирам фирми в Румъния", "може ли да намирам фирми в Гърция"],
    ["взимам ли 15 процента от сделката", "взимам ли 20 процента от сделката"],
    ["мога ли да доведа 5 фирми наведнъж", "мога ли да доведа 8 фирми наведнъж"],
    ["връщате ли парите при отказ", "вземате ли парите при отказ"],
  ])("„%s“ не е „%s“", (a, b) => {
    expect(nameriDopalnenie(a, [d("x", b)])).toBeNull();
    expect(nameriDopalnenie(b, [d("x", b)])?.id).toBe("x");
  });
});

it("дословното се познава на всяка азбука, приблизителното не", () => {
  expect(tochnoDopalnenie("Мога ли да намирам фирми в Германия?", DOP)?.id).toBe("chuzhbina");
  expect(tochnoDopalnenie("moga li da namiram firmi v germaniya", DOP)?.id).toBe("chuzhbina");
  expect(tochnoDopalnenie("може ли фирми от Германия", DOP)).toBeNull();
  expect(tochnoDopalnenie("", [d("x", "")])).toBeNull();
});
