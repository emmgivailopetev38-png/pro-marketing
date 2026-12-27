// @vitest-environment node
import { describe, expect, it } from "vitest";
import { TARGOVCI_TEL_DISPLAY } from "@/lib/site/targovci";
import { IVAILO, kam, o, stranica } from "./blokove";
import { napraviPomoshtnik } from "./dvigatel";
import {
  GOST,
  KLUCH_DANNI,
  KLUCH_DOPALNENIE,
  KLUCH_NERAZBRAN,
  KLUCH_NESIGUREN,
  KLUCH_POZDRAV,
  NACHALO,
  NAI_DALAG_VAPROS,
  type Chisla,
  type Dopalnenie,
  type Kontekst,
  type Rezultat,
  type Sastoyanie,
  type Tema,
} from "./tipove";

const TEMI: Tema[] = [
  {
    kluch: "saobshtenia", etiket: "Готови съобщения", grupa: "saobshtenia", tezhest: 3, priznaci: ["дай съобщение", "готов* съобщени*"],
    otgovor: (_k, s) => o(`съобщение:${s.bransh ?? "без"}`, [kam("Линк за среща", "link-sreshta", true)]),
    otgovorPak: () => o("пак съобщение", [kam("Линк за среща", "link-sreshta", true)]),
  },
  { kluch: "link-sreshta", etiket: "Линк за среща", grupa: "linkove", tezhest: 2, priznaci: ["линк* среща"], otgovor: () => o("линкът", [stranica("Моите линкове", "/afiliat/linkove", true)]) },
  { kluch: "zapishi-klient", etiket: "Как записвам клиент", grupa: "klienti", tezhest: 3, priznaci: ["запиша клиент*", "запиша"], otgovor: () => o("запис") },
  {
    kluch: "kolko-poluchavam", etiket: "Колко получавам", grupa: "pari", tezhest: 2, priznaci: ["колко получавам", "комисионн*"],
    otgovor: (_k, _s, vapros) => o(`пари:${vapros}`, [kam("1", "a1"), kam("2", "a2"), kam("3", "a3"), kam("4", "a4"), kam("5", "a5"), kam("6", "a6")]),
  },
  { kluch: "bransh-servizi", etiket: "За автосервизи", grupa: "tarsene", tezhest: 1, priznaci: ["сервиз*", "автосервиз*"], bransh: "servizi", otgovor: () => o("сервизи") },
  { kluch: "bransh-hoteli", etiket: "За хотели", grupa: "tarsene", tezhest: 1, priznaci: ["хотел*"], bransh: "hoteli", otgovor: () => o("хотели") },
  { kluch: "chovek", etiket: "Искам Ивайло", grupa: "profil", tezhest: 3, priznaci: ["обадете ми се"], otgovor: () => o("човек", [{ ...IVAILO, glaven: true }]) },
  { kluch: "zdravei", etiket: "Здравей", grupa: null, tezhest: 0, priznaci: ["здравей*"], otgovor: () => o("здрасти") },
  { kluch: "da", etiket: "Да", grupa: null, tezhest: 0, saglasie: true, priznaci: ["=да", "=добре", "=хайде", "=ок"], otgovor: () => o("общо да") },
  { kluch: "ne", etiket: "Не", grupa: null, tezhest: 0, saglasie: true, priznaci: ["=не"], otgovor: () => o("Добре.") },
];

const p = napraviPomoshtnik(TEMI);
const VLYAZAL: Kontekst = { vlyazal: true, ime: "Мария", imeCyalo: "Мария П.", grad: null, linkPrezentacia: "https://promarketing.pw/r/x", linkNachalo: null, chisla: null };
const CHISLA: Chisla = { klienti: 3, vPregovori: 1, zatvoreni: 0, procent: 10, nachisleno: 0, izplateno: 0, zaIzplashtane: 0, posledni: [], linkove: 1, klikove: 2 };
const pita = (tekst: string, s: Sastoyanie = NACHALO, k: Kontekst = GOST, dop: Dopalnenie[] = []) => p.otgovori({ tekst }, s, k, dop);
const tekst = (r: Rezultat) => r.blokove.map((b) => (b.vid === "tekst" ? b.tekst : "")).join("\n");
const kamove = (r: Rezultat) => r.butoni.map((b) => b.kam).filter(Boolean);
const eIvailo = (b: Rezultat["butoni"][number]) => b.deistvie?.vid === "ivailo";

