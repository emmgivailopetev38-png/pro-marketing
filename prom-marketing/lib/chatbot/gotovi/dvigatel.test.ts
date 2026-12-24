import { describe, expect, it } from "vitest";
import { SAIT_TEL, SAIT_TEL_DISPLAY, SAIT_TEL_INTL } from "@/lib/site/kontakt";
import { izvadiKontakt, napraviDvigatel } from "./dvigatel";
import { KLUCH_KONTAKT, KLUCH_NERAZBRAN, NACHALO, type Baza } from "./tipove";

/* Малка пробна база: двигателят се проверява отделно от истинските текстове. */
const BAZA: Baza = {
  pozdrav: { otgovor: "Здравей", butoni: [{ tekst: "Колко струва?", kam: "ceni" }] },
  nerazbran: { otgovor: "Не разбрах", butoni: [{ tekst: "Какво правите?", kam: "glas" }] },
  nerazbranPak: { otgovor: "Пак не разбрах, звънни", butoni: [{ tekst: "Остави телефон", deistvie: { vid: "forma" } }] },
  ostavenKontakt: { otgovor: "Потвърди номера", butoni: [] },
  namereniya: [
    {
      kluch: "zdravei",
      etiket: "Здравей",
      tezhest: 0,
      priznaci: ["здравей*", "здрасти", "добър ден", "хей"],
      otgovor: "Здрасти",
      butoni: [],
    },
    {
      kluch: "ceni",
      etiket: "Колко струва?",
      tezhest: 2,
      priznaci: ["цена", "цени", "цената", "цените", "колко струва*", "колко пари", "ценоразпис*"],
      bez: ["център"],
      otgovor: "Цената зависи",
      otgovorPak: "Пак: цената зависи",
      butoni: [
        { tekst: "Запиши консултация", deistvie: { vid: "zapisvane" }, glaven: true },
        { tekst: "Срокове", kam: "srok" },
        { tekst: "Остави телефон", deistvie: { vid: "forma" } },
        { tekst: "Как започваме?" },
      ],
    },
    {
      kluch: "srok",
      etiket: "За колко време?",
      tezhest: 2,
      priznaci: ["колко време", "срок*", "кога ще е готов*"],
      otgovor: "Две до четири седмици",
      butoni: [],
    },
    {
      kluch: "glas",
      etiket: "Гласов AI агент",
      tezhest: 1,
      priznaci: ["гласов* агент*", "кол център", "обаждан*", "вдига телефона"],
      otgovor: "Гласовият агент вдига телефона",
      butoni: [{ tekst: "Колко струва?", kam: "ceni" }],
    },
    {
      kluch: "salon",
      etiket: "За салон",
      tezhest: 1,
      priznaci: ["салон*", "фризьор*", "маникюр*"],
      otgovor: "За салони записваме часове",
      butoni: [],
      bransh: "salon",
    },
    {
      kluch: "sreshta",
      etiket: "Запиши консултация",
      tezhest: 3,
      priznaci: ["среща*", "консултац*", "запиши* час", "искам час"],
      bez: ["не искам"],
      otgovor: "Отварям календара",
      butoni: [],
      deistvie: { vid: "zapisvane" },
    },
    {
      kluch: "moyat-biznes",
      etiket: "Моят бизнес",
      tezhest: 1,
      priznaci: ["~имам", "~фирма*", "~бизнес*", "~занимавам"],
      otgovor: "Разкажи на консултанта",
      butoni: [],
    },
  ],
};

const { otgovori } = napraviDvigatel(BAZA);
const pita = (tekst: string, s = NACHALO) => otgovori({ tekst }, s);

