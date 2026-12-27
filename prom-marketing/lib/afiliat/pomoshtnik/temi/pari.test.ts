// @vitest-environment node
import { describe, expect, it } from "vitest";
import { FIRMA_DANNI } from "@/lib/firma/danni";
import { USLOVIA } from "@/lib/afiliat/tekstove";
import { evro, komisiona, MIN_CENA } from "@/lib/site/targovci";
import { GOST, KLUCH_NESIGUREN, NACHALO, pomoshtnik } from "../index";
import { PARI } from "./pari";
import { DO_KOGA } from "./pari-obshto";
import { BEZ_CHISLA, chete, HORA, proveriOtgovor, sChisla, temaNa, VLYAZAL } from "./programa-proverka";

const POZNAVA: Record<string, string[]> = {
  "kolko-poluchavam": [
    "Колко получавам от сделка?", "колко процента взимам", "kolko procenta vzimam", "колко ми е комисионната", "пари колко", "пари?", "и от кога става 12 процента", "имате ли таван на парите", "колко взимам", "kolko pari shte poluchavam za edin klient",
    "от всяка сделка ли получавам или само от първата", "каква е комисионата", "кво взимам от това", "колко плащате", "от петата сделка колко става", "колко получавм", "какъв процент давате", "12% ot koga",
  ],
  "varhu-kakvo": ["Върху каква сума се смята?", "процентът с ддс ли е", "procenta s dds li e", "от каква сума ми е процентът", "как се смята комисионната", "с или без ДДС", "от печалбата или от цялата сума", "вурху какво взимам процент"],
  mesechno: [
    "Получавам ли нещо всеки месец?", "има ли пари от поддръжката", "а от месечната такса взимам ли", "kolko vzimam ot abonamenta", "от маркетинга с AI колко ми идва на месец", "докога тече месечната комисионна", "от AI плана имам ли процент", "и после всеки месец кво", "месечно колко", "месечното спира ли след 90 дни", "докога получавам месечното", "след година взимам ли още",
    "ако клиентът спре да плаща поддръжката спират ли и моите", "еднократно ли е или всеки месец", "poluchavam li mesechno", "месечна комисиона има ли",
  ],
  "kolko-moga": ["колко мога да изкарам", "колко ще изкарвам на месец горе долу", "kolko moga da izkaram", "колко изкарват другите", "реално ли е да се печели", "струва ли си", "каква печалба мога да имам", "мога ли да изкрвам добре от това", "колко се изкарва"],
  smetachka: [
    "Сметни ми комисионната", "10 % от 3900", "10% ot 3900", "ако затворя 3 сделки по 2500", "ako zatvorq 3 sdelki po 2500", "колко е 12 процента от 5000", "кво ми се пада ако клиентът вземе пакета за 3900", "ако продам за 5 хил", "ако затворя 5 клиента", "сделка за 1000 евро колко ми носи",
    "5 клиента", "3900", "сметни колко взимам от 4500", "изчисли ми 3 сделки", "колко взимам за 5 клиента", "колко получавам при сделка за 3900", "smetni mi 10 ot 6000", "ако затворя две сделки",
  ],
  "kolko-stavat-klienti": ["колко от записаните стават клиенти", "какъв ви е close rate", "kolko stavat klienti", "от 10 души колко купуват", "какъв процент се затварят", "какъв е шансът да се затвори", "каква е успеваемостта", "конверсиа"],
  "povtorna-pokupka": ["клиентът купи още нещо", "ако клиентът купи пак взимам ли", "klienta kupi oshte neshto", "ако после поръча още един сайт", "взимам ли от втора поръчка", "същият клиент пак поръчва", "повторна пукупка", "ако вземе още една система"],
  "koga-plashtate": [
    "Кога ми плащате?", "пари кога", "koga shte si vzema parite", "клиентът плати вчера кога идват моите", "пише за изплащане 250 евро кога ще дойдат", "защо още не са ми платили", "сделката е затворена а нищо не виждам", "кога получавам парите", "до кое число плащате", "кога превждате", "koga mi plashtate", "къде са ми парите",
    "веднага ли плащате",
  ],
  "kak-plashtate": ["как ми превеждате комисионната", "по банка ли плащате или в брой", "kak mi plashtate", "може ли по Revolut", "нямам фирма как ще ми платите", "трябва ли да имам фирма", "като физическо лице може ли", "на ръка ли давате парите", "как се изплшаща", "в кеш може ли"],
  "na-chasti-vrashtane": ["ако клиентът плати на две части аз кога взимам", "ako klienta si vurne parite kvo stava", "клиентът плати половината, кога взимам", "ако си върне парите връщам ли комисионната", "клиентът още не е платил", "плаща на 2 части а аз", "връщам ли парите ако се откаже", "ако клиента си врне парите", "клиентът не доплати"],
  "bankova-smetka": ["Как да ви дам банковата си сметка?", "къде да напиша iban", "na koq smetka shte prevedete", "къде пиша сметката си", "искате ли ми номер на карта", "да ви пратя ли сметката ми", "банкова смeтка", "може ли на сметка на жена ми"],
  danaci: ["ами данъците и осигуровките кой ги плаща", "трябва ли да се декларира", "danaci plashtam li", "колко ми остава чисто", "удръжки има ли", "плащам ли осигуровки", "данаци", "това нето или бруто е"],
  "faktura-firma": ["мога ли да издам фактура", "имам фирма как става", "moga li da izdam faktura", "на чие име да е фактурата", "фактура с ДДС ли да е", "имам ЕООД", "фирмата ми е чужда фирма", "самоосигуряващ се съм", "как да ви издам фактора"],
  "moite-pari": ["колко имам да получа", "къде виждам колко имам за изплащане", "kolko imam da polucha", "моите пари", "какъв ми е балансът", "колко съм изкарала досега", "колко ми дължите", "какво значи сумата се уточнява", "колко съм спечлил", "на колко процента съм"],
  "koga-parva-sdelka": ["колко бързо ще имам първа сделка", "kolko burzo shte imam purva sdelka", "за колко време се затваря сделка", "колко минава от записа до парите", "след колко време има резултат", "кога ще имам първата сделка", "колко брзо се затваря сделка"],
  "greshna-suma": ["сумата ми е грешна", "sumata mi e greshna", "не съм съгласен с комисионната", "защо ми пише по-малко", "сделката беше по-голяма", "комисионната не е вярна", "сумата ми е грешнa", "сметката ми не излзиа"],
  "dogovor-klient-otkaz": ["клиентът иска да се откаже от договора", "klientut iska da se otkaje ot dogovora", "клиентът иска да смени пакета", "какво става, ако спре по средата", "клиентът иска друг пакет", "иска да прекрати договора", "иска да смени пакта"],
  "spravka-godina": ["искам справка за годината колко съм взел", "за счетоводителя ми трябва документ", "служебна бележка за доход давате ли", "къде виждам всички преводи", "spravka za godinata", "видя справка за комисионните"],
};