describe("1. бутон", () => {
  it("отговаря по ключ, без разпознаване", () => {
    const r = p.otgovori({ kam: "link-sreshta" }, { ...NACHALO, nerazbrani: 1 }, GOST);
    expect(r).toMatchObject({ tema: "link-sreshta", tochki: 0, razbran: true, sastoyanie: { posledno: "link-sreshta", nerazbrani: 0 } });
  });
  it("непознат ключ е „не разбрах“", () => expect(p.otgovori({ kam: "nyama" }, NACHALO, GOST)).toMatchObject({ tema: KLUCH_NERAZBRAN, razbran: false }));
});

describe("2. текстът", () => {
  it.each(["", "   ", "???"])("празно („%s“) → не разбрах", (x) => expect(pita(x).tema).toBe(KLUCH_NERAZBRAN));
  it("реже се до лимита", () => {
    const pulnezh = "ала бала ".repeat(80);
    expect(pulnezh.length).toBeGreaterThan(NAI_DALAG_VAPROS);
    expect(pita(`${pulnezh} колко получавам`).tema).toBe(KLUCH_NERAZBRAN);
    expect(tekst(pita(`колко получавам ${pulnezh}`)).length).toBeLessThanOrEqual(NAI_DALAG_VAPROS + 5);
  });
  it("само емоджи: палецът е „да“", () => expect(pita("👍", { ...NACHALO, posledno: "saobshtenia" }).tema).toBe("link-sreshta"));
});

describe("3. телефон или имейл", () => {
  it.each(["Иван 0888 123 456", "запиша клиент +359 888-123-456", "ivan@firma.bg", "0888123456 колко получавам"])("„%s“ → формата", (x) => {
    const r = pita(x, NACHALO, VLYAZAL);
    expect(r).toMatchObject({ tema: KLUCH_DANNI, razbran: true });
    expect(r.butoni[0]).toMatchObject({ glaven: true, deistvie: { adres: "/afiliat/zapishi" } });
  });
  it("гостът отива към регистрацията", () => expect(pita("Иван 0888 123 456").butoni[0].deistvie).toEqual({ vid: "stranica", adres: "/afiliat/registracia" }));
  it("другото от въпроса остава като бутон", () => expect(kamove(pita("0888123456 колко получавам", NACHALO, VLYAZAL))).toContain("kolko-poluchavam"));
  it("сигурно действие, което не е записване, печели", () => expect(pita("обадете ми се на 0888 123 456").tema).toBe("chovek"));
  it("нашият номер не е клиент", () => expect(pita(`колко получавам, звънях на ${TARGOVCI_TEL_DISPLAY}`).tema).toBe("kolko-poluchavam"));
});

describe("3а. сметка, ЕГН и карта", () => {
  it.each(["BG80 BNBG 9661 1020 3456 78", "ЕГН 8501011234", "моето егн е 7501020018 за договора", "егн 0542154509 за договора", "картата ми е 4111 1111 1111 1111 12/28"])("„%s“ не остава за темите", (x) => {
    const r = pita(x, { ...NACHALO, posledno: "saobshtenia" }, VLYAZAL);
    expect(r).toMatchObject({ tema: KLUCH_DANNI, razbran: true, sastoyanie: { posledno: "saobshtenia" } });
    expect(tekst(r)).toContain("не се пишат тук");
  });
  it("въпрос за ЕГН е обикновен въпрос", () => expect(pita("ще ми искате ли егн").tema).not.toBe(KLUCH_DANNI));
});