describe("разпознаване на намерението", () => {
  it.each([
    ["Колко струва?", "ceni"],
    ["Кажи цените", "ceni"],
    ["kolko struva", "ceni"],
    ["KOLKO STRUWA TOVA", "ceni"],
    ["каква е цената", "ceni"],
    ["cenata kakva e", "ceni"],
    ["цна", KLUCH_NERAZBRAN],
    ["за колко време става", "srok"],
    ["za kolko vreme", "srok"],
    ["искам гласов агент", "glas"],
    ["glasov agent", "glas"],
    ["гласвов агент", "glas"],
    ["имам фризьорски салон", "salon"],
    ["здравейте", "zdravei"],
    ["zdraveite", "zdravei"],
    ["Zdr", KLUCH_NERAZBRAN],
    ["дай ми рецепта за баница", KLUCH_NERAZBRAN],
    ["what is 2+2?", KLUCH_NERAZBRAN],
    ["npc", KLUCH_NERAZBRAN],
    ["", KLUCH_NERAZBRAN],
    ["🙂🙂", KLUCH_NERAZBRAN],
  ])("„%s“ → %s", (tekst, kluch) => {
    expect(pita(tekst).namerenie).toBe(kluch);
  });

  it("въпросът за нещо печели пред темата: цената на агента е въпрос за цена", () => {
    const r = pita("колко струва гласовият агент");
    expect(r.namerenie).toBe("ceni");
    // темата не се губи: стои първа сред бутоните
    expect(r.butoni[0]).toEqual({ tekst: "Гласов AI агент", kam: "glas" });
    expect(r.butoni.length).toBeLessThanOrEqual(4);
    expect(r.butoni.some((b) => b.glaven)).toBe(true);
  });

  it("действието печели пред въпроса, а любезността губи от всичко", () => {
    expect(pita("искам среща, колко струва").namerenie).toBe("sreshta");
    expect(pita("Здравейте, колко струва?").namerenie).toBe("ceni");
  });

  it("забранен признак сваля намерението: „център“ не е „цена“, „не искам среща“ не е записване", () => {
    expect(pita("кол център").namerenie).toBe("glas");
    expect(pita("търговски център").namerenie).toBe(KLUCH_NERAZBRAN);
    expect(pita("не искам среща, каква е цената").namerenie).toBe("ceni");
  });

  it("слаб признак сам не стига, два заедно дават плах отговор", () => {
    expect(pita("имам").namerenie).toBe(KLUCH_NERAZBRAN);
    expect(pita("имам малка фирма").namerenie).toBe("moyat-biznes");
  });

  it("дребната грешка не печели пред точното съвпадение на по-ниска тежест", () => {
    // „срещу“ не е „среща“: една буква разлика, но точното „салон“ е сигурното
    expect(pita("салон срещу гарата").namerenie).toBe("salon");
  });
});

describe("състоянието на разговора", () => {
  it("помни бранша, дори когато печели друго намерение", () => {
    const r = pita("имам салон, колко струва");
    expect(r.namerenie).toBe("ceni");
    expect(r.sastoyanie.bransh).toBe("salon");
    const posle = pita("за колко време", r.sastoyanie);
    expect(posle.sastoyanie.bransh).toBe("salon");
  });

  it("при същия въпрос втори път подред дава по-директния отговор", () => {
    const edno = pita("колко струва");
    expect(edno.tekst).toBe("Цената зависи");
    const dve = pita("кажи цените", edno.sastoyanie);
    expect(dve.tekst).toBe("Пак: цената зависи");
    const tri = pita("за колко време", dve.sastoyanie);
    expect(pita("цената", tri.sastoyanie).tekst).toBe("Цената зависи");
  });

  it("не разбере ли два пъти подред, праща към човек; после броячът се нулира", () => {
    const edno = pita("баница");
    expect(edno.tekst).toBe("Не разбрах");
    expect(edno.sastoyanie.nerazbrani).toBe(1);
    const dve = pita("рецепта", edno.sastoyanie);
    expect(dve.tekst).toBe("Пак не разбрах, звънни");
    const tri = pita("колко струва", dve.sastoyanie);
    expect(tri.sastoyanie.nerazbrani).toBe(0);
  });

  it("бутон с ключ отговаря направо; непознат ключ е „не разбрах“", () => {
    expect(otgovori({ kam: "srok" }, NACHALO).tekst).toBe("Две до четири седмици");
    expect(otgovori({ kam: "няма-такъв" }, NACHALO).namerenie).toBe(KLUCH_NERAZBRAN);
  });

  it("връща действието на намерението", () => {
    expect(pita("искам консултация").deistvie).toEqual({ vid: "zapisvane" });
  });

  it("не променя подаденото състояние", () => {
    const s = { ...NACHALO };
    pita("имам салон", s);
    expect(s).toEqual(NACHALO);
  });

  it("много дълъг текст не го бави и не го чупи", () => {
    const r = pita("колко струва ".repeat(400));
    expect(r.namerenie).toBe("ceni");
  });
});

