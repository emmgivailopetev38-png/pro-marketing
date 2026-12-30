// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GOST, KLUCH_NESIGUREN, NACHALO, pomoshtnik } from "../index";
import { PROGRAMA } from "./programa";
import { GRESHKI, poznayGreshka } from "./programa-greshki";
import { chete, HORA, NOV, proveriOtgovor, temaNa, VLYAZAL } from "./programa-proverka";

const POZNAVA: Record<string, string[]> = {
  "kak-raboti": ["Как работи програмата?", "как става цялата работа", "обясни ми какво трябва да правя", "kak raboti tova", "кви са стъпките", "как работи", "искам да разбера как ще става всичко", "какви са условията", "как рабти програмата"],
  "parvi-stapki": ["нов съм откъде да почна", "ами значи регистрирах се и сега какво правя", "от къде да започна", "ot kude da zapochna", "как да започна", "първи стъпки", "какво да правя", "с какво да започна", "първи стапки", "направих си профил и сега"],
  registracia: ["Как да си направя профил?", "иска ли се имейл при регистрация", "kak da se registriram", "искам да се включа", "направи ми профил", "как да стана партньор", "какво трябва за регистрация", "чака ли се одобрение", "регистрациа", "искам да участвам"],
  "vhod-parola": ["не мога да вляза", "забравих си паролата", "zabravih si parolata", "парола", "кво да правя че не ми приема паролата", "пише грешен телефон или парола", "как се сменя паролата", "ne moga da vleza v profila", "забравена прола", "не ме пуска да вляза", "вход"],
  "smyana-danni": ["Как да си сменя данните в профила?", "сменете ми името", "smenih si telefona", "искам да сменя имейла", "имам нов номер", "грешно ми е името, как да поправя името", "сменям си града", "как да смня данните си"],
  "spryan-profil": ["профилът ми е спрян защо", "профила ми е блокиран", "profila mi e sprqn", "защо съм спрян", "може ли да ме блокирате", "за какво блокирате", "спряхте ми профила", "профилът ми е блокран"],
  taksi: ["има ли такса", "ima li taksa", "плащам ли нещо за да участвам", "колко струва на мен да участвам", "безплатно ли е", "какъв е минимумът, има ли минимум", "трябва ли да вложа пари", "има ли ангажименти", "тряба ли да плащам нещо"],
  otkazvane: ["Искам да спра", "как да се откажа", "изтрийте ми профила", "spri me", "не искам повече да участвам", "ako spra gubq li parite", "махнете ми данните", "мога ли да спра когато искам", "откажете ме от програмата", "изтрийте ми профла"],
  "sled-zapisa": ["като намеря клиент и го пратя какво се случва", "какво става след като запиша клиент", "kakvo stava sled kato go zapisha", "записах го, какво става с него", "вие ли затваряте сделката", "записах го и сега какво", "кой го поема после", "какво става след запса"],
  "koga-zvanite": ["кога ще му звъннете", "kога ще се обадите на клиента", "koga shte mu zvunnete", "след колко време се обаждате", "кой ще му се обади", "обадете се на клиента", "звъннете му на човека", "веднага ли му звъните", "кога звъните на клинта"],
  "kade-rabotite": ["В кои градове работите?", "за Варна търсите ли дистрибутори за AI услугите", "rabotite li v plovdiv", "търсите ли хора за моя град", "мога ли да доведа клиент от чужбина", "аз съм от Бургас", "имате ли офис", "работите ли в малки градве", "цяла България ли покривате"],
  izvestia: ["ще получа ли известие", "как ще разбера че е станало", "shte me izvestite li", "ще ми пишете ли като има нещо ново", "пращате ли известия", "сменя ли се статусът сам", "известиа", "ще ме уведомите ли"],
  obikolka: ["какво има в профила", "kakvo ima v profila", "разведи ме", "какви раздели има", "за какво е всяко от менюто", "не се ориентирам", "покажи ми профила", "какво има в прфила"],
  "greshki-ekran": [
    "излиза ми грешка", "izliza mi greshka", "пише че телефонът не изглежда верен", "регистрацията не минава пише че вече има профил с този телефон", "твърде много опити", "входът ти е изтекъл", "пише нещо не мина опитай пак след малко", "дава ми грешка", "не мога да се регистрирам", "записът не мина", "пише това е твоят телефон",
    "излиза ми грешк", "Вече го записа. Виж го в „Моите клиенти“.", "Телефонът не изглежда верен. Напиши го като 0888 123 456.", "пише: Телефонът не изглежда верен. Напиши го като 0888 123 456", "Днес стигна 30 записа. Продължи утре.", "снимката не се качва",
  ],
  obuchenie: ["ще ме обучите ли", "има ли обучение за партньорите", "shte mi pomagate li", "ще имаме ли общи срещи", "имате ли наръчник", "каква подкрепа имам", "оперативки ще има ли", "има ли обученее за мен"],
  "dogovor-partnyor": ["Подписваме ли договор?", "граждански договор ли е", "dogovor ima li", "кога се подписва договорът", "аз съм на трудов договор на друго място проблем ли е", "става ли като допълнителна работа", "без трудов договор ли е", "работя на друго място", "подписвме ли договор", "договор с вас"],
  zaplata: ["има ли заплата", "ima li zaplata", "Колко е заплатата?", "фиксирано заплащане има ли", "само на процент ли е", "плащате ли на час", "заплта дават ли"],
  "nyamam-opit": ["нямам опит", "nqmam opit", "трябва ли да разбирам от AI", "никога не съм продавала", "какво трябва да знам", "всеки ли може да участва", "не ме бива в продажбите", "нямам опитт"],
  "darzhaven-sluzhitel": ["военен съм не мога да имам доходи с договори как тогава", "държавен служител съм мога ли", "darjaven slujitel sam", "полицай съм", "работя в общината", "не мога да имам странични доходи", "държавн служител", "учителка съм може ли"],
  "pensioner-maichinstvo": ["пенсионер съм може ли", "pensioner sam", "в майчинство съм", "на борсата съм", "безработна съм", "студент съм мога ли", "пенсионр съм", "получавам обезщетение"],
  "pod-18": ["на 17 съм мога ли", "под 18 години съм", "pod 18 moje li", "каква е минималната възраст", "ученик съм", "непълнолетен съм", "непалнолетен", "от колко години може"],
  "dvama-edin-profil": ["може ли двама с един профил", "dvama s edin profil", "искам втори профил", "ще работим двама с жена ми", "може ли общ профил", "заедно с приятел искаме да делим комисионната", "двма с един профил"],
  "dokument-partnyor": ["имате ли документ че съм партньор", "dokument che sam partnyor", "искат ми пълномощно", "как да докажа че съм от вас", "сертификат давате ли", "имам ли служебна карта", "удостоверениe", "дайте ми документ че работя с вас"],
  "stara-obyava": ["в обявата пишеше друго", "v obqvata pishe 150 evro", "обявата актуална ли е", "видях ви обявата в olx", "пишеше че е 1500 а тук е друго", "сменихте ли процента", "по обявата съм", "от абявата в олх"],
  "izmama-li-e": ["това измама ли е", "tova izmama li e", "това пирамида ли е", "защо да ви вярвам", "какво ми гарантира, че ще си взема парите", "безопасно ли е", "истинска ли е фирмата", "пирамда ли е това"],
  "kolko-vreme-na-den": ["колко време отнема на ден", "kolko vreme otnema na den", "по колко часа трябва да работя", "става ли с час на ден", "може ли само вечер или в събота", "има ли работно време", "колко чса на ден"],
  "kakvo-sled-sdelkata": ["клиентът подписа, какво правя аз", "klientut podpisa kakvo pravq az", "затвориха сделката, а сега", "клиентът плати, какво следва за мен", "имам първа сделка, как да намеря втори клиент", "трябва ли още нещо от мен", "клиентът подпса договора"],
  "uspeh-parva-sedmica": ["какво е успех първата седмица", "kakvo e uspeh purvata sedmica", "как да разбера дали се справям добре", "какво да съм направил до неделя", "нормално ли е още да нямам нищо", "колко е добре като за начало", "първата седмца какво е добре"],
  pauza: ["искам да спра за малко", "iskam da spra za malko", "ще почивам един месец", "отивам в отпуск, губя ли клиентите си", "може ли да си направя пауза", "ще ми изтрият ли профила, ако не влизам", "отивам в отпск"],
  "kakvo-se-vizhda": ["другите партньори виждат ли клиентите ми", "drugite partnyori vijdat li klientite mi", "вижда ли клиентът името ми", "разбира ли, че линкът е мой", "екипът казва ли му, че е от мен", "мога ли да съм анонимен", "може ли анонмно"],
  "napomni-mi": ["напомни ми да му пиша", "napomni mi da mu pisha", "каза да му звънна след месец", "каза после, как да не го забравя", "може ли да ми сложиш напомняне", "къде да си запиша кога да му пиша", "напмни ми утре"],
  "prilozhenie-telefon": ["има ли приложение за телефона", "ima li prilozhenie", "как да си сложа иконка на телефона", "нямам компютър, само телефон", "мога ли всичко от телефона", "откъде се сваля", "има ли прилжение"],
  preprodazhba: ["имам агенция за сайтове и искам да ви препродавам", "може ли под моя марка", "имам уеб студио искам да съм подизпълнител", "мога ли аз да фактурирам на клиента", "iskam da vi preprodavam", "ние сме агенция може ли да работим заедно"],
};