/** Въпросите от разговорите на 27.12.2026. */
const OT_RAZGOVORITE: [string, string][] = [
  ["колко ще взема ако се съгласи", "kolko-poluchavam"], ["ако стане колко ми се пада", "kolko-poluchavam"], ["а аз колко", "kolko-poluchavam"],
  ["a za 5", "smetachka"], ["по 2000", "smetachka"], ["a ako sa 6", "smetachka"], ["от 5000 колко", "smetachka"], ["а за 3 такива", "smetachka"], ["защо 12", "smetachka"], ["колко прави за година", "mesechno"],
  ["трябва ли ми фактура", "kak-plashtate"], ["как да ги взема", "kak-plashtate"], ["как си ги взимам", "kak-plashtate"], ["колко имам общо", "moite-pari"], ["колко имам до сега", "moite-pari"],
  ["клиентът вече плати вчера", "koga-plashtate"], ["клиентът плати миналата седмица кога ми идват", "koga-plashtate"],
  ["ако той се откаже по средата", "dogovor-klient-otkaz"], ["ами ако размисли след като плати", "dogovor-klient-otkaz"],
];

const NE_E: [string, string][] = [
  ["колко струва", "kolko-poluchavam"], ["колко струва пакетът", "kolko-poluchavam"], ["колко струва на мен да участвам", "kolko-poluchavam"], ["колко на месец плаща клиентът", "mesechno"], ["колко ще плаща всеки месец", "mesechno"],
  ["кога плаща клиентът", "koga-plashtate"], ["кога ще му звъннете", "koga-plashtate"], ["плаща ли се на части", "na-chasti-vrashtane"], ["клиентът иска 20 процента отстъпка", "kolko-poluchavam"], ["клиентът иска 20 процента отстъпка", "smetachka"], ["може ли за 1000 евро", "smetachka"],
  ["от 5-ата сделка ли става 12 %", "smetachka"], ["90 дни ли е", "smetachka"], ["имам 2 клиента как да ги запиша", "smetachka"], ["клиентът пита за фактура", "faktura-firma"], ["договор с клиента", "danaci"], ["връщате ли парите на клиента", "na-chasti-vrashtane"], ["клиентът пита за гаранция", "koga-plashtate"],
  ["колко време отнема да се направи", "kolko-stavat-klienti"], ["колко време клиентът е мой", "kolko-stavat-klienti"], ["какво става след като запиша клиент", "koga-plashtate"], ["няма пари сега", "kolko-poluchavam"], ["кога е срещата на клиента ми", "koga-plashtate"],
  ["клиентът се отказа", "dogovor-klient-otkaz"], ["искам да се откажа", "dogovor-klient-otkaz"], ["колко време отнема внедряването", "koga-parva-sdelka"], ["кога ще ми платите", "koga-parva-sdelka"], ["колко имам да получа", "greshna-suma"],
];