describe("телефон или имейл в съобщението", () => {
  it.each([
    ["0879 399 963", { telefon: "0879399963" }],
    ["звъннете ми на +359 888 123 456 след 5", { telefon: "+359888123456" }],
    ["tel 0888-123-456", { telefon: "0888123456" }],
    ["пишете на Ivan.Petrov@Firma.bg", { imeil: "ivan.petrov@firma.bg" }],
    ["0888123456 ivan@firma.bg", { telefon: "0888123456", imeil: "ivan@firma.bg" }],
    ["00359 888 123 456", { telefon: "+359888123456" }],
    ["359888123456", { telefon: "+359888123456" }],
    ["номерът ми е 888 123 456", { telefon: "0888123456" }],
    ["стационарен 032 123 456", { telefon: "032123456" }],
    ["088/812-34-56", { telefon: "0888123456" }],
    ["(0888) 123 456", { telefon: "0888123456" }],
    ["+44 20 7946 0958", { telefon: "+442079460958" }],
    ["на 28.12.2026 звъннете на 0888 123 456", { telefon: "0888123456" }],
    // номер и час, втори номер или години до него
    ["0888 123 456 14:00", { telefon: "0888123456" }],
    ["0888123456 10-12 ч", { telefon: "0888123456" }],
    ["0888123456 (18 часа)", { telefon: "0888123456" }],
    ["0888 123 456 18 часа", { telefon: "0888123456" }],
    ["звъннете ми на 0888123456 15ч", { telefon: "0888123456" }],
    ["утре в 15 0888 123 456", { telefon: "0888123456" }],
    ["обадете ми се утре 10-12 0888123456", { telefon: "0888123456" }],
    ["в 10:00 0888 123 456", { telefon: "0888123456" }],
    ["звъннете в 18:00 0888123456", { telefon: "0888123456" }],
    ["Иван 45 0888123456", { telefon: "0888123456" }],
    ["888 123 456 14:00", { telefon: "0888123456" }],
    ["032 123 456 14:00", { telefon: "032123456" }],
    ["02 987 65 43 18 часа", { telefon: "029876543" }],
    ["(02) 987 65 43", { telefon: "029876543" }],
    ["0879399963 0888123456", { telefon: "0879399963" }],
    ["0879 399 963 / 0888 123 456", { telefon: "0879399963" }],
    ["0888123456/032123456", { telefon: "0888123456" }],
    ["0888123456-0899123456", { telefon: "0888123456" }],
    ["0888123456 05-01-2027", { telefon: "0888123456" }],
    ["тел 0888 123 456 2 бр", { telefon: "0888123456" }],
    // кодът на държавата
    ["+359 (0) 888 123 456", { telefon: "+359888123456" }],
    ["+359 0888123456", { telefon: "+359888123456" }],
    ["00359 0888 123 456", { telefon: "+359888123456" }],
    ["+359 888 123 456 14:00", { telefon: "+359888123456" }],
    ["+359888123456 18ч", { telefon: "+359888123456" }],
    ["+359 2 987 6543", { telefon: "+35929876543" }],
  ])("„%s“", (tekst, ochakvano) => {
    expect(izvadiKontakt(tekst)).toEqual(ochakvano);
  });

  it.each([
    "Среща вече имам записана на 20 юли 2027",
    "24/7",
    "между 2 000 и 5 000 евро",
    "what is 2+2?",
    "от 2026 година",
    // десет цифри, но не са номер
    "имам бюджет 10 000 - 20 000 лв",
    "оборотът ни е 1 200 000 000",
    "може ли на 28.12.2026 14 часа",
    "на 05.01.2027 10:00 ми е удобно",
    "от 2020 - 2025 - 1000 клиента",
    "поръчка 1234567890",
    "ЕИК 205123456",
    // дата с тирета или с интервали и час след нея
    "на 05-01-2027 10 часа",
    "05-01-2027 10:30",
    "на 12 05 2026 14 00",
    "на 02 05 2026 14 00",
    "поръчка 20261224001",
    "имаме 15 000 000 оборот",
  ])("„%s“ не е телефон", (tekst) => {
    expect(izvadiKontakt(tekst)).toBeNull();
  });

  describe("нашият номер не е контакт на посетителя", () => {
    const BEZ_INTERVALI = SAIT_TEL_DISPLAY.replace(/\s/g, "");

    it.each([SAIT_TEL_DISPLAY, SAIT_TEL_INTL, SAIT_TEL, BEZ_INTERVALI, `00${SAIT_TEL.slice(1)}`, `звънях на ${SAIT_TEL_DISPLAY} и никой не вдига`])(
      "„%s“ → нищо",
      (tekst) => expect(izvadiKontakt(tekst)).toBeNull(),
    );

    it.each([
      `звънях на ${SAIT_TEL_DISPLAY}, моят е 0888 123 456`,
      `${BEZ_INTERVALI} 0888123456`,
      `${SAIT_TEL_DISPLAY} / 0888 123 456`,
      `${BEZ_INTERVALI}-0888123456`,
      `0888 123 456, а не ${SAIT_TEL_INTL}`,
    ])("„%s“ → неговият номер", (tekst) => expect(izvadiKontakt(tekst)).toEqual({ telefon: "0888123456" }));

    it("имейлът до нашия номер си остава", () => {
      expect(izvadiKontakt(`${SAIT_TEL_DISPLAY} ivan@firma.bg`)).toEqual({ imeil: "ivan@firma.bg" });
    });
  });

  it("намира номера и в края на дълго съобщение", () => {
    const r = pita(`${"Имаме малък сервиз и не смогваме с обажданията. ".repeat(20)}Звъннете ми на 0888 123 456`);
    expect(r.namerenie).toBe(KLUCH_KONTAKT);
    expect(r.deistvie).toEqual({ vid: "forma", telefon: "0888123456" });
  });

  it("отваря формата попълнена и не брои това за неразбран въпрос", () => {
    const r = pita("обадете ми се на 0888 123 456", { ...NACHALO, nerazbrani: 1 });
    expect(r.namerenie).toBe(KLUCH_KONTAKT);
    expect(r.deistvie).toEqual({ vid: "forma", telefon: "0888123456" });
    expect(r.tekst).toBe("Потвърди номера");
    expect(r.sastoyanie.nerazbrani).toBe(0);
  });
});

