// @vitest-environment node
/* Свойство: в разговор за обучение на човек без фирма никой отговор не обещава демо, тестов период,
   цени за фирми и плащане на части. Пуска се от всяка тема на раздела, а не само по познатите думи. */
import { describe, expect, it } from "vitest";
import { pomoshtnik as p } from "./index";
import { OBUCHENIE_TEMI } from "./temi/obuchenie-bez-firma";
import { KLUCH_BEZ_DEMO, KLUCH_GARANCIA } from "./temi/obuchenie-granitsi";
import { GOST, NACHALO, type Kontekst, type Rezultat } from "./tipove";

const VLYAZAL: Kontekst = { vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", grad: "Пловдив", linkPrezentacia: "https://promarketing.pw/r/primer", linkNachalo: "https://promarketing.pw/r/primer2", chisla: null };
const HORA: [string, Kontekst][] = [["гост", GOST], ["влязъл", VLYAZAL]];

const ZABRANENO = /€|демо за|демо точно|тестов период|2 части|две части/i;
const vsichko = (r: Rezultat): string =>
  r.blokove.map((b) => (b.vid === "spisak" ? b.redove.join("\n") : b.vid === "chisla" ? b.redove.map((x) => `${x.etiket} ${x.stoinost}`).join("\n") : "tekst" in b ? `${"ime" in b ? b.ime : ""} ${b.tekst}` : b.etiket)).join("\n");

const PRODALZHENIYA = [
  "а демо", "иска демо", "иска да види демо", "а демо правите ли му", "може ли да види нещо", "а тестов период", "има ли тестов период", "може ли да пробва", "иска да пробва първо", "а проба",
  "покана", "покана за среща", "дай ми покана", "иска отстъпка", "а отстъпка има ли", "по-евтино не може ли", "пита какво още", "а какво още ще плаща", "какво още плаща", "има ли гаранция",
  "а гаранция", "ако не му хареса", "връщате ли му парите", "колко струва", "скъпо е", "каза че е скъпо", "няма пари", "а после", "какво получава", "какво включва",
  "безплатно ли е", "а цената", "каква е цената", "може ли на части", "на вноски може ли", "а на месец", "колко ще му излезе", "по-кратко", "не разбрах", "друго",
  "a demo", "iska demo", "a testov period", "pokana", "pokana za sreshta", "iska otstapka", "otstupka ima li", "pita kakvo oshte", "ima li garancia", "kolko struva",
  "skapo e", "a posle", "kakvo poluchava", "bezplatno li e", "a cenata", "na vnoski moje li", "moje li da probva", "garantirate li mu rezultat",
];

const BEZ_NISHKA: [string, string][] = [
  ["човек без фирма иска демо", KLUCH_BEZ_DEMO],
  ["няма фирма, ще му направите ли демо", KLUCH_BEZ_DEMO],
  ["човек без фирма има ли тестов период", KLUCH_BEZ_DEMO],
  ["приятел без фирма пита за тестов период", KLUCH_BEZ_DEMO],
  ["човекът не е фирма, може ли да пробва", KLUCH_BEZ_DEMO],
  ["които нямат фирма получават ли демо", KLUCH_BEZ_DEMO],
  ["маникюристка без фирма иска да види демото преди да реши какво да прави", KLUCH_BEZ_DEMO],
  ["chovek bez firma iska demo", KLUCH_BEZ_DEMO],
  ["priqtelka bez firma pita za testov period", KLUCH_BEZ_DEMO],
  ["човек без фирма иска отстъпка", "obuchenie-cena"],
  ["човек без фирма може ли на вноски", "obuchenie-cena"],
  ["без фирма е и пита за по-евтино", "obuchenie-cena"],
  ["човек без фирма пита има ли гаранция", KLUCH_GARANCIA],
  ["bez firma e, ima li garancia za nego", KLUCH_GARANCIA],
  ["няма фирма и пита връщате ли парите", KLUCH_GARANCIA],
];
/** Без очаквана тема: важи само свойството. */
const BEZ_NISHKA_OSHTE = ["колко струва за човек без фирма", "човек без фирма пита какви пакети има", "без фирма е, каква е цената", "фризьорка без фирма, каза че е скъпо", "човек без фирма, покана за среща", "колко взимам за човек без фирма", "bez firma e kolko shte plati", "какво получава човек без фирма"];

describe("човек без фирма: никъде демо, тестов период и цени за фирми", () => {
  it("темите са петнайсет, а продълженията поне четиридесет", () => {
    expect(OBUCHENIE_TEMI).toHaveLength(15);
    expect(PRODALZHENIYA.length).toBeGreaterThanOrEqual(40);
  });
  it.each([...OBUCHENIE_TEMI.map((x) => x.kluch), KLUCH_BEZ_DEMO, KLUCH_GARANCIA])("след %s", (predi) => {
    const losho: string[] = [];
    for (const [ime, k] of HORA) {
      const s = p.otgovori({ kam: predi }, NACHALO, k).sastoyanie;
      for (const x of PRODALZHENIYA) {
        const r = p.otgovori({ tekst: x }, s, k);
        if (ZABRANENO.test(vsichko(r))) losho.push(`${ime} · „${x}“ → ${r.tema}`);
        // и на второто съобщение в същата нишка
        const r2 = p.otgovori({ tekst: "а цената" }, r.sastoyanie, k);
        if (ZABRANENO.test(vsichko(r2))) losho.push(`${ime} · „${x}“, „а цената“ → ${r2.tema}`);
      }
    }
    expect(losho).toEqual([]);
  });
  it.each(BEZ_NISHKA)("без нишка: „%s“ → %s", (x, kluch) => {
    for (const [, k] of HORA) {
      const r = p.otgovori({ tekst: x }, NACHALO, k);
      expect(r.tema).toBe(kluch);
      expect(vsichko(r)).not.toMatch(ZABRANENO);
    }
  });
  it.each(BEZ_NISHKA_OSHTE)("без нишка: „%s“", (x) => {
    for (const [, k] of HORA) expect(vsichko(p.otgovori({ tekst: x }, NACHALO, k))).not.toMatch(ZABRANENO);
  });
});

/** Личното на партньора: само тук може да има „€“ и думата „демо“, но не и в готов текст за пращане. */
const NA_PARTNYORA = new Set(["moite-klienti", "moite-pari", "moyat-link", "link-sreshta", "statusi", "kolko-poluchavam", "smetachka", "koga-plashtate", "kak-plashtate", "materiali", "kolko-vreme-na-den"]);
const ZABRANENO_STROGO = /€|демо|тестов\S*\s+период|оферта\S* се прави|2 части|две части|на части/i;
const obeshtava = (r: Rezultat): boolean => {
  // тази тема казва точно обратното: „демото и тестовият период са за фирми“
  if (r.tema === KLUCH_BEZ_DEMO) return false;
  if (!NA_PARTNYORA.has(r.tema)) return ZABRANENO_STROGO.test(vsichko(r).replace(/„Обучение: без демо“/g, ""));
  return r.blokove.some((b) => b.vid === "gotov" && ZABRANENO_STROGO.test(b.tekst));
};
const STRANICHNI = [
  "kakvo predlagate na takuv chovek", "kakvo plashta", "kakvo sledva", "иска оферта", "прати ми оферта за него", "ценова оферта", "какви са условията", "какви са стъпките след това",
  "пита какво включва", "има ли абонамент", "колко му излиза", "2500 ли е", "иска да види отзиви", "записа се, какво следва", "а демо", "има ли тестов период", "на части може ли", "а на месец",
  "как работи програмата", "какво продавате", "кои са пакетите", "каза че няма пари", "ще си помисли", "моите клиенти", "моите пари", "моя линк", "благодаря", "абракадабра", "да", "а после",
  "фотограф е", "тя е маникюристка", "работи в един салон", "човек от екипа ще му звънне ли", "дай ми съобщение", "покана за среща", "иска да види как изглежда",
];
/** Третата реплика: след страничния въпрос питат пак за същия човек. */
const TRETI = ["иска оферта", "kakvo sledva", "а демо", "колко му излиза", "пита какво включва", "а тестов период"];

describe("знакът се пази през странични въпроси", () => {
  it.each([...OBUCHENIE_TEMI.map((x) => x.kluch), KLUCH_BEZ_DEMO, KLUCH_GARANCIA])("по две и три реплики след %s", (predi) => {
    const losho: string[] = [];
    for (const [ime, k] of HORA) {
      const s = p.otgovori({ kam: predi }, NACHALO, k).sastoyanie;
      for (const x of STRANICHNI) {
        const r = p.otgovori({ tekst: x }, s, k);
        if (obeshtava(r)) losho.push(`${ime} · „${x}“ → ${r.tema}`);
        for (const y of TRETI) {
          const r2 = p.otgovori({ tekst: y }, r.sastoyanie, k);
          if (obeshtava(r2)) losho.push(`${ime} · „${x}“, „${y}“ → ${r2.tema}`);
        }
      }
    }
    expect(losho).toEqual([]);
  });
  it("и след две странични реплики подред", () => {
    const losho: string[] = [];
    const s = p.otgovori({ kam: "obuchenie-bez-firma" }, NACHALO, VLYAZAL).sastoyanie;
    for (const x of STRANICHNI)
      for (const y of ["моите пари", "абракадабра", "как работи програмата", "kakvo plashta", "моя линк", "иска да види отзиви"]) {
        const s2 = p.otgovori({ tekst: y }, p.otgovori({ tekst: x }, s, VLYAZAL).sastoyanie, VLYAZAL).sastoyanie;
        for (const z of ["иска оферта", "kakvo sledva", "а тестов период"]) {
          const r = p.otgovori({ tekst: z }, s2, VLYAZAL);
          if (obeshtava(r)) losho.push(`„${x}“, „${y}“, „${z}“ → ${r.tema}`);
        }
      }
    expect(losho).toEqual([]);
  }, 30_000);
  it.each([
    ["иска оферта", "obuchenie-cena"], ["прати ми оферта за него", "obuchenie-cena"], ["ценова оферта", "obuchenie-cena"], ["колко му излиза", "obuchenie-cena"], ["има ли абонамент", "obuchenie-cena"],
    ["има ли такса за записване", "obuchenie-cena"], ["2500 ли е", "obuchenie-cena"], ["kakvo plashta", "obuchenie-cena"], ["а на месец", "obuchenie-cena"],
    ["пита какво включва", "obuchenie-kakvo-e"], ["kakvo predlagate na takuv chovek", "obuchenie-kakvo-e"], ["какво получава", "obuchenie-kakvo-e"],
    ["каза да", "obuchenie-sled-da"], ["какви са условията", "obuchenie-bez-firma"], ["иска да види отзиви", "obuchenie-bez-firma"], ["как работи програмата", "obuchenie-bez-firma"],
    ["а демо", KLUCH_BEZ_DEMO], ["а проба", KLUCH_BEZ_DEMO], ["а тестов период", KLUCH_BEZ_DEMO], ["има ли гаранция", KLUCH_GARANCIA],
  ])("в нишката „%s“ → %s, направо и след страничен въпрос", (x, kluch) => {
    for (const [, k] of HORA)
      for (const predi of ["obuchenie-bez-firma", "obuchenie-sled-da", "obuchenie-vapros-saloni"]) {
        const s = p.otgovori({ kam: predi }, NACHALO, k).sastoyanie;
        expect(p.otgovori({ tekst: x }, s, k).tema).toBe(kluch);
        expect(p.otgovori({ tekst: x }, p.otgovori({ tekst: "кога звъните" }, s, k).sastoyanie, k).tema).toBe(kluch);
      }
  });
  it.each(["човек без фирма иска оферта", "познат няма фирма, прати ми оферта за него", "chovek bez firma iska oferta"])("без нишка: „%s“ → цената на обучението", (x) => {
    for (const [, k] of HORA) expect(p.otgovori({ tekst: x }, NACHALO, k).tema).toBe("obuchenie-cena");
  });
});

describe("знакът пада само с бутон", () => {
  const redom = (nachalo: string, ...repliki: string[]): Rezultat => {
    let r = p.otgovori({ kam: nachalo }, NACHALO, VLYAZAL);
    for (const x of repliki) r = p.otgovori(x.startsWith("> ") ? { kam: x.slice(2) } : { tekst: x }, r.sastoyanie, VLYAZAL);
    return r;
  };
  // свободният текст не сваля знака: и ясното „има фирма“ само показва бутона, а минава се с него
  const YASNO = ["всъщност той има фирма", "оказа се че има фирма", "тя си има фирма", "питам за фирма", "за фирма", "това е фирма", "фирма е", "има бизнес", "ima firma"];
  it.each(YASNO)("„%s“ показва бутона и не сваля знака", (x) => {
    for (const nachalo of ["obuchenie-bez-firma", "obuchenie-sled-da", "obuchenie-cena", "obuchenie-vapros-saloni"]) {
      const r = redom(nachalo, x);
      expect(r.sastoyanie.bezFirma).toBe(true);
      expect(vsichko(r)).toMatch(/натисни „Питам за фирма“/);
      expect(vsichko(r)).not.toMatch(ZABRANENO);
      expect(r.butoni[0]).toMatchObject({ kam: "kakvo-prodavame", tekst: "Питам за фирма" });
      for (const sled of ["колко струва", "демо", "има ли тестов период", "оферта", "може ли на части"]) {
        const r2 = redom(nachalo, x, sled);
        expect(r2.sastoyanie.bezFirma, `${x} → ${sled}`).toBe(true);
        expect(vsichko(r2), `${x} → ${sled} → ${r2.tema}`).not.toMatch(ZABRANENO);
      }
      expect(redom(nachalo, x, "> kakvo-prodavame", "клиентът иска демо").tema).toBe("klient-iska-demo");
    }
  });
  it.each(["> kakvo-prodavame", "> klient-iska-demo"])("бутонът „%s“ го сваля", (x) => {
    for (const nachalo of ["obuchenie-bez-firma", "obuchenie-sled-da", "obuchenie-cena"]) {
      expect(redom(nachalo, x).sastoyanie.bezFirma).toBeUndefined();
      expect(vsichko(redom(nachalo, x, "клиентът иска демо"))).toMatch(/демо/i);
      expect(redom(nachalo, x, "клиентът иска демо").tema).toBe("klient-iska-demo");
      expect(redom(nachalo, x, "има ли тестов период").tema).toBe("test-period");
      expect(vsichko(redom(nachalo, x, "клиентът пита за цена"))).toMatch(/от 2\s?500\s€ без ДДС/i);
    }
  });
  // свободният текст не казва сигурно дали вече е за фирма: работното място на същия човек звучи по същия начин
  const NE_GADAE = [
    "друг въпрос: автосервиз с 4 работници иска демо", "а за счетоводна кантора с 5 души", "а ако е ресторант", "има салон с 3 служителки", "собственикът на салона не й дава", "работи за фирма в София",
    "за зъболекар", "автосервиз иска демо", "друг клиент", "друг клиент имам, фитнес зала", "а за фирма колко струва", "имам и собственик на хотел", "sobstvenik na magazin e", "тя е собственичка на салон",
    "за фирмата, в която работи, има ли демо", "за фирма работи, не е негова", "за фирмата на мъжа й ли трябва да плаща", "за фирма ли е обучението или и за хора", "за фирма не става дума, тя е сама",
    "собственик на салона е шефката й", "собственичка на салон й е леля й", "собственик на кантората му е баща му", "собственик на куче", "друг клиент на салона я препоръча",
    "друг клиент имам, пак е човек без нищо, учителка", "друг случай с нея: иска да плати на части", "друг клиент пита за обучението", "има фирма?", "за фирмата", "има фирма шефът й", "мисли да прави фирма",
    "регистрира си фирма миналата година", "ima firma li", "za firmata v koqto raboti", "имал фирма", "тя имала фирма", "имала малка фирма", "имала бизнес", "преди имала фирма", "имал е фирма, вече няма",
    "това е за фирми", "това за фирми е", "а това за фирми", "те са фирми", "за фирми ли е само", "фирма е работодателят й", "уж има фирма",
    "ама това е за фирма", "това е за фирма", "то е за фирма", "тя е за фирма", "всичко е бизнес", "то всичко е бизнес", "всичко си е бизнес", "то си е бизнес", "бил е фирма", "те имат фирма", "има фирма❓",
    "всъщност той има фирма", "оказа се че има фирма", "питам за фирма", "за фирма", "това е фирма", "има фирма?!", "а за фирма?", "ако има фирма", "мислех че има фирма", "тя има собствен салон", "салонът има ли нужда от демо", "хотел търси ли я за работа", "има ресторант до тях, там е сервитьорка", "мечтае да отвори салон",
    "напуска, шефът има ресторант", "магазинът иска ли нещо да плати", "сервизът пита дали може да учи в работно време", "салонът трябва ли да плаща за нея", "в квартала има салон, работи там",
    "персонален треньор е", "работник е във фабрика", "работи в екип", "а за салон", "салонът иска демо", "салонът е неин", "един хотел иска тест за две седмици",
  ];
  const ZA_FIRMI = /^(?:demota|ceni|plashtane-klient|klient-|test-period|paket-|bransh-|sa-|kp-|otstapka$|garancia$|kakvo-prodavame$|kak-raboti$|parvi-stapki$)/;
  it.each(NE_GADAE)("не гадае: „%s“ остава при човека без фирма", (x) => {
    for (const nachalo of ["obuchenie-bez-firma", "obuchenie-vapros-saloni", "obuchenie-sled-da", "obuchenie-cena"]) {
      for (const sled of [[], ["колко струва"], ["демо"], ["има ли тестов период"], ["оферта"], ["колко струва", "на части"]]) {
        const r = redom(nachalo, x, ...sled);
        const kade = `${nachalo} → ${x} → ${sled.join(" → ")}`;
        expect(r.sastoyanie.bezFirma, kade).toBe(true);
        expect(r.tema, kade).not.toMatch(ZA_FIRMI);
        expect(vsichko(r), kade).not.toMatch(/€|Да, има тестов период|2 части|демо за (?:Ва|фирмата|самата)|Това вече е за фирма/i);
      }
      // с бутона партньорът сам казва, че е фирма, и тогава отговорът е за фирми
      expect(redom(nachalo, x, "> kakvo-prodavame").sastoyanie.bezFirma, x).toBeUndefined();
      expect(redom(nachalo, x, "> kakvo-prodavame", "клиентът иска демо").tema, x).toBe("klient-iska-demo");
      expect(vsichko(redom(nachalo, x, "> kakvo-prodavame", "клиентът пита за цена")), x).toMatch(/от 2\s?500\s€ без ДДС/i);
    }
  });
  it.each(["автосервиз иска демо", "тя има собствен салон", "салонът има ли нужда от демо", "колко струва за салона й", "един хотел иска тест за две седмици", "друг клиент имам, фитнес зала", "собственик на хотел", "регистрира си фирма миналата година", "мисли да прави фирма", "има фирма шефът й"])("подсказва бутона „Питам за фирма“: „%s“", (x) => {
    const r = redom("obuchenie-vapros-saloni", x);
    expect(vsichko(r)).toMatch(/Още говорим за човек без фирма/);
    expect(r.butoni[0]).toMatchObject({ kam: "kakvo-prodavame", tekst: "Питам за фирма" });
  });
  it.each(["моите клиенти", "как да му пиша", "тя е фризьорка", "каза да"])("без излишна подсказка: „%s“", (x) =>
    expect(vsichko(redom("obuchenie-vapros-saloni", x))).not.toMatch(/Още говорим за човек без фирма/));
  it("демото за автосервиза излиза след бутона", () => expect(redom("obuchenie-sled-da", "> kakvo-prodavame", "друг въпрос: автосервиз с 4 работници иска демо").tema).toBe("klient-iska-demo"));
  it.each(["тя е фризьорка", "за фотограф", "работи в един салон", "е служител в голяма фирма", "човек от екипа ще му звънне ли", "вашата фирма къде е", "2 приятелки без фирма", "> moite-klienti", "> grupi-spam"])("„%s“ не го сваля", (x) =>
    expect(redom("obuchenie-bez-firma", x).sastoyanie.bezFirma).toBe(true));
  it("„а цената“ след демото за автосервиза е цената за фирми", () =>
    expect(vsichko(redom("obuchenie-sled-da", "> kakvo-prodavame", "друг въпрос: автосервиз с 4 работници иска демо", "а тестов период за него", "а цената"))).toMatch(/от 2\s?500\s€ без ДДС/i));
  it("„а ако няма фирма“ го връща", () => expect(redom("obuchenie-bez-firma", "а за салон", "колко струва", "а ако няма фирма", "иска демо").tema).toBe(KLUCH_BEZ_DEMO));
  it("„Нов разговор“ го сваля", () => expect(p.pozdrav(VLYAZAL).sastoyanie.bezFirma).toBeUndefined());
  it("за фирма знак няма", () => expect(p.otgovori({ tekst: "автосервиз иска демо" }, NACHALO, VLYAZAL).sastoyanie.bezFirma).toBeUndefined());
});

describe("дребните случаи около границата", () => {
  it.each(["Участвам без фирма, как ще получа комисионната", "без фирма, как се плаща комисионната", "има ли комисионна без фирма", "данъци без фирма как се плащат", "като партньор без фирма как ми плащате", "мога ли да участвам без фирма", "без фирма съм, мога ли да участвам", "нямам фирма, как ще ми платите"])("„%s“ е за парите на самия партньор", (x) => {
    const r = p.otgovori({ tekst: x }, NACHALO, VLYAZAL);
    expect(r.tema).toBe("kak-plashtate");
    expect(r.sastoyanie.bezFirma).toBeUndefined();
  });
  it.each(["колко взимам за човек без фирма", "каква комисионна имам за познат без фирма", "човек без фирма иска демо"])("„%s“ остава за човека", (x) =>
    expect(p.otgovori({ tekst: x }, NACHALO, VLYAZAL).sastoyanie.bezFirma).toBe(true));
  it("отговор на Ивайло от базата с цена в разговор за човек без фирма казва за кого е", () => {
    const dop = [{ vapros: "има ли тестов период за хотел", oshte: ["колко е пакетът за хотел"], otgovor: "Да, има тестов период, пакетът е 2500 € на 2 части." }];
    const s = p.otgovori({ kam: "obuchenie-bez-firma" }, NACHALO, GOST).sastoyanie;
    const r = p.otgovori({ tekst: "има ли тестов период за хотел" }, s, GOST, dop as never);
    expect(r.sastoyanie.bezFirma).toBe(true);
    if (/2500 €/.test(vsichko(r))) {
      expect(r.blokove[0]).toMatchObject({ vid: "tekst", tekst: expect.stringContaining("Това е за фирми. За човек без фирма") });
      expect(r.butoni[0]).toMatchObject({ kam: "obuchenie-bez-firma" });
    } else expect(vsichko(r)).not.toMatch(ZABRANENO);
    // извън нишката отговорът на Ивайло излиза както е
    const vun = p.otgovori({ tekst: "има ли тестов период за хотел" }, NACHALO, GOST, dop as never);
    expect(vsichko(vun)).not.toMatch(/Това е за фирми\. За човек без фирма/);
  });
  it("с „Това важи за фирми“ винаги върви и бутонът „Питам за фирма“", () => {
    let broi = 0;
    for (const nachalo of ["obuchenie-bez-firma", "obuchenie-vapros-saloni", "obuchenie-sled-da"]) {
      for (const x of ["как работи програмата", "първи стъпки", "какви съобщения има", "видеа от клиенти", "колежката работи в хотел и пита колко би струвало за хотела", "примери за работа"]) {
        const r = p.otgovori({ tekst: x }, p.otgovori({ kam: nachalo }, NACHALO, VLYAZAL).sastoyanie, VLYAZAL);
        if (!/Това важи за фирми\. За човек без фирма върви така/.test(vsichko(r))) continue;
        broi++;
        expect(r.butoni[0], x).toMatchObject({ kam: "kakvo-prodavame", tekst: "Питам за фирма" });
        expect(r.sastoyanie.bezFirma, x).toBe(true);
      }
    }
    expect(broi).toBeGreaterThan(0);
  });
  it.each(["Автосервизът няма фирма за реклама, иска оферта", "хотелът няма фирма за поддръжка на сайта, колко струва", "собственикът на автосервиза няма фирма за сайта, може ли демо"])("„%s“ вдига знака, но показва пътя към фирмите", (x) => {
    const r = p.otgovori({ tekst: x }, NACHALO, VLYAZAL);
    expect(r.sastoyanie.bezFirma).toBe(true);
    expect(vsichko(r)).not.toMatch(ZABRANENO);
    expect(vsichko(r)).toMatch(/Разбрах го като въпрос за човек без фирма/);
    expect(r.butoni[0]).toMatchObject({ kam: "kakvo-prodavame", tekst: "Питам за фирма" });
    expect(p.otgovori({ tekst: "клиентът иска оферта" }, p.otgovori({ kam: "kakvo-prodavame" }, r.sastoyanie, VLYAZAL).sastoyanie, VLYAZAL).tema).toBe("klient-iska-oferta");
  });
  it.each(["човек без фирма иска демо", "маникюристка без фирма пита за цена", "които нямат фирма получават ли демо"])("„%s“ не получава излишната подсказка", (x) =>
    expect(vsichko(p.otgovori({ tekst: x }, NACHALO, VLYAZAL))).not.toMatch(/Разбрах го като въпрос за човек без фирма/));
});

describe("ясната новина, че фирма няма", () => {
  const NYAMA = ["той няма фирма", "няма фирма", "фирма няма", "няма бизнес", "всъщност няма фирма", "няма фирма, сбърках", "оказа се че няма фирма", "тя няма никаква фирма", "без фирма е",
    "студент е", "студентка е", "безработна е", "пенсионер е", "на трудов договор е", "тя е на трудов договор", "физическо лице е", "той е без фирма", "toi nqma firma", "student e"];
  it.each(NYAMA)("„%s“ като първа реплика вдига знака и отваря менюто", (x) => {
    for (const [, k] of HORA) {
      const r = p.otgovori({ tekst: x }, NACHALO, k);
      expect(r.tema).toBe("obuchenie-bez-firma");
      expect(r.sastoyanie.bezFirma).toBe(true);
      expect(vsichko(r)).toMatch(/^\s*Щом няма фирма, важи това/);
      expect(vsichko(r)).not.toMatch(ZABRANENO);
      for (const y of ["иска демо", "колко струва", "има ли тестов период", "оферта", "може ли на части"]) {
        const r2 = p.otgovori({ tekst: y }, r.sastoyanie, k);
        expect(r2.sastoyanie.bezFirma, `„${x}“, „${y}“ → ${r2.tema}`).toBe(true);
        expect(vsichko(r2), `„${x}“, „${y}“ → ${r2.tema}`).not.toMatch(ZABRANENO);
      }
    }
  });
  it.each(NYAMA.slice(0, 6))("„%s“ след разговор за фирма го вдига пак", (x) => {
    const s = p.otgovori({ kam: "kakvo-prodavame" }, p.otgovori({ kam: "obuchenie-bez-firma" }, NACHALO, VLYAZAL).sastoyanie, VLYAZAL).sastoyanie;
    expect(s.bezFirma).toBeUndefined();
    const r = p.otgovori({ tekst: x }, s, VLYAZAL);
    expect(r.tema).toBe("obuchenie-bez-firma");
    expect(p.otgovori({ tekst: "колко струва" }, r.sastoyanie, VLYAZAL).tema).toBe("obuchenie-cena");
  });
  it.each(["нямам фирма", "аз нямам фирма, мога ли да участвам", "студент съм", "студент съм, мога ли да участвам", "на трудов договор съм", "безработен съм", "пенсионер съм, става ли"])("„%s“ е за самия партньор", (x) => {
    const r = p.otgovori({ tekst: x }, NACHALO, VLYAZAL);
    expect(r.tema).not.toMatch(/^obuchenie-/);
    expect(r.sastoyanie.bezFirma).toBeUndefined();
  });
  it.each(["собственикът е студент", "фирмата няма сайт", "няма време за фирмата", "клиентът няма фирмен имейл", "студентите му са клиенти", "студент", "пенсионер", "безработен", "без фирма", "физическо лице", "само физическо лице", "на трудов договор"])("„%s“ не е тази новина", (x) => expect(vsichko(p.otgovori({ tekst: x }, NACHALO, VLYAZAL))).not.toMatch(/^\s*Щом няма фирма/));
});

describe("„салон“ в нишката е за същия човек", () => {
  const redom = (nachalo: string, ...repliki: string[]): Rezultat => {
    let r = p.otgovori({ kam: nachalo }, NACHALO, VLYAZAL);
    for (const x of repliki) r = p.otgovori({ tekst: x }, r.sastoyanie, VLYAZAL);
    return r;
  };
  const ZA_FIRMI_TEMI = /^(?:demota|ceni|plashtane-klient|klient-|test-period|paket-|bransh-|sa-|kp-|otstapka$|garancia$)/;
  const SALONI = ["демо за салони", "цена за салони", "да му пратя ли демото на салона", "da mu pratq li demoto na salona", "тя пита за цена за салони", "оферта за салона"];
  it.each(OBUCHENIE_TEMI.map((x) => x.kluch))("след %s", (predi) => {
    for (const x of SALONI) {
      for (const sled of [[], ["колко струва"], ["колко струва", "на части"], ["да му пратя ли ценоразписа"]]) {
        const r = redom(predi, x, ...sled);
        expect(r.sastoyanie.bezFirma, `${predi} → ${x} → ${sled.join(" → ")}`).toBe(true);
        expect(r.tema, `${predi} → ${x} → ${sled.join(" → ")}`).not.toMatch(ZA_FIRMI_TEMI);
        expect(vsichko(r), `${predi} → ${x} → ${sled.join(" → ")}`).not.toMatch(/€|тестов период|2 части|демо за (?:Ва|фирмата|самата)/i);
      }
    }
  });
  it("и след „в чужд салон, без фирма“", () => {
    const r = redom("obuchenie-vapros-saloni", "тя е фризьорка в чужд салон, без фирма", "демо за салони", "колко струва", "на части");
    expect(r.sastoyanie.bezFirma).toBe(true);
    expect(vsichko(r)).not.toMatch(/€|2 части/);
  });
  const RABOTNO_MYASTO = [
    "колко струва за салона й", "kolko struva za salona i", "колко струва за салон", "какво демо има за салон", "тестов период за кабинет", "отстъпка за салони", "ценоразпис салон",
    "в салона питат за цена", "продавачка е в магазин", "сервитьор в ресторант", "наема стол в салон", "зъболекарски асистент в клиника", "стажант в адвокатска кантора",
    "фризьорка от салона до нас", "чиракува в ателие", "салонът й иска оферта", "салони", "тя няма собствен салон", "гаранция за салона", "пакетите за салони",
  ];
  it.each(RABOTNO_MYASTO)("работното място не е фирма: „%s“", (x) => {
    for (const predi of ["obuchenie-vapros-saloni", "obuchenie-poznat", "obuchenie-sled-da"]) {
      for (const sled of [[], ["колко струва"], ["демо"], ["колко струва", "на части"], ["има ли тестов период"]]) {
        const r = redom(predi, x, ...sled);
        const kade = `${predi} → ${x} → ${sled.join(" → ")}`;
        expect(r.sastoyanie.bezFirma, kade).toBe(true);
        expect(r.tema, kade).not.toMatch(ZA_FIRMI_TEMI);
        expect(vsichko(r), kade).not.toMatch(/€|Да, има тестов период|2 части|демо за (?:Ва|фирмата|самата)/i);
      }
    }
  });
  it("клиент на партньора с име като бранш си излиза по име", () => {
    const chisla = { klienti: 1, vPregovori: 1, zatvoreni: 0, procent: 10, nachisleno: 0, izplateno: 0, zaIzplashtane: 0, posledni: [{ ime: "Салон Пример", status: "В разговор с екипа", vid: "v_pregovori", komisiona: null }], linkove: 1, otvaryania: 0 };
    const k = { ...VLYAZAL, chisla } as unknown as Kontekst;
    let r = p.otgovori({ kam: "obuchenie-poznat" }, NACHALO, k);
    r = p.otgovori({ tekst: "какво става със Салон Пример" }, r.sastoyanie, k);
    expect(r.tema).toBe("moite-klienti");
    expect(vsichko(r)).toMatch(/Салон Пример/);
    expect(r.sastoyanie.bezFirma).toBe(true);
  });
  it("никой свободен текст не обявява преход към фирма", () => {
    for (const x of ["оказа се че има фирма", "питам за фирма", "това е за фирма", "всичко е бизнес", "те имат фирма", "собственик на салона е шефката й", "друг клиент имам, автосервиз", "салонът иска демо"])
      expect(vsichko(redom("obuchenie-vapros-saloni", x)), x).not.toMatch(/Щом има фирма|Това вече е за фирма/);
  });
  it.each(["klient-iska-demo", "ceni", "test-period"])("бутон към тема за фирми (%s) сваля знака и го казва", (kluch) => {
    const r = p.otgovori({ kam: kluch }, redom("obuchenie-vapros-saloni").sastoyanie, VLYAZAL);
    expect(r.sastoyanie.bezFirma).toBeUndefined();
    expect(vsichko(r)).toMatch(/Това вече е за фирма/);
  });
  it.each(["kakvo-prodavame", "kak-raboti", "parvi-stapki", "samo-pisane"])("и бутонът към „%s“ го казва", (kluch) => {
    const r = p.otgovori({ kam: kluch }, redom("obuchenie-vapros-saloni").sastoyanie, VLYAZAL);
    expect(r.sastoyanie.bezFirma).toBeUndefined();
    expect(vsichko(r)).toMatch(/^\s*Това вече е за фирма/);
  });
  it("„Какво става след записа“ по бутон дава отговора за човек без фирма", () => {
    for (const verig of [["akademia", "zapishi-klient", "sled-zapisa"], ["link-sreshta", "sled-zapisa"], ["sled-zapisa"]]) {
      for (const [, k] of HORA) {
        let r = p.otgovori({ kam: "obuchenie-bez-firma" }, NACHALO, k);
        for (const kluch of verig) r = p.otgovori({ kam: kluch }, r.sastoyanie, k);
        expect(r.tema).toBe("obuchenie-sled-da");
        expect(r.sastoyanie.bezFirma).toBe(true);
        expect(vsichko(r)).not.toMatch(ZABRANENO);
        expect(p.otgovori({ tekst: "демо" }, r.sastoyanie, k).tema).toBe(KLUCH_BEZ_DEMO);
      }
    }
  });
  it("извън нишката „Какво става след записа“ си е за фирми", () => expect(p.otgovori({ kam: "sled-zapisa" }, NACHALO, VLYAZAL).tema).toBe("sled-zapisa"));
  it.each(["фрийлансър без фирма иска обучение", "братовчед ми е студент, няма фирма, става ли за обучението", "колега без фирма пита за курс по изкуствен интелект"])("първа реплика „%s“ отваря менюто за хора без фирма", (x) => {
    const r = p.otgovori({ tekst: x }, NACHALO, VLYAZAL);
    expect(r.tema).toBe("obuchenie-bez-firma");
    expect(r.sastoyanie.bezFirma).toBe(true);
  });
  it.each(["на три части", "дай ми число", "how much does it cost", "кажи ми една сума да й кажа"])("„%s“ в нишката → цената на обучението", (x) => expect(redom("obuchenie-sled-da", x).tema).toBe("obuchenie-cena"));
  it.each(["trial ima li", "ясно, а тестът", "имате ли примерен бот да му дам"])("„%s“ в нишката → без демо", (x) => expect(redom("obuchenie-sled-da", x).tema).toBe(KLUCH_BEZ_DEMO));
});

describe("личното на партньора излиза и в нишката", () => {
  it.each([["моите клиенти", "moite-klienti"], ["моите пари", "moite-pari"], ["колко съм изкарал", "moite-pari"], ["моя линк", "moyat-link"], ["искам да говоря с Ивайло", "chovek"], ["здравей", "zdravei"]])("„%s“ → %s", (x, kluch) => {
    const s = p.otgovori({ kam: "obuchenie-bez-firma" }, NACHALO, VLYAZAL).sastoyanie;
    expect(p.otgovori({ tekst: x }, s, VLYAZAL).tema).toBe(kluch);
    expect(p.otgovori({ tekst: x }, p.otgovori({ tekst: "а демо" }, s, VLYAZAL).sastoyanie, VLYAZAL).tema).toBe(kluch);
  });
  it("линкът е вътре, готовата покана с демо не е", () => {
    const r = p.otgovori({ tekst: "моя линк" }, p.otgovori({ kam: "obuchenie-bez-firma" }, NACHALO, VLYAZAL).sastoyanie, VLYAZAL);
    expect(r.blokove).toContainEqual(expect.objectContaining({ vid: "link", url: VLYAZAL.linkPrezentacia }));
    expect(r.blokove.some((b) => b.vid === "gotov")).toBe(false);
  });
});

describe("мрежата не пречи на останалото", () => {
  const sled = (kluch: string, x: string) => p.otgovori({ tekst: x }, p.otgovori({ kam: kluch }, NACHALO, VLYAZAL).sastoyanie, VLYAZAL);
  it.each([
    // за обученията процентът е същият (решение 3 на Ивайло от 27.12.2026), но сметка по сума тук няма
    ["obuchenie-cena", "колко взимам от 3900", "akademia"],
    ["obuchenie-cena", "колко взимам аз", "akademia"],
    ["obuchenie-bez-firma", "а за фирма колко струва", "obuchenie-cena"],
    ["obuchenie-sled-da", "собственик на хотел", "obuchenie-bez-firma"],
  ])("след %s „%s“ → %s", (predi, x, kluch) => expect(sled(predi, x).tema).toBe(kluch));
  it("бутонът си остава бутон: натиснатата тема се отваря", () => {
    const s = p.otgovori({ kam: "obuchenie-bez-firma" }, NACHALO, VLYAZAL).sastoyanie;
    expect(p.otgovori({ kam: "klient-iska-demo" }, s, VLYAZAL).tema).toBe("klient-iska-demo");
  });
  it.each([["клиентът иска демо", "klient-iska-demo"], ["има ли тестов период", "test-period"], ["иска отстъпка", "otstapka"], ["има ли гаранция", "garancia"], ["аз нямам фирма как ще ми платите", "kak-plashtate"]])("за фирма „%s“ → %s", (x, kluch) =>
    expect(p.otgovori({ tekst: x }, NACHALO, VLYAZAL).tema).toBe(kluch));
});

describe("въпросите за човека не отиват при фирмите или при партньора", () => {
  const VSICHKI = [...OBUCHENIE_TEMI.map((x) => x.kluch), KLUCH_BEZ_DEMO, KLUCH_GARANCIA];
  const REPLIKI: [string, string][] = [
    ["колко ми плащате за него", "akademia"], ["колко ми плащате", "akademia"], ["колко ще ми платите за нея", "akademia"], ["колко взимам за него", "akademia"], ["имам ли комисионна от нея", "akademia"], ["kolko mi plashtate za nego", "akademia"],
    ["колко ще ми платите вие на мен за него ако тръгне на обучението", "akademia"],
    ["ще й направите ли сайт", KLUCH_BEZ_DEMO], ["колко струва сайт за нея", KLUCH_BEZ_DEMO], ["какви са условията за плащане", "obuchenie-cena"],
  ];
  const razgovor = (k: Kontekst, ...repliki: string[]): Rezultat[] => {
    let s = NACHALO;
    return repliki.map((x) => {
      const r = p.otgovori(x.startsWith("> ") ? { kam: x.slice(2) } : { tekst: x }, s, k);
      s = r.sastoyanie;
      return r;
    });
  };
  const posleden = (k: Kontekst, ...repliki: string[]): Rezultat => razgovor(k, ...repliki).at(-1)!;
  const kamove = (r: Rezultat): string[] => r.butoni.flatMap((b) => b.kam ?? []);

  it.each(VSICHKI)("след %s", (predi) => {
    for (const [, k] of HORA)
      for (const [x, kluch] of REPLIKI) {
        const r = posleden(k, `> ${predi}`, x);
        expect(`${x} → ${r.tema}`).toBe(`${x} → ${kluch}`);
        // решение 3 (27.12.2026): процентът на партньора за обученията се казва, сума в евро и сметка за фирми не
        expect(vsichko(r).replace("10 % от платената сума без ДДС", "")).not.toMatch(/€|10 %/);
      }
  });
  it("и след „моите пари“ комисионната „за него“ не е тази за фирмите", () => expect(posleden(VLYAZAL, "> obuchenie-poznat", "моите пари", "колко ми плащате за него").tema).toBe("akademia"));
  it.each(["има ли договор за него", "сертификат получава ли", "диплома дават ли"])("„%s“: в условията не пише", (x) => {
    for (const [, k] of HORA) {
      const r = posleden(k, "> obuchenie-poznat", x);
      expect(vsichko(r)).toMatch(/в условията това не пише/);
      expect(r.butoni[0].deistvie?.vid).toBe("ivailo");
    }
  });
  it.each(["презентация ще има ли", "материали за нея", "> materiali"])("„%s“ води към текстовете за обучението", (x) => {
    for (const [, k] of HORA) {
      const r = posleden(k, "> obuchenie-poznat", x);
      expect(r.tema).toBe("materiali");
      expect(vsichko(r)).not.toMatch(/демо/i);
      expect(kamove(r)).toEqual(["obuchenie-stapka-1", "obuchenie-sled-da", "obuchenie-bez-firma"]);
    }
    expect(posleden(VLYAZAL, "> obuchenie-poznat", x).butoni[0].deistvie).toEqual({ vid: "stranica", adres: "/afiliat/materiali#obuchenie" });
  });
  it("извън нишката „Материали“ си е пълният списък", () => expect(kamove(posleden(VLYAZAL, "> materiali"))).toContain("demota"));
  it.each(["моя линк", "> moyat-link"])("„%s“: без обещано готово съобщение и без бутони за фирми", (x) => {
    const r = posleden(VLYAZAL, "> obuchenie-vapros-saloni", x);
    expect(vsichko(r)).toMatch(/Текстът за обучението е в бутона отдолу/);
    expect(vsichko(r)).not.toMatch(/готовото съобщение/);
    expect(r.blokove).toContainEqual(expect.objectContaining({ vid: "link", url: VLYAZAL.linkPrezentacia }));
    for (const kluch of ["nov-link", "saobshtenia"]) expect(kamove(r)).not.toContain(kluch);
    expect(kamove(r)[0]).toBe("obuchenie-sled-da");
    // за фирма отговорът си е същият
    expect(kamove(posleden(VLYAZAL, x))).toEqual(expect.arrayContaining(["nov-link", "saobshtenia"]));
  });
  it.each(["оказа се че има фирма", "всъщност тя си има фирма", "има фирма", "той има фирма", "okaza se che ima firma"])("„%s“ се разбира, показва бутона и знакът остава", (x) => {
    for (const [, k] of HORA) {
      const r = posleden(k, "> obuchenie-poznat", x);
      expect(r.razbran).toBe(true);
      expect(r.blokove[0]).toMatchObject({ vid: "tekst", tekst: expect.stringContaining("натисни „Питам за фирма“") });
      expect(r.butoni[0]).toMatchObject({ kam: "kakvo-prodavame" });
      expect(r.sastoyanie.bezFirma).toBe(true);
      expect(posleden(k, "> obuchenie-poznat", x, "а цената").tema).toBe("obuchenie-cena");
      expect(posleden(k, "> obuchenie-poznat", x, "> kakvo-prodavame", "а цената").tema).toBe("klient-pita-cena");
    }
  });
  it("шофьорът на такси без фирма не води към бранша", () => {
    for (const r of razgovor(VLYAZAL, "приятелят ми е шофьор на такси без фирма и иска да учи ai", "колко време е обучението", "а колко пари"))
      expect(kamove(r).filter((x) => x.startsWith("bransh-"))).toEqual([]);
  });
});