/** Въпросите от разговорите на 27.12.2026: разширените теми и границите им. */
const OT_RAZGOVORITE: [string, string][] = [
  ["за какво става дума", "kak-raboti"], ["ще ми кажеш ли за програмата", "kak-raboti"], ["как точно става", "kak-raboti"], ["видях обява, че плащате на хора да ви водят клиенти. вярно ли е?", "kak-raboti"], ["видях ви обявата, там пишеше друго", "stara-obyava"],
  ["как се записвам", "registracia"], ["къде се записвам", "registracia"], ["аз как да се запиша", "registracia"], ["не ми праща кода", "registracia"], ["чакам смс", "registracia"], ["трябва ли да потвърдя имейла", "registracia"], ["не ми дойде съобщение за потвърждение", "registracia"],
  ["работите ли по празниците", "koga-zvanite"], ["отговаряте ли в неделя", "koga-zvanite"], ["записах го в петък вечер кога ще му звъннете", "koga-zvanite"], ["ще му звъннете ли в събота", "koga-zvanite"], ["кой ще му се обади", "koga-zvanite"],
  ["живея в Германия мога ли да участвам", "kade-rabotite"], ["аз съм в Англия става ли", "kade-rabotite"], ["от чужбина мога ли да търся клиенти", "kade-rabotite"], ["немска сметка става ли", "kade-rabotite"],
  ["ако се откажа губя ли клиентите", "otkazvane"], ["какво става с клиентите ми ако спра", "otkazvane"], ["ще ми платите ли ако изляза", "otkazvane"], ["ако спра месечната комисионна продължава ли", "otkazvane"],
  ["аз не разбирам от компютри", "nyamam-opit"],
];

