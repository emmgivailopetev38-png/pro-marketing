// @vitest-environment node
import { describe, expect, it } from "vitest";
import { evro, komisiona, KOMISIONA_POVISHENA, MIN_CENA, START, USLUGI } from "@/lib/site/targovci";
import { GOST, NACHALO, pomoshtnik, type Blok, type Kontekst } from "../index";
import { AI_PLAN, USLUGI_TEMI } from "./uslugi";

const VLYAZAL: Kontekst = {
  vlyazal: true,
  ime: "Мария",
  imeCyalo: "Мария Примерова",
  grad: "Пловдив",
  linkSreshta: "https://promarketing.pw/r/primer",
  linkNachalo: "https://promarketing.pw/r/primer2",
  chisla: { klienti: 2, vPregovori: 1, zatvoreni: 0, procent: 10, nachisleno: 0, izplateno: 0, zaIzplashtane: 0, posledni: [], linkove: 1, klikove: 3 },
};
const BEZ_CHISLA: Kontekst = { ...VLYAZAL, chisla: null };
const S_12: Kontekst = { ...VLYAZAL, chisla: { ...VLYAZAL.chisla!, zatvoreni: 4, procent: 12 } };

const POZNAVA: Record<string, string[]> = {
  "kakvo-prodavame": ["Какво точно продавате?", "какви услуги имате", "kakvo prodavate", "uslugi", "какво получава клиентът", "правите ли AI", "какво предлагте вие", "кво правите вие"],
  ceni: ["Колко струва на клиента?", "каква е цената", "колко е пакетът", "kolko struva", "цена?", "cenata s dds li e", "колко сртува", "сайт колко струва", "минимална цена"],
  "paket-start": ["кво е стартовият пакет", "startov paket", "какво влиза в пакета", "стартвия пакет", "AI автоматизация на бизнеса", "какво включва пакетът", "пакет автоматизация"],
  "paket-marketing": ["Какво значи маркетинг с AI", "marketing s ai", "маркетнг с AI", "водите ли социалните мрежи", "правите ли постове", "ai маркетинг", "такса за маркетинга"],
  poddrazhka: ["колко е поддръжката", "kolko e poddrajkata", "има ли подръжка", "месечна поддръжка", "какво плаща после", "поддръжката на месец", "месечни разходи"],
  "ai-plan": ["AI планът колко е", "ai plan", "плаща ли за chatgpt", "абонамент за chatgpt", "колко струва chatgpt", "абонамнт за claude", "такса към платформата"],
  "test-period": ["Колко трае тестовият период?", "testov period", "има ли пробен период", "тествия период", "може ли да пробва безплатно", "безплатен тест", "колко дни е тестът"],
  garancia: ["Имате ли гаранция?", "garanciq", "каква гаранция има", "какво гарнтирате", "ако не му хареса", "връщате ли парите", "ако не проработи системата", "какво гарантирате"],
  "srok-vnedryavane": ["за колко време става", "za kolko vreme stava", "колко време отнема да се направи", "кога ще е готово", "колко време отнма", "какъв е срокът", "колко бързо става"],
  "plashtane-klient": ["Как плаща клиентът?", "plashta li se na chasti", "плаща ли се на части", "може ли на вноски", "плаща ли се на чсти", "с карта ли се плаща", "колко се плаща предварително"],
  "sait-prilozhenie": ["правите ли сайтове", "pravite li saitove", "изработка на сайт", "клиентът иска сайт", "правите ли приложения", "правите ли мобилни прилжения", "софтуер по поръчка"],
  akademia: ["Академията какво е", "akademiq", "обучения правите ли", "курс по AI имате ли", "за хора без фирма имате ли нещо", "менторство", "иска да се научи на AI"],
  kompyutar: ["Какъв компютър трябва?", "kakav kompyutar", "трябва ли нов компютър", "какъв лаптоп да вземе", "windows трябва ли", "какъв компютар му трябва", "колко рам"],
  onlain: ["Става ли онлайн?", "onlain li e", "клиентът е от друг град", "ще дойдете ли на място", "среща на живо може ли", "може ли дистанцонно", "как става инсталацията"],
  "ima-sistema": ["ползват микроинвест", "вече ползва система", "да сменя ли системата му", "polzva druga programa", "ползва друг CRM", "вече ползват ситема", "има складова програма"],
  "na-koi-ai": ["На кой AI работи?", "na koi ai", "chatgpt ли ползвате", "claude или chatgpt", "кой изкуствен интелкт ползвате", "какъв AI е това", "кой модел ползвате"],
  petevai: ["petevai.com какво е", "petevai", "мога ли да продам само гласов агент", "предлагам отделно", "отделна услуга може ли", "отделни услги", "само чатбот може ли"],
  "koi-paket": ["кой пакет да предложа", "koi paket da predloja", "каква е разликата между двата пакета", "автоматизация или маркетинг", "на кого кое да кажа", "да предлагам ли и двете", "кой пакт да му предложа"],
  "dogovor-klient": ["какво пише в договора", "може ли примерен договор", "клиентът иска да види договора предварително", "иска договор за конфиденциалност", "kakvo pishe v dogovora", "образец на договора", "какво пише в догвора"],
  rechnik: ["Какво е лийд?", "kakvo e crm", "какво значи CRM", "какво означава гласов агент", "какво е чатбот", "какво е автомтизация", "какво е демо", "какво е консултация", "какво е AI план", "какво значи поддръжка", "какво е AI агент"],
};