describe("парите се познават", () => {
  it.each(Object.entries(POZNAVA).flatMap(([kluch, l]) => l.map((x) => [x, kluch] as const)))("„%s“ → %s", (x, kluch) => {
    expect(temaNa(x)).toBe(kluch);
    expect(temaNa(x, VLYAZAL)).toBe(kluch);
  });
  it.each(OT_RAZGOVORITE)("от разговорите: „%s“ → %s", (x, kluch) => {
    expect(temaNa(x)).toBe(kluch);
    expect(temaNa(x, VLYAZAL)).toBe(kluch);
  });
  it.each(["той колко ще плати", "тя колко ще плати"])("„%s“ е за клиента, а не за комисионната", (x) => expect(temaNa(x)).toBe("klient-pita-cena"));
  it.each(PARI.map((x) => [x.etiket, x.kluch] as const))("етикетът „%s“ води до %s", (x, kluch) => expect(temaNa(x)).toBe(kluch));
  it("всяка тема има поне 6 изречения", () => {
    for (const x of PARI) expect(POZNAVA[x.kluch]?.length ?? 0, x.kluch).toBeGreaterThanOrEqual(6);
  });
  it.each(NE_E)("„%s“ не е %s", (x, kluch) => {
    const r = pomoshtnik.otgovori({ tekst: x }, NACHALO, GOST);
    expect(r.tema).not.toBe(kluch);
    if (r.tema === KLUCH_NESIGUREN) expect(r.butoni[0].kam).not.toBe(kluch);
  });
});