/* Признаците „=цяло съобщение“ и „точно!“, „съм“ ≠ „сам“ и съгласието след отговор с главен бутон. */
const BAZA2: Baza = {
  ...BAZA,
  nerazbranPak: { otgovor: "Пак не разбрах, звънни", butoni: [{ tekst: "Остави телефон", deistvie: { vid: "forma" }, glaven: true }] },
  namereniya: [
    { kluch: "da", etiket: "Да", tezhest: 0, saglasie: true, priznaci: ["=да", "=да искам", "=хайде"], otgovor: "Добре", butoni: [] },
    { kluch: "ne", etiket: "Не", tezhest: 3, priznaci: ["=не", "=по-късно"], otgovor: "Няма проблем", butoni: [] },
    { kluch: "obida", etiket: "Обида", tezhest: 2, priznaci: ["дебил!", "глупав*"], otgovor: "Разбирам", butoni: [] },
    { kluch: "sam", etiket: "Сам ли?", tezhest: 2, priznaci: ["сам ли да", "мога ли сам"], otgovor: "Не ти трябват знания", butoni: [] },
    {
      kluch: "klient",
      etiket: "Клиент",
      tezhest: 1,
      priznaci: ["клиент съм"],
      otgovor: "Обади се",
      butoni: [{ tekst: "Обади се", deistvie: { vid: "vrazka", adres: "tel:+359" }, glaven: true }],
    },
    {
      kluch: "chovek",
      etiket: "Човек",
      tezhest: 3,
      priznaci: ["искам човек"],
      otgovor: "Остави телефон",
      butoni: [{ tekst: "Остави телефон", deistvie: { vid: "forma" }, glaven: true }],
    },
    {
      kluch: "ceni",
      etiket: "Колко струва?",
      tezhest: 2,
      priznaci: ["цена", "колко струва*"],
      otgovor: "Цената зависи",
      butoni: [{ tekst: "Запиши консултация", deistvie: { vid: "zapisvane" }, glaven: true }],
    },
    { kluch: "sreshta", etiket: "Запиши консултация", tezhest: 3, priznaci: ["среща*"], otgovor: "Избери час", butoni: [], deistvie: { vid: "zapisvane" } },
  ],
};
const dv2 = napraviDvigatel(BAZA2);
const pita2 = (tekst: string, s = NACHALO) => dv2.otgovori({ tekst }, s);