/** Близко звучащото, което е за друга тема. */
const NE_E: [string, string][] = [
  ["колко взимам", "ceni"],
  ["колко ми е комисионната", "ceni"],
  ["клиентът пита колко струва", "ceni"],
  ["мога ли сам да определя цената", "ceni"],
  ["кога ми плащате", "plashtane-klient"],
  ["клиентът плати половината, аз кога взимам", "plashtane-klient"],
  ["колко време е мой клиентът", "srok-vnedryavane"],
  ["кога ще му звъннете", "srok-vnedryavane"],
  ["от AI плана имам ли процент", "ai-plan"],
  ["колко взимам от поддръжката", "poddrazhka"],
  ["от маркетинга с AI колко ми идва на месец", "paket-marketing"],
  ["ти AI ли си", "na-koi-ai"],
  ["chatgpt ли си", "na-koi-ai"],
  ["как работи програмата", "kakvo-prodavame"],
  ["онлайн магазин", "onlain"],
  ["искам да си направя собствен сайт", "sait-prilozhenie"],
  ["какво значи дубликат", "rechnik"],
  ["какво да правя днес", "kakvo-prodavame"],
  ["кво ми се пада ако клиентът вземе пакета за 3900", "paket-start"],
  ["дай ми пост за автосервизи", "kakvo-prodavame"],
];

const pitai = (tekst: string, k = GOST) => pomoshtnik.otgovori({ tekst }, NACHALO, k);
const REDOVE = Object.entries(POZNAVA).flatMap(([kluch, l]) => l.map((x) => [x, kluch] as const));
const tekstNa = (b: Blok[]) => b.flatMap((x) => (x.vid === "tekst" || x.vid === "gotov" ? [x.tekst] : x.vid === "spisak" ? x.redove : x.vid === "chisla" ? x.redove.map((r) => `${r.etiket}: ${r.stoinost}`) : [])).join("\n");

describe("услугите се познават", () => {
  it.each(REDOVE)("„%s“ → %s", (x, kluch) => {
    expect(pitai(x).tema).toBe(kluch);
    expect(pitai(x, VLYAZAL).tema).toBe(kluch);
  });
  it.each(USLUGI_TEMI.map((x) => [x.etiket, x.kluch] as const))("етикетът „%s“ води до %s", (x, kluch) => expect(pitai(x).tema).toBe(kluch));
  it.each(NE_E)("„%s“ не е %s", (x, kluch) => expect(pitai(x).tema).not.toBe(kluch));
  it("всяка тема има поне 6 изречения", () => {
    for (const x of USLUGI_TEMI) expect(POZNAVA[x.kluch]?.length ?? 0, x.kluch).toBeGreaterThanOrEqual(6);
  });
});