describe("отговорите за парите", () => {
  it.each(HORA)("%s", (_ime, k) => {
    for (const x of PARI) {
      expect(x.etiket.length, x.kluch).toBeLessThanOrEqual(30);
      proveriOtgovor(x, x.otgovor(k, NACHALO, ""));
      if (x.otgovorPak) proveriOtgovor(x, x.otgovorPak(k, NACHALO, ""));
    }
  });

  const smetni = (vapros: string, k = GOST) => pomoshtnik.temaPoKluch("smetachka")!.otgovor(k, NACHALO, vapros);
  it.each([
    ["10 % от 3900", evro(390)],
    ["3 сделки по 2500", evro(750)],
    ["5 клиента", evro(1300)],
    ["ако продам за 5 хил", evro(500)],
    ["12 процента от 5000", evro(600)],
    ["2500 или 3900", evro(390)],
    ["10 % от поддръжката, 50 евро на месец", evro(5)],
  ])("сметачката: „%s“ → %s", (vapros, suma) => {
    const otg = smetni(vapros);
    proveriOtgovor(pomoshtnik.temaPoKluch("smetachka")!, otg);
    expect(chete(otg)).toContain(suma);
    expect(chete(otg)).toContain("Сумите са без ДДС.");
  });
  it("под минимума казва, че не продаваме, и смята от минимума", () => {
    const tekst = chete(smetni("сделка за 1000 евро"));
    expect(tekst).toContain(`Под ${evro(MIN_CENA)} не продаваме`);
    expect(tekst).toContain(evro(komisiona(MIN_CENA)));
    expect(tekst).not.toContain(evro(100));
  });
  it("брои след вече затворените сделки на човека", () => {
    const tekst = chete(smetni("2 сделки по 2500", sChisla({ zatvoreni: 3 })));
    expect(tekst).toContain(evro(550));
    expect(tekst).toContain("след твоите 3 затворени сделки.");
  });
  it("една затворена сделка е в единствено число", () => expect(chete(smetni("2 сделки по 2500", sChisla({ zatvoreni: 1 })))).toContain("след твоята 1 затворена сделка."));
  it("левовете се превръщат в евро, преди да се смята", () => {
    const tekst = chete(smetni("10 % от 5000 лева"));
    expect(tekst).toContain(`Цените ни са в евро. ${evro(5000).replace("€", "лв.")} са ${evro(2556.46)} и от тях твоите 10 % са ${evro(255.65)}.`);
    expect(tekst).not.toContain(evro(500));
    // 4 000 лв. са под минимума от 2 500 €
    expect(chete(smetni("сделка за 4000 лв"))).toContain(`Под ${evro(MIN_CENA)} не продаваме`);
    expect(chete(smetni("3 сделки по 6000 лв"))).toContain(evro(3 * komisiona(3067.75)));
    expect(chete(smetni("10 % от поддръжка 100 лв на месец"))).toContain(evro(5.11));
  });
  it("левове и евро в един въпрос: пита за едното", () => {
    expect(chete(smetni("5000 лева или 3000 евро"))).toBe("Напиши ми сумата само в евро и ще я сметна.");
    expect(chete(smetni("5000 лева колко е в евро"))).toContain(evro(255.65));
  });
  it("фактурата носи данните на фирмата и се издава след потвърдена сума", () => {
    const tekst = chete(pomoshtnik.temaPoKluch("faktura-firma")!.otgovor(GOST, NACHALO, ""));
    expect(tekst).toContain(FIRMA_DANNI.eik);
    expect(tekst).toContain(FIRMA_DANNI.dds);
    expect(tekst).toContain("след като Ивайло потвърди сумата");
  });
  it("месечното от таксата се вижда и с числа", () => expect(chete(pomoshtnik.temaPoKluch("kolko-poluchavam")!.otgovor(VLYAZAL, NACHALO, ""))).toContain(evro(180)));
  it("друг процент: казва кой е по условията", () => expect(chete(smetni("15 процента от 3900"))).toContain("Условията са еднакви за всички: 10 %"));

  it("продълженията на сметката", () => {
    expect(chete(smetni("a za 5"))).toContain(evro(1300));
    expect(chete(smetni("от 5000 колко"))).toContain(evro(500));
    expect(chete(smetni("по 2000"))).toContain(`Под ${evro(MIN_CENA)} не продаваме`);
    expect(chete(smetni("защо 12"))).toContain("Първите 4 си остават на 10 %");
    expect(chete(smetni("защо 12"))).not.toContain("12 сделки");
  });
  it("месечното за година е само сметка при условие", () => {
    const x = pomoshtnik.temaPoKluch("mesechno")!;
    const r = x.otgovor(VLYAZAL, NACHALO, "колко прави за година");
    proveriOtgovor(x, r);
    expect(chete(r)).toContain(`${evro(5)} на месец стават ${evro(60)}. Спре ли по-рано, спира и твоето.`);
    expect(chete(x.otgovor(VLYAZAL, NACHALO, ""))).not.toContain(evro(60));
  });
  it("срокът за превода е дума по дума от условията", () => {
    expect(USLOVIA.map((x) => x.t.toLowerCase()).join(" ")).toContain(DO_KOGA);
  });
  it("вторият отговор на същия въпрос е друг и минава правилата", () => {
    for (const [, k] of HORA)
      for (const x of PARI.filter((y) => y.otgovorPak)) {
        proveriOtgovor(x, x.otgovorPak!(k, NACHALO, ""));
        expect(chete(x.otgovorPak!(k, NACHALO, "")), x.kluch).not.toBe(chete(x.otgovor(k, NACHALO, "")));
      }
  });

  const moite = (k = GOST) => chete(pomoshtnik.temaPoKluch("moite-pari")!.otgovor(k, NACHALO, ""));
  it("моите пари: числата са от профила", () => {
    expect(moite(VLYAZAL)).toContain("Имаш 250 € за изплащане.");
    expect(moite(VLYAZAL)).toContain("Още 3 сделки на 10 %, после ставаш на 12 %.");
    expect(moite(sChisla({ zatvoreni: 1, nachisleno: 0, zaIzplashtane: 0 }))).toContain("Или сумата се уточнява, или сделката е затворена след 90-те дни");
    expect(moite(sChisla({ zatvoreni: 0, nachisleno: 0, zaIzplashtane: 0 }))).toContain("Още няма начислена");
    expect(moite(BEZ_CHISLA)).toContain("Начало");
    expect(moite()).toContain("профил");
  });
});