const NE_E: [string, string][] = [
  ["как работи AI агентът", "kak-raboti"], ["как работи линкът", "kak-raboti"], ["не ми работи линкът", "greshki-ekran"], ["клиентът се отказа", "otkazvane"], ["каза че се отказва", "otkazvane"], ["кога ще ми платите", "koga-zvanite"], ["никой не му се е обадил", "koga-zvanite"], ["трябва ли да звъня", "koga-zvanite"], ["обадете ми се", "koga-zvanite"],
  ["колко струва на клиента", "taksi"], ["а от месечната такса взимам ли", "taksi"], ["консултацията безплатна ли е", "taksi"], ["клиентът пита за договор", "dogovor-partnyor"], ["договор с клиента", "dogovor-partnyor"], ["къде да търся клиенти в моя град", "kade-rabotite"], ["може ли само аз в моя град", "kade-rabotite"],
  ["колко време отнема да се направи", "sled-zapisa"], ["как да запиша клиента", "registracia"], ["как да запиша час на клиента", "registracia"], ["смени телефона на клиента", "smyana-danni"], ["какво предлагате като обучение на клиента", "obuchenie"], ["клиентът има служители на заплата", "zaplata"], ["клиентът ми е пенсионер", "pensioner-maichinstvo"],
  ["искам да запиша клиент", "registracia"], ["да пусна ли обява", "stara-obyava"], ["какво да правя ако клиентът не вдига", "parvi-stapki"], ["ще ме блокират ли във фейсбук", "spryan-profil"], ["говори ли агентът на английски", "kade-rabotite"],
  ["клиентът мисли че е измама", "izmama-li-e"], ["колко време отнема внедряването", "kolko-vreme-na-den"], ["колко съобщения на ден", "kolko-vreme-na-den"], ["как да запиша втори клиент", "kakvo-sled-sdelkata"], ["искам да спра", "pauza"], ["да му напомня", "napomni-mi"], ["клиентът пита има ли приложение", "prilozhenie-telefon"], ["правите ли приложения", "prilozhenie-telefon"], ["какво става с данните ми", "kakvo-se-vizhda"],
];