describe("признак за цялото съобщение („=да“)", () => {
  it.each([
    ["да", "da"],
    ["Да!", "da"],
    ["da", "da"],
    ["да, искам", "da"],
    ["не", "ne"],
    ["по-късно", "ne"],
    // същите думи в изречение не са отговорът
    ["искам да питам нещо", KLUCH_NERAZBRAN],
    ["не знам", KLUCH_NERAZBRAN],
    ["да не забравя", KLUCH_NERAZBRAN],
    ["по-късно ще пиша", KLUCH_NERAZBRAN],
  ])("„%s“ → %s", (tekst, kluch) => {
    expect(pita2(tekst).namerenie).toBe(kluch);
  });
});

describe("признак само точно („дебил!“)", () => {
  it("на една буква разстояние не е същата дума", () => {
    expect(pita2("дебил").namerenie).toBe("obida");
    expect(pita2("плащане с дебит").namerenie).toBe(KLUCH_NERAZBRAN);
  });

  it("останалите признаци още прощават грешка", () => {
    expect(pita2("глупвав").namerenie).toBe("obida");
  });
});

describe("„съм“ не е „сам“", () => {
  it("глаголът не изпълнява признак със „сам“", () => {
    expect(pita2("зъболекар съм, може ли да записва").namerenie).toBe(KLUCH_NERAZBRAN);
    expect(pita2("сам ли да го правя").namerenie).toBe("sam");
    expect(pita2("мога ли сам").namerenie).toBe("sam");
  });

  it.each(["клиент съм", "klient sam", "klient sum", "klient sym"])("„%s“ е „клиент съм“", (tekst) => {
    expect(pita2(tekst).namerenie).toBe("klient");
  });
});

describe("„да“ след отговор с главен бутон", () => {
  it("след покана за телефон отваря формата", () => {
    const predi = pita2("искам човек");
    const r = pita2("да", predi.sastoyanie);
    expect(r.namerenie).toBe("da");
    expect(r.deistvie).toEqual({ vid: "forma" });
    expect(r.tekst).toBe("Потвърди номера");
    expect(r.sastoyanie.posledno).toBe("da");
  });

  it("след отговор с бутон за час дава отговора за записване", () => {
    const predi = pita2("колко струва");
    const r = pita2("хайде", predi.sastoyanie);
    expect(r.namerenie).toBe("sreshta");
    expect(r.tekst).toBe("Избери час");
    expect(r.deistvie).toEqual({ vid: "zapisvane" });
  });

  it("след два неразбрани въпроса отваря формата", () => {
    const edno = pita2("баница");
    const dve = pita2("пак баница", edno.sastoyanie);
    expect(dve.tekst).toBe("Пак не разбрах, звънни");
    expect(pita2("да", dve.sastoyanie).deistvie).toEqual({ vid: "forma" });
  });

  it("никого не праща на телефон или друга страница без клик", () => {
    const predi = pita2("клиент съм");
    const r = pita2("да", predi.sastoyanie);
    expect(r.tekst).toBe("Добре");
    expect(r.deistvie).toBeUndefined();
  });

  it("в началото на разговора е обикновен отговор", () => {
    const r = pita2("да");
    expect(r.tekst).toBe("Добре");
    expect(r.deistvie).toBeUndefined();
  });
});