describe("4. сигурен отговор", () => {
  it("темата получава написаното", () => expect(tekst(pita("Колко получавам от 3900?"))).toBe("пари:Колко получавам от 3900?"));
  it("втора сигурна тема става бутон", () => {
    const r = pita("дай съобщение и кажи колко получавам за сервиз и хотел");
    expect(r.tema).toBe("saobshtenia");
    expect(r.butoni[0].kam).toBe("link-sreshta");
    expect(kamove(r).slice(1)).toEqual(["kolko-poluchavam", "bransh-servizi"]);
  });
  it("бутоните остават до 6 и вторите се виждат", () => {
    const r = pita("колко получавам от хотел");
    expect(r.butoni).toHaveLength(6);
    expect(kamove(r)).toContain("bransh-hoteli");
  });
  it("любезността не става бутон", () => expect(kamove(pita("здравей, дай съобщение"))).toEqual(["link-sreshta"]));
});

describe("5. несигурен отговор", () => {
  const r = pita("комисиьнна и сервзи");
  it("пита с бутони и с Ивайло", () => {
    expect(r).toMatchObject({ tema: KLUCH_NESIGUREN, razbran: false });
    expect(tekst(r)).toBe("За това ли питаш?");
    expect(kamove(r).length).toBeGreaterThan(0);
    expect(kamove(r).length).toBeLessThanOrEqual(3);
    expect(r.butoni.some(eIvailo)).toBe(true);
  });
  it("„да“ отваря единственото предложение", () => {
    const edno = pita("камисионна");
    expect(edno.tema).toBe(KLUCH_NESIGUREN);
    expect(pita("да", edno.sastoyanie).tema).toBe("kolko-poluchavam");
  });
  it("сгрешен поздрав си е поздрав", () => expect(pita("здрвей").tema).toBe("zdravei"));
});

describe("5а. една дребна дума не решава дълъг въпрос", () => {
  it("кратко е ясно, дълго се пита", () => {
    expect(pita("имам хотел").tema).toBe("bransh-hoteli");
    const r = pita("къде да отседна довечера в центъра на София близо до хотел");
    expect(r).toMatchObject({ tema: KLUCH_NESIGUREN, razbran: false });
    expect(kamove(r)).toContain("bransh-hoteli");
  });
});

describe("6. допълненията", () => {
  const dop = [{ id: "1", vapros: "мога ли да участвам от Германия", oshte: ["живея в Германия и искам да участвам"], otgovor: "Да, може." }];
  it("отговаря с думите на Ивайло", () => {
    const r = pita("може ли участвам, ако съм в Германия", NACHALO, GOST, dop);
    expect(r).toMatchObject({ tema: KLUCH_DOPALNENIE, razbran: true });
    expect(tekst(r)).toBe("Да, може.");
  });
  it("точно същият въпрос е пред нашата тема, близкият е след нея", () => {
    const l = [{ ...dop[0], vapros: "Колко получавам?", oshte: [] }];
    expect(tekst(pita("kolko poluchavam", NACHALO, GOST, l))).toBe("Да, може.");
    expect(pita("колко получавам от това", NACHALO, GOST, l).tema).toBe("kolko-poluchavam");
  });
  it("„да“ си остава отговор на нас", () => expect(pita("да", { ...NACHALO, posledno: "saobshtenia" }, GOST, [{ ...dop[0], vapros: "да" }]).tema).toBe("link-sreshta"));
  it("далечен въпрос не ги вади", () => expect(pita("времето в Германия", NACHALO, GOST, dop).tema).toBe(KLUCH_NERAZBRAN));
});

describe("7. не разбрах", () => {
  const parvi = pita("баница със сирене");
  const vtori = pita("още баница", parvi.sastoyanie);
  it("първия път: теми и Ивайло", () => {
    expect(parvi).toMatchObject({ tema: KLUCH_NERAZBRAN, razbran: false, tochki: 0, sastoyanie: { nerazbrani: 1 } });
    expect(kamove(parvi).length).toBeGreaterThanOrEqual(3);
    expect(parvi.butoni.some(eIvailo)).toBe(true);
    expect(parvi.butoni.some((b) => b.glaven)).toBe(false);
  });
  it("втория път: Ивайло е главният и текстът е по-къс", () => {
    expect(vtori.butoni[0]).toMatchObject({ glaven: true, deistvie: { vid: "ivailo" } });
    expect(tekst(vtori).length).toBeLessThan(tekst(parvi).length);
    expect(vtori.sastoyanie.nerazbrani).toBe(2);
  });
  it("близките теми са отпред", () => expect(kamove(pita("линкове"))[0]).toBe("link-sreshta"));
  it("познат въпрос нулира броенето", () => expect(pita("колко получавам", vtori.sastoyanie).sastoyanie.nerazbrani).toBe(0));
});