describe("програмата се познава", () => {
  it("„за какво става въпрос“: гостът пита за програмата, а партньорът носи отговора на човека (30.12.2026)", () => {
    expect(temaNa("за какво става въпрос")).toBe("kak-raboti");
    expect(temaNa("за какво става въпрос", VLYAZAL)).toBe("kp-za-kakvo");
  });
  it.each(Object.entries(POZNAVA).flatMap(([kluch, l]) => l.map((x) => [x, kluch] as const)))("„%s“ → %s", (x, kluch) => {
    expect(temaNa(x)).toBe(kluch);
    expect(temaNa(x, VLYAZAL)).toBe(kluch);
  });
  it.each(OT_RAZGOVORITE)("от разговорите: „%s“ → %s", (x, kluch) => {
    expect(temaNa(x)).toBe(kluch);
    expect(temaNa(x, VLYAZAL)).toBe(kluch);
  });
  it.each(PROGRAMA.map((x) => [x.etiket, x.kluch] as const))("етикетът „%s“ води до %s", (x, kluch) => expect(temaNa(x)).toBe(kluch));
  it("всяка тема има поне 6 изречения", () => {
    for (const x of PROGRAMA) expect(POZNAVA[x.kluch]?.length ?? 0, x.kluch).toBeGreaterThanOrEqual(6);
  });
  it.each(NE_E)("„%s“ не е %s", (x, kluch) => {
    const r = pomoshtnik.otgovori({ tekst: x }, NACHALO, GOST);
    expect(r.tema).not.toBe(kluch);
    if (r.tema === KLUCH_NESIGUREN) expect(r.butoni[0].kam).not.toBe(kluch);
  });
});

describe("отговорите за програмата", () => {
  it.each(HORA)("%s", (_ime, k) => {
    for (const x of PROGRAMA) {
      expect(x.etiket.length, x.kluch).toBeLessThanOrEqual(30);
      proveriOtgovor(x, x.otgovor(k, NACHALO, ""));
    }
  });
  it("след решенията на Ивайло само агенциите, изтриването и спреният профил водят към него", () => {
    const glaven = (kluch: string) => pomoshtnik.temaPoKluch(kluch)!.otgovor(VLYAZAL, NACHALO, "").butoni.find((b) => b.glaven)?.deistvie;
    for (const kluch of ["darzhaven-sluzhitel", "pod-18", "dvama-edin-profil", "dokument-partnyor", "kade-rabotite", "dogovor-partnyor"])
      expect(pomoshtnik.temaPoKluch(kluch)!.otgovor(VLYAZAL, NACHALO, "").butoni.some((b) => b.deistvie?.vid === "ivailo"), kluch).toBe(false);
    expect(glaven("preprodazhba")).toEqual({ vid: "ivailo" });
    for (const kluch of ["otkazvane", "spryan-profil"]) expect(glaven(kluch), kluch).toMatchObject({ vid: "vrazka", adres: expect.stringContaining("viber:") });
  });
  it("първи стъпки: гост, нов и човек с клиенти виждат различно", () => {
    const x = pomoshtnik.temaPoKluch("parvi-stapki")!;
    const [gost, nov, sKlienti] = [GOST, NOV, VLYAZAL].map((k) => x.otgovor(k, NACHALO, ""));
    expect(gost.butoni[0].tekst).toBe("Направи си профил");
    expect(nov.blokove.find((b) => b.vid === "gotov")).toMatchObject({ gotovZaPrashtane: true });
    expect(chete(sKlienti)).toContain("3 записани клиенти");
  });
});

