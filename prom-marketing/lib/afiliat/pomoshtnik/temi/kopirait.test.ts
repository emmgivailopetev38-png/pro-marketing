// @vitest-environment node
import { describe, expect, it } from "vitest";
import { AKO_KAZHE } from "@/lib/afiliat/skript-chat";
import { GOST, NACHALO, pomoshtnik, type Kontekst } from "../index";
import { RAZGOVOR_CHAT } from "./razgovor-chat";

/* Отговорите на хората и въпросите на партньорката от чата (30.12.2026), дума по дума, и съседите им. */
const VLYAZAL: Kontekst = { ...GOST, vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", linkPrezentacia: "https://promarketing.pw/r/primer" };
const pitai = (tekst: string, k = VLYAZAL) => pomoshtnik.otgovori({ tekst }, NACHALO, k);

const POZNAVA: Record<string, string[]> = {
  "kp-za-kakvo": ["Здравейте. Консултация за какво?", "Здравейте, във връзка с какво ми пишете", "Ме питат консултация за какво", "пита за какво става въпрос", "за какво ми пишете", "пита за какво е консултацията", "какво да им кажа като питат за какво", "konsultaciq za kakvo", "pitat me za kakvo stava vapros", "za kakvo mi pishete"],
  "kp-plashtam-na-ai": ["Да плащам на ИИ да комуникира с клиентите ми?", "да плащам на AI да говори с клиентите ми", "защо да плащам на AI", "да плаща на изкуствен интелект", "da plashtam na ai da govori s klientite mi", "zashto da plashtam na ai"],
  "kp-kakvo-se-iska": ["Благодаря ви, а какво се изисква от моята страна?", "какво се изисква от мен", "какво трябва да направя аз", "пита какво се изисква", "какво трябва да направи той", "kakvo se iziskva ot moqta strana", "kakvo se iziskva ot men"],
  "kp-pismeno": ["Нямам възможност да говоря, ако може да се пише", "може ли писмено", "не може да говори", "иска само по чат", "клиентът предпочита да си пишем", "nqmam vazmojnost da govorq", "moje li pismeno"],
  "kp-po-kasno": ["По-късно ще ви пиша", "ще ви пиша по-късно", "по-късно ще пиша", "каза че ще пише по-късно", "po-kasno shte vi pisha", "shte vi pisha po-kasno"],
  "kp-sam-s-chatgpt": ["Аз имам платени версии на AI", "И ние работим с Claude", "вече ползвам AI", "и ние работим с Gemini", "каза че вече ползва AI", "veche polzvam ai", "nie rabotim s claude"],
  "vazrazhenia-chat": ["първи отговори в чата", "какво отговарят хората в чата", "отговори в чата", "още отговори в чата", "kakvo otgovaryat horata v chata", "otgovori v chata"],
  "kak-pisha-yasno": ["Виж не им е ясно", "как да пиша по-добро съобщение", "как да напиша първо съобщение", "съвети за писане", "kak da napisha saobshtenie", "po-dobro saobshtenie"],
  "bransh-stroitelstvo": ["Прати ми сега за строителство"],
};
const SASEDI: [string, string][] = [
  ["какво да му кажа с две думи", "prosto-obyasnenie"],
  ["как да го обясня просто", "prosto-obyasnenie"],
  ["Какво да им кажа", "kak-zapochvam"],
  ["как да започна разговора", "kak-zapochvam"],
  ["скрипт за чат", "skript-chat"],
  ["ти какъв си им", "kp-ti-koi-si"],
  ["колко време ще му отнеме", "kp-kolko-ot-vremeto"],
  ["какво се иска от клиента", "kp-kolko-ot-vremeto"],
  ["каза, че ще помисли", "kp-shte-pomisli"],
  ["каза по-късно", "kp-shte-pomisli"],
  ["каза, че няма време", "kp-nyama-vreme"],
  ["сега не може да говори", "kp-nyama-vreme"],
  ["първи въпрос до фирма", "sa-vapros"],
  ["не ми отговарят на съобщенията", "sa-napomnyane"],
  ["дай ми съобщение", "saobshtenia"],
  ["клиентът пита за цената какво да му кажа", "klient-pita-cena"],
  ["ще замени ли хората", "kp-zamenya-hora"],
  ["само по чат става ли", "samo-pisane"],
  ["chatgpt ли ползвате", "na-koi-ai"],
];

describe("първите отговори в чата", () => {
  it.each(Object.entries(POZNAVA).flatMap(([kl, l]) => l.map((x) => [x, kl] as const)))("„%s“ → %s", (x, kl) => {
    expect(pitai(x).tema).toBe(kl);
    expect(pitai(x, GOST).tema).toBe(kl);
  });
  it.each(SASEDI)("„%s“ остава %s", (x, kl) => expect(pitai(x).tema).toBe(kl));
  it("пита как работи: остава си „Как работи“", () => expect(pomoshtnik.temaPoKluch("kp-kak-raboti")!.etiket && pitai(pomoshtnik.temaPoKluch("kp-kak-raboti")!.etiket).tema).toBe("kp-kak-raboti"));
  it("всяка тема има поне 6 изречения", () => {
    for (const x of RAZGOVOR_CHAT) expect(POZNAVA[x.kluch]?.length ?? 0, x.kluch).toBeGreaterThanOrEqual(6);
  });
  it("дават одобрените думи и съвета от „Скрипт за чат“", () => {
    for (const [id, kl] of [["za-kakvo", "kp-za-kakvo"], ["plashtam-na-ai", "kp-plashtam-na-ai"], ["kakvo-se-iska", "kp-kakvo-se-iska"], ["pismeno", "kp-pismeno"], ["po-kasno", "kp-po-kasno"]]) {
      const x = AKO_KAZHE.find((y) => y.id === id)!;
      const { blokove } = pitai(POZNAVA[kl][0]);
      expect(blokove.flatMap((b) => (b.vid === "gotov" ? [b.tekst] : [])), id).toEqual([x.vie, x.ti]);
      expect(JSON.stringify(blokove), id).toContain(JSON.stringify(x.ukazanie).slice(1, -1));
    }
  });
  it("на „работим с Claude“ отговорът казва AI, а на „ползвам ChatGPT“ казва ChatGPT", () => {
    const gotov = (x: string) => JSON.stringify(pitai(x).blokove);
    expect(gotov("И ние работим с Claude")).toContain("AI отговаря, когато му пишете.");
    expect(gotov("И ние работим с Claude")).not.toContain("ChatGPT");
    expect(gotov("Аз имам платени версии на AI")).not.toContain("ChatGPT");
    expect(gotov("и аз ползвам чатгпт")).toContain("ChatGPT отговаря, когато му пишете.");
  });
  it("от „Клиентът възразява“ се стига до всичките", () => {
    const kam = (kl: string) => pomoshtnik.temaPoKluch(kl)!.otgovor(VLYAZAL, NACHALO, "").butoni.map((b) => b.kam);
    const vsichki = [...kam("vazrazhenia"), ...pomoshtnik.temaPoKluch("vazrazhenia")!.otgovorPak!(VLYAZAL, NACHALO, "").butoni.map((b) => b.kam)];
    expect(vsichki).toContain("vazrazhenia-chat");
    expect(kam("vazrazhenia-chat")).toEqual(expect.arrayContaining(["kp-za-kakvo", "kp-plashtam-na-ai", "kp-kakvo-se-iska", "kp-pismeno", "kp-po-kasno", "kp-sam-s-chatgpt"]));
  });
});