it("8. същото втори път подред → по-краткият отговор", () => {
  const r = pita("дай съобщение");
  expect(tekst(pita("дай съобщение", r.sastoyanie))).toBe("пак съобщение");
  expect(tekst(pita("дай съобщение", { ...r.sastoyanie, posledno: "chovek" }))).toBe("съобщение:без");
});

describe("9. „да“ и „не“", () => {
  const sled = (posledno: string): Sastoyanie => ({ ...NACHALO, posledno });
  it.each(["да", "добре", "хайде", "ok"])("„%s“ след бутон към тема отваря темата", (x) => expect(pita(x, sled("saobshtenia"))).toMatchObject({ tema: "link-sreshta", razbran: true }));
  it("след бутон с действие казва кой бутон, и втория път", () => {
    const r = pita("да", sled("link-sreshta"));
    expect(tekst(r)).toBe("Натисни бутона „Моите линкове“.");
    expect(r.butoni).toHaveLength(1);
    expect(tekst(pita("да", r.sastoyanie))).toBe(tekst(r));
  });
  it("без главен бутон е общо „да“", () => {
    expect(tekst(pita("да", sled("zapishi-klient")))).toBe("общо да");
    expect(tekst(pita("да"))).toBe("общо да");
  });
  it("след поздрава гостът е поканен към профила", () => expect(pita("да", p.pozdrav(GOST).sastoyanie).butoni[0].deistvie).toEqual({ vid: "stranica", adres: "/afiliat/registracia" }));
  it("„не“ не прави нищо от бутона", () => expect(pita("не", sled("saobshtenia"))).toMatchObject({ tema: "ne", razbran: true }));
  it("„да“ с въпрос отговаря на въпроса", () => expect(pita("да, колко получавам", sled("saobshtenia")).tema).toBe("kolko-poluchavam"));
});

describe("10. браншът се помни", () => {
  it("до друг бранш", () => {
    const a = pita("имам познат със сервиз");
    expect(a.sastoyanie.bransh).toBe("servizi");
    const b = pita("дай съобщение", a.sastoyanie);
    expect(tekst(b)).toBe("съобщение:servizi");
    const c = pita("баница", b.sastoyanie);
    expect(c.sastoyanie.bransh).toBe("servizi");
    expect(pita("а за хотел", c.sastoyanie).sastoyanie.bransh).toBe("hoteli");
  });
  it("важи и в същото съобщение", () => expect(tekst(pita("дай съобщение за хотел"))).toBe("съобщение:hoteli"));
});

describe("кой печели, когато съвпадат няколко теми", () => {
  it("въпрос, съвпаднал много по-пълно, е пред действие с една обща дума", () => {
    const temi: Tema[] = [
      { kluch: "popravi", etiket: "Поправи", grupa: "klienti", tezhest: 3, priznaci: ["статус*"], otgovor: () => o("поправям") },
      { kluch: "izvestia", etiket: "Известия", grupa: "profil", tezhest: 2, priznaci: ["ще ми идва известие"], otgovor: () => o("известия") },
    ];
    const q = napraviPomoshtnik(temi);
    expect(q.otgovori({ tekst: "ще ми идва ли известие за статуса" }, NACHALO, GOST).tema).toBe("izvestia");
    expect(q.otgovori({ tekst: "известие за статуса" }, NACHALO, GOST).tema).toBe("popravi");
  });

  it.each([
    ["да запиша хотел", "zapishi-klient"],
    ["да запиша хотел, става ли", "zapishi-klient"],
  ])("„%s“ → %s", (x, k) => expect(pita(x).tema).toBe(k));

  it("„имам познат с хотел, става ли“ пита за бранша, а не за записа", () => {
    const q = napraviPomoshtnik(TEMI.map((x) => (x.kluch === "zapishi-klient" ? { ...x, priznaci: [...x.priznaci, "имам познат"] } : x)));
    const tema = (tekst: string) => q.otgovori({ tekst }, NACHALO, GOST).tema;
    for (const x of ["имам познат с хотел", "имам познат с хотел, става ли", "имам познат с хотел подходящ ли е?", "imam poznat s hotel stava li"]) expect(tema(x), x).toBe("bransh-hoteli");
    for (const x of ["имам познат с хотел, да го запиша ли, става ли", "имам познат с хотел, иска да му звъните", "имам познат"]) expect(tema(x), x).toBe("zapishi-klient");
    expect(kamove(q.otgovori({ tekst: "имам познат с хотел" }, NACHALO, GOST))).toContain("zapishi-klient");
  });
});