describe("поправките от 27.12.2026", () => {
  const otg = (kluch: string, k = GOST) => chete(pomoshtnik.temaPoKluch(kluch)!.otgovor(k, NACHALO, ""));
  it("след записа: двата процента и кога се превежда", () => expect(otg("sled-zapisa")).toMatch(/10-о число на следващия месец, след като клиентът плати: 10 %, а от 5-ата ти затворена сделка 12 %/));
  it("точен час за обаждането не се обещава, а часът за срещата се избира от календара", () => {
    expect(otg("koga-zvanite", VLYAZAL)).toMatch(/между 12 и 18 ч\..*\n?.*Точен час за обаждането не му обещавай.*избере ден и час през линка ти/);
    expect(pomoshtnik.temaPoKluch("koga-zvanite")!.otgovor(GOST, NACHALO, "").butoni.map((b) => b.kam)).toContain("link-sreshta");
  });
  const naVapros = (kluch: string, vapros: string, k = GOST) => chete(pomoshtnik.temaPoKluch(kluch)!.otgovor(k, NACHALO, vapros));
  it("празниците, чужбина, код и обява: отговорът е за точния въпрос", () => {
    for (const [, k] of HORA)
      for (const [kluch, vapros] of [["koga-zvanite", "работите ли по празниците"], ["kade-rabotite", "живея в Германия мога ли да участвам"], ["registracia", "чакам смс"], ["kak-raboti", "видях обява, вярно ли е"]]) {
        const x = pomoshtnik.temaPoKluch(kluch)!;
        proveriOtgovor(x, x.otgovor(k, NACHALO, vapros));
      }
    expect(naVapros("koga-zvanite", "работите ли по празниците")).toContain("На официални празници не звъним");
    expect(naVapros("koga-zvanite", "кога ще му звъннете")).not.toContain("празници");
    for (const v of ["живея в Германия мога ли да участвам", "аз съм в Англия става ли", "от чужбина мога ли да търся клиенти", "немска сметка става ли"]) expect(naVapros("kade-rabotite", v), v).toContain("на сметка на твое име");
    for (const v of ["мога ли да запиша клиент от Германия", "познат в Англия с фирма мога ли", "продавам на румънци"]) expect(naVapros("kade-rabotite", v), v).toContain("клиентът може да е от чужбина");
    expect(naVapros("kade-rabotite", "в кои градове работите")).toContain("Работим с фирми от цяла България");
    expect(naVapros("registracia", "чакам смс")).toContain("Код или SMS не се праща");
    expect(naVapros("kak-raboti", "видях обява, че плащате на хора. вярно ли е?")).toContain("Да, вярно е.");
  });
  it("вторият отговор на същия въпрос е друг и минава правилата", () => {
    for (const [, k] of HORA)
      for (const x of PROGRAMA.filter((y) => y.otgovorPak)) {
        proveriOtgovor(x, x.otgovorPak!(k, NACHALO, ""));
        expect(chete(x.otgovorPak!(k, NACHALO, "")), x.kluch).not.toBe(chete(x.otgovor(k, NACHALO, "")));
      }
  });
  it("документ: влезлият получава линка си, гостът бутон за профил", () => {
    const x = pomoshtnik.temaPoKluch("dokument-partnyor")!;
    expect(x.otgovor(VLYAZAL, NACHALO, "").blokove).toContainEqual({ vid: "link", etiket: "Линк към сайта", url: VLYAZAL.linkNachalo });
    expect(x.otgovor(GOST, NACHALO, "").butoni.map((b) => b.tekst)).toContain("Направи си профил");
  });
  it("регистрацията споменава отметката", () => expect(otg("registracia")).toContain("отметката, че приемаш условията"));
  it("известията: изключението е познатият клиент", () => expect(otg("izvestia")).toContain("Ивайло преглежда и ти пише"));
  it("общ профил: без неодобрен съвет", () => expect(otg("dvama-edin-profil")).not.toContain("Най-лесно"));
});

describe("грешките от екрана", () => {
  const kod = ["app/afiliat/actions.ts", "lib/afiliat/zapishi.ts", "lib/afiliat/belezhki.ts", "lib/afiliat/snimki.ts", "lib/afiliat/rules.ts"].map((f) => readFileSync(f, "utf8")).join("\n");

  it.each(GRESHKI.map((g) => [g.tekst, g] as const))("„%s“ още я има в кода и се познава", (tekst, g) => {
    expect(kod).toContain(tekst);
    if (tekst.endsWith(".") && !tekst.startsWith("Твърде много опити")) expect(poznayGreshka(tekst)?.tekst).toBe(g.tekst);
    proveriOtgovor(pomoshtnik.temaPoKluch("greshki-ekran")!, { ...pomoshtnik.temaPoKluch("greshki-ekran")!.otgovor(VLYAZAL, NACHALO, g.poznava[0]), butoni: [{ tekst: "а", kam: "a" }, { tekst: "б", kam: "b" }] });
  });

  // Всеки greshka("…") от кода трябва да има обяснение, вкл. новите.
  const vsichki = [...kod.matchAll(/(?:greshka\(|greshka: |return |= )(?:`|")([А-Я][^"`$]{8,})/g)].map((m) => m[1]).filter((x) => /[.а-я]$/.test(x.trim()) && /\p{L}\s\p{L}/u.test(x));
  it("намира текстовете на грешките", () => expect(vsichki.length).toBeGreaterThan(15));
  it.each(vsichki.map((x) => [x]))("„%s“ има обяснение", (x) => expect(poznayGreshka(x), x).not.toBeNull());
});
