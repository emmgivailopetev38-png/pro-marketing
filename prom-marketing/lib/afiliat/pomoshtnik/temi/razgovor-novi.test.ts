// @vitest-environment node
import { describe, expect, it } from "vitest";
import { GOST, NACHALO, pomoshtnik, type Otgovor } from "../index";
import { RAZGOVOR_NOVI } from "./razgovor-novi";

const tema = (tekst: string) => pomoshtnik.otgovori({ tekst }, NACHALO, GOST).tema;

const POZNAVA: Record<string, string[]> = {
  "kp-ti-koi-si": ["ти какъв си им", "пита ме дали работя там", "служител ли си на фирмата", "ти от Pro Marketing ли си", "работиш ли там", "ti kakav si im", "пита ме какъв съм им", "служитъл ли си", "пита дали съм служител при вас"],
  "kp-prati-informacia": ["каза прати ми информация на имейл", "изпратете ми нещо да го разгледам", "прати ми повече информация", "иска да му пратя подробности писмено", "каза пратете ми цената по съобщение", "изпратете информация на имейл", "kaza prati mi informaciq", "каза прати ми информацъя"],
  "kp-sam-s-chatgpt": ["ще си го направя сам с ChatGPT", "защо да плащам, като има безплатен ChatGPT", "и аз ползвам чатгпт", "има го безплатно в интернет", "прави си го сам с чатгпт", "защо да плащам като има chatgpt безплатно", "shte si go napravq sam s chatgpt", "казва че си ползва чат гпт", "може сам да си го направи с ChatGPT", "ше си го напрая сам с чатгпт"],
  "prosto-obyasnenie": ["какво да му кажа с две думи", "обясни ми с прости думи какво продавате", "как да го обясня на собственик за 10 секунди", "какво правите накратко", "как да го кажа просто", "kakvo da mu kaja s dve dumi", "кажи ми го с едно изречение", "какво да му кажа с две думи"],
  "kp-ne-me-interesuva": ["какво да отговоря, като каже не ме интересува", "каза, че няма интерес", "отряза ме веднага", "не иска да слуша", "kaza ne me interesuva", "клиентът каза че не го интересува", "не се интересува", "каза че не го интирисува", "а ако настоявам"],
  "kp-otkade-nomera": ["откъде имате номера ми", "пита ме откъде му взех телефона", "кой ви даде имейла ми", "ядоса се, че му пиша", "това законно ли е да ми пишете", "откъде ми взе телефона", "otkade imate nomera mi", "откъде имате нумера ми"],
  "kp-ai-i-dannite": ["AI ще се учи ли от данните на клиента", "ще попаднат ли данните му в ChatGPT", "OpenAI ще ги вижда ли", "ще отидат ли данните в Америка", "ai shte se uchi li ot dannite mu", "ще се учи ли от даните му"],
  "klient-se-strahuva": ["не вярва на изкуствения интелект", "каза, че AI е глупост", "това са измислици", "не иска роботи във фирмата", "ne vqrva na izkustveniq intelekt", "каза че не вярва в AI"],
};

const NE_E: [string, string[]][] = [
  ["kp-ti-koi-si", ["ти AI ли си", "кой си ти", "служител ли съм", "а ти какво печелиш от това"]],
  ["kp-prati-informacia", ["каза прати ми оферта", "дай ми съобщение", "как работи програмата"]],
  ["kp-sam-s-chatgpt", ["chatgpt ли ползвате", "клиентът пита какво е chatgpt", "трябва ли да си плаща chatgpt отделно", "chatgpt ли си"]],
  ["prosto-obyasnenie", ["какво продавате", "как работи програмата накратко"]],
  ["kp-ai-i-dannite", ["къде стоят данните", "какво става с данните ми", "на кой AI работи", "пита за GDPR"]],
  ["kp-ne-me-interesuva", ["настоявам да получа парите си", "мога ли да запиша човек без интерес", "каза че няма време", "каза че не му трябва"]],
  ["kp-otkade-nomera", ["откъде да взема номера на фирми", "давате ли контакти на фирми", "дай ми номера на ивайло"]],
];

const tekstNa = (otg: Otgovor): string => otg.blokove.map((b) => ("tekst" in b ? b.tekst : "redove" in b ? b.redove.map(String).join("\n") : "")).join("\n");

describe("новите въпроси на собственика", () => {
  it.each(Object.entries(POZNAVA).flatMap(([kluch, z]) => z.map((x) => [x, kluch])))("„%s“ → %s", (tekst, kluch) => {
    expect(tema(tekst)).toBe(kluch);
  });

  it.each(NE_E.flatMap(([kluch, z]) => z.map((x) => [x, kluch])))("„%s“ не е %s", (tekst, kluch) => {
    expect(tema(tekst)).not.toBe(kluch);
  });

  it("всяка тема има поне 6 изречения", () => {
    for (const x of RAZGOVOR_NOVI) expect(POZNAVA[x.kluch]?.length ?? 0, x.kluch).toBeGreaterThanOrEqual(6);
  });

  it("браншът влиза в простото обяснение", () => {
    const s = { ...NACHALO, bransh: "avtoservizi" };
    expect(tekstNa(pomoshtnik.otgovori({ kam: "prosto-obyasnenie" }, s, GOST))).toContain("AI вдига телефона, записва часа");
  });
});