describe("поздравът", () => {
  it("носи името и не води към несъществуваща тема", () => {
    const r = p.pozdrav(VLYAZAL);
    expect(r).toMatchObject({ tema: KLUCH_POZDRAV, razbran: true, sastoyanie: { posledno: KLUCH_POZDRAV } });
    expect(tekst(r)).toContain("Мария");
    for (const kluch of kamove(r)) expect(p.temaPoKluch(kluch!)).toBeDefined();
  });
  it("отговорите на Ивайло са първи", () => {
    const r = p.pozdrav(VLYAZAL, [{ id: "1", vapros: "може ли от Германия", otgovor: "Може." }]);
    expect(r.blokove[0]).toEqual({ vid: "tekst", tekst: "Ивайло отговори на въпроса ти: „може ли от Германия“" });
    expect(r.blokove[1]).toEqual({ vid: "tekst", tekst: "Може." });
  });
  it("бутоните са според човека", () => {
    expect(p.pozdrav(GOST).butoni[0].glaven).toBe(true);
    const nov = p.pozdrav({ ...VLYAZAL, chisla: { ...CHISLA, klienti: 0 } });
    expect(kamove(nov)).toContain("zapishi-klient");
    expect(kamove(p.pozdrav({ ...VLYAZAL, chisla: CHISLA }))).not.toContain("zapishi-klient");
  });
});

describe("предложенията, докато човек пише", () => {
  const kluchove = (x: string, n?: number) => p.predlozhi(x, n).map((y) => y.kluch);
  it("дълъг разказ не търси тема, а до 120 знака се гледа краят", () => {
    expect(p.predlozhi("колко получавам ".repeat(20))).toEqual([]);
    expect(kluchove(`${"вчера си говорих с един човек от нашия град ".repeat(2)}колко получавам`)).toContain("kolko-poluchavam");
  });
  it("под 3 знака няма", () => expect(p.predlozhi("ко")).toEqual([]));
  it.each([["гот", "saobshtenia"], ["колко пол", "kolko-poluchavam"], ["komis", "kolko-poluchavam"], ["среща", "link-sreshta"], ["хотел", "bransh-hoteli"]])("„%s“ → %s", (x, k) =>
    expect(kluchove(x)).toContain(k));
  it("без повторения, без любезности и до n", () => {
    const l = kluchove("дай съобщение колко получавам сервиз хотел");
    expect(l).toHaveLength(4);
    expect(new Set(l).size).toBe(4);
    expect(kluchove("дай съобщение колко получавам сервиз", 2)).toHaveLength(2);
    expect(kluchove("здравей")).toEqual([]);
  });
});

it("всички теми: по реда на групите, без скритите", () => {
  expect(p.vsichkiTemi.map((g) => g.grupa)).toEqual(["pari", "linkove", "klienti", "saobshtenia", "tarsene", "profil"]);
  expect(p.vsichkiTemi.flatMap((g) => g.temi.map((x) => x.kluch))).not.toContain("zdravei");
});

it("един и същ вход дава един и същ изход и не пипа състоянието", () => {
  const s: Sastoyanie = Object.freeze({ posledno: "saobshtenia", nerazbrani: 1, bransh: "hoteli" });
  for (const x of ["да", "баница", "колко получавам от хотел", "0888 123 456", "камисионна"]) expect(pita(x, s, VLYAZAL)).toEqual(pita(x, s, VLYAZAL));
});