describe("отговорите", () => {
  const vsichki = USLUGI_TEMI.flatMap((x) => [GOST, BEZ_CHISLA, VLYAZAL, S_12].map((k) => ({ x, k, otg: x.otgovor(k, NACHALO, "") })));
  it("блок, бутони, етикети, език", () => {
    for (const { x, otg } of vsichki) {
      expect(x.etiket.length, x.kluch).toBeLessThanOrEqual(30);
      expect(otg.blokove.some((b) => b.vid === "tekst"), x.kluch).toBe(true);
      expect(otg.butoni.length, x.kluch).toBeGreaterThanOrEqual(2);
      expect(otg.butoni.length, x.kluch).toBeLessThanOrEqual(6);
      expect(otg.butoni.filter((b) => b.glaven).length, x.kluch).toBeLessThanOrEqual(1);
      for (const b of otg.butoni) {
        expect(b.tekst.length, b.tekst).toBeLessThanOrEqual(30);
        if (b.kam) expect(pomoshtnik.temaPoKluch(b.kam), `${x.kluch} → ${b.kam}`).toBeDefined();
      }
      expect(tekstNa(otg.blokove), x.kluch).not.toMatch(/[—–]|Petev\.ai|да се чуем ли|с Ивайло|undefined|null|NaN/i);
    }
  });
  it("цените и процентите идват от константите", () => {
    const zaTema = (kluch: string, k: Kontekst) => tekstNa(pomoshtnik.temaPoKluch(kluch)!.otgovor(k, NACHALO, "").blokove);
    for (const kluch of ["ceni", "paket-start", "paket-marketing"]) {
      expect(zaTema(kluch, GOST), kluch).toContain(evro(MIN_CENA));
      expect(zaTema(kluch, GOST), kluch).toContain(evro(komisiona(MIN_CENA)));
      expect(zaTema(kluch, S_12), kluch).toContain(evro(komisiona(MIN_CENA, KOMISIONA_POVISHENA)));
    }
  });
  it("ценоразписът показва и процента след прага, но само на човек на 10 %", () => {
    const ceni = (k: Kontekst) => tekstNa(pomoshtnik.temaPoKluch("ceni")!.otgovor(k, NACHALO, "").blokove);
    for (const s of [2500, 3900]) expect(ceni(VLYAZAL)).toContain(`от 5-ата сделка ${evro(komisiona(s, KOMISIONA_POVISHENA))}`);
    expect(ceni(S_12)).not.toContain("5-ата");
    expect(tekstNa(pomoshtnik.temaPoKluch("paket-marketing")!.otgovor(VLYAZAL, NACHALO, "").blokove)).toMatch(/по-голяма фирма: 3[\s\u00a0\u202f]?900 €/);
  });
  it("„ваучер“: още нямаме, казва се направо", () => {
    for (const x of ["обучения с ваучер", "vaucher"]) expect(tekstNa(pitai(x).blokove), x).toMatch(/^Обучения с ваучер още нямаме/);
    expect(tekstNa(pitai("имате ли обучения по AI").blokove)).not.toMatch(/ваучер/);
  });
  it("AI планът е същият като в пакетите", () => {
    const [ot, doo] = AI_PLAN.match(/\d+/g)!;
    for (const u of USLUGI.filter((x) => x.sledTova)) expect(u.sledTova).toContain(`${ot}–${doo} €`);
    expect(START.srok).toBe("2 месеца");
  });
  it("тестовият период е без число и без обещание за пари", () => {
    const t = tekstNa(pomoshtnik.temaPoKluch("test-period")!.otgovor(VLYAZAL, NACHALO, "").blokove);
    expect(t).not.toMatch(/\d/);
  });
  it("„да пробвам пак с него“ не е тестовият период, „ако се откаже“ не е обещание за връщане", () => {
    expect(pitai("да пробвам пак с него").tema).not.toBe("test-period");
    for (const x of ["ако клиентът се откаже по средата", "ако размисли след месец"]) expect(pitai(x).tema, x).not.toBe("garancia");
  });
  it("речникът отговаря само за думата от въпроса", () => {
    expect(tekstNa(pitai("какво е CRM").blokove)).toMatch(/^CRM: /);
    expect(tekstNa(pitai("kakvo e liid").blokove)).toMatch(/^Лийд: /);
    expect(tekstNa(pitai("какво означава гласов агент").blokove)).toMatch(/^Гласов агент: /);
    expect(tekstNa(pomoshtnik.temaPoKluch("rechnik")!.otgovor(GOST, NACHALO, "").blokove)).toContain("Консултация: ");
  });
});