/* „Не“ по средата, мекото „ок“, браншът и отказът: поправките след независимата проверка. */
const BAZA3: Baza = {
  ...BAZA2,
  namereniya: [
    ...BAZA2.namereniya,
    { kluch: "dobre", etiket: "Добре", tezhest: 0, saglasie: "forma", priznaci: ["ок", "добре"], otgovor: "Добре, питай", butoni: [] },
    { kluch: "otkaz", etiket: "Отказ", tezhest: 3, bezForma: true, priznaci: ["не сега", "не ме интересува*"], otgovor: "Няма проблем", butoni: [] },
    { kluch: "crm", etiket: "CRM", tezhest: 1, priznaci: ["crm"], otgovor: "CRM система", butoni: [] },
    { kluch: "salon", etiket: "Салон", tezhest: 1, priznaci: ["салон*"], otgovor: "За салони", butoni: [], bransh: "salon" },
    { kluch: "advokat", etiket: "Адвокат", tezhest: 1, bezBransh: true, priznaci: ["адвокат*", "~кантора"], otgovor: "За кантори", butoni: [] },
  ],
};
const dv3 = napraviDvigatel(BAZA3);
const pita3 = (tekst: string, s = NACHALO) => dv3.otgovori({ tekst }, s);

describe("„не“ отрича това, което идва след него", () => {
  it.each(["не сега", "не точно сега", "ами не, сега не става", "не ме интересува"])("„%s“ е отказ", (tekst) => {
    expect(pita3(tekst).namerenie).toBe("otkaz");
  });

  it.each(["сега не ползвам CRM", "интересува ме CRM, не реклами", "сега CRM не ползваме"])("„%s“ не е отказ", (tekst) => {
    expect(pita3(tekst).namerenie).toBe("crm");
  });
});

describe("мекото съгласие („ок“, „добре“)", () => {
  it("след покана за телефон отваря формата", () => {
    const predi = pita3("искам човек");
    const r = pita3("ок", predi.sastoyanie);
    expect(r.namerenie).toBe("dobre");
    expect(r.deistvie).toEqual({ vid: "forma" });
    expect(r.tekst).toBe("Потвърди номера");
  });

  it("след отговор с бутон за час не води към календара", () => {
    const predi = pita3("колко струва");
    const r = pita3("добре", predi.sastoyanie);
    expect(r.namerenie).toBe("dobre");
    expect(r.tekst).toBe("Добре, питай");
    expect(r.deistvie).toBeUndefined();
  });

  it("в по-дълго изречение е обикновен отговор", () => {
    const predi = pita3("искам човек");
    const r = pita3("добре, ще си помисля още малко", predi.sastoyanie);
    expect(r.namerenie).toBe("dobre");
    expect(r.deistvie).toBeUndefined();
  });

  it("твърдото „да“ още води към записването", () => {
    const predi = pita3("колко струва");
    expect(pita3("да", predi.sastoyanie).namerenie).toBe("sreshta");
  });
});

describe("тема без демо за бранша", () => {
  it("сигурно позната, изчиства стария бранш", () => {
    const salon = pita3("имам салон");
    expect(salon.sastoyanie.bransh).toBe("salon");
    expect(pita3("адвокат съм", salon.sastoyanie).sastoyanie.bransh).toBeNull();
  });

  it("другите въпроси пазят бранша", () => {
    const salon = pita3("имам салон");
    expect(pita3("колко струва", salon.sastoyanie).sastoyanie.bransh).toBe("salon");
    expect(pita3("баница", salon.sastoyanie).sastoyanie.bransh).toBe("salon");
  });
});

describe("отказът прибира формата", () => {
  it("само отказът носи знака", () => {
    expect(pita3("не сега").bezForma).toBe(true);
    expect(pita3("колко струва").bezForma).toBeUndefined();
    expect(pita3("баница").bezForma).toBeUndefined();
    expect(pita3("0888 123 456").bezForma).toBeUndefined();
  });
});
