// @vitest-environment node
import { describe, expect, it } from "vitest";
import { evro, komisiona, MIN_CENA } from "@/lib/site/targovci";
import { GOST, KLUCH_NERAZBRAN, NACHALO, pomoshtnik, type Kontekst, type Rezultat, type Sastoyanie } from "./index";

/* Цели разговори с истинската база: кратките продължения се четат според последната тема. */

const NOV: Kontekst = { vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", grad: null, linkPrezentacia: "https://promarketing.pw/r/prim1", linkNachalo: null, chisla: null };
const S_KLIENTI: Kontekst = {
  ...NOV,
  chisla: {
    klienti: 4, vPregovori: 2, zatvoreni: 1, procent: 10, nachisleno: 250, izplateno: 0, zaIzplashtane: 250, linkove: 1, klikove: 3,
    posledni: [
      { ime: "Петър", status: "Има среща", vid: "sreshta", komisiona: null },
      { ime: "Салон Пример", status: "Има оферта", vid: "oferta", komisiona: null },
      { ime: "Иван Първи", status: "Отказа се", vid: "otkaz", komisiona: null },
      { ime: "Иван Втори", status: "Има среща", vid: "sreshta", komisiona: null },
    ],
  },
};

function razgovor(redove: string[], k: Kontekst = NOV): Rezultat[] {
  let s: Sastoyanie = pomoshtnik.pozdrav(k).sastoyanie;
  return redove.map((x) => {
    const r = pomoshtnik.otgovori(x.startsWith("> ") ? { kam: x.slice(2) } : { tekst: x }, s, k);
    s = r.sastoyanie;
    return r;
  });
}
const posleden = (redove: string[], k?: Kontekst): Rezultat => razgovor(redove, k).at(-1)!;
const tekst = (r: Rezultat): string => r.blokove.map((b) => (b.vid === "tekst" || b.vid === "gotov" ? b.tekst : "redove" in b ? JSON.stringify(b.redove) : "")).join("\n");
const kamove = (r: Rezultat): string[] => r.butoni.flatMap((b) => b.kam ?? []);

describe("кратко продължение → тема според разговора", () => {
  it.each([
    ["zapishi-klient", "а после", "sled-zapisa"],
    ["klient-kaza-da", "и след това", "sled-zapisa"],
    ["moyat-link", "a posle kakvo", "sled-zapisa"],
    ["devetdeset-dni", "а след това", "devetdeset-dni"],
    ["zapishi-klient", "а кога", "koga-zvanite"],
    ["klient-ne-vdiga", "а кога ще звъннат", "koga-zvanite"],
    ["sa-pokana-sreshta", "а може ли да го сменя", "promyana-tekst"],
    ["kolko-poluchavam", "а кога", "koga-plashtate"],
    ["koga-plashtate", "а как", "kak-plashtate"],
    ["klient-pita-cena", "а месечно", "kp-ednokratno"],
    ["kp-skapo", "a mesechno?", "kp-ednokratno"],
    ["kolko-poluchavam", "на месец ли", "mesechno"],
    ["kolko-moga", "а реално", "kolko-stavat-klienti"],
    ["pr-kameri", "а колко", "klient-pita-cena"],
    ["bransh-hoteli", "колко", "klient-pita-cena"],
    ["klient-pita-cena", "а аз колко", "kolko-poluchavam"],
    ["sa-poznat", "друго", "sa-poznat-sreshta"],
    ["sa-poznat", "дай още един", "sa-poznat-sreshta"],
    ["sa-poznat", "друго съобщение", "saobshtenia"],
    ["postove", "друг", "post-obazhdania"],
    ["post-obazhdania", "още един", "post-oferti"],
    ["sa-pokana-sreshta", "на ти", "sa-poznat-sreshta"],
    ["sa-poznat", "а на Вие", "sa-pokana-sreshta"],
    ["sa-poznat", "а за хотел", "sa-poznat"],
    ["postove", "а за строители", "postove"],
    ["imeil", "а за хотел", "imeil"],
    ["klient-pita-cena", "договор има ли", "kp-dogovor-faktura"],
    ["kp-ima-programa", "а ще трябва ли да я маха", "ima-sistema"],
    ["kp-skapo", "и какво да му пиша ако каже че няма време", "kp-nyama-vreme"],
    ["zapishi-klient", "какво да му пиша преди срещата", "videa-otzivi"],
    ["kade-tarsya", "а във фейсбук", "postove"],
    ["kak-raboti", "ако каже да", "klient-kaza-da"],
  ])("след %s „%s“ → %s", (predi, x, tema) => expect(posleden([`> ${predi}`, x]).tema).toBe(tema));

  it("минава през „не разбрах“ и „благодаря“", () => {
    expect(posleden(["> zapishi-klient", "баница със сирене", "а кога"]).tema).toBe("koga-zvanite");
    expect(posleden(["> kolko-poluchavam", "благодаря", "а кога"]).tema).toBe("koga-plashtate");
  });
  it("браншът се сменя и остава бутон към него", () => {
    const r = posleden(["> sa-poznat", "а за хотел"]);
    expect(r.sastoyanie.bransh).toBe("hoteli");
    expect(kamove(r)).toContain("bransh-hoteli");
    expect(posleden(["а за хотел"]).tema).toBe("bransh-hoteli");
  });
});

describe("не хванах", () => {
  it("кратко след тема пита за нея, без да праща при Ивайло", () => {
    const [, a, b, c] = razgovor(["> koga-plashtate", "шушу мушу", "буба лаба", "мрън мрън"]);
    expect(tekst(a)).toBe("Не хванах. Още за „Кога получавам парите“ ли питаш?");
    expect(a).toMatchObject({ tema: KLUCH_NERAZBRAN, razbran: false });
    expect(a.butoni.at(-1)?.deistvie?.vid).toBe("ivailo");
    expect(a.butoni.some((x) => x.glaven)).toBe(false);
    expect(tekst(b)).not.toBe(tekst(a));
    expect(c.butoni[0]).toMatchObject({ glaven: true, deistvie: { vid: "ivailo" } });
  });
  it("„да“ след това дава темите ѝ", () => expect(tekst(posleden(["> koga-plashtate", "шушу мушу", "да"]))).toBe("Кое от тези?"));
  it("дълъг нов въпрос си остава за Ивайло", () => expect(tekst(posleden(["> koga-plashtate", "къде мога да купя евтини зимни обувки за планина"]))).not.toContain("Не хванах"));
  it("същата тема след „не хванах“ е пак същата", () => {
    const r = razgovor(["> saobshtenia", "шушу мушу", "дай ми съобщение"]);
    expect(tekst(r[2])).not.toBe(tekst(r[0]));
  });
});

describe("по-кратко, не разбрах, не това", () => {
  it("по-кратко след готов текст дава по-къс от същия вид, никога напомнянето", () => {
    const r = posleden(["> sa-poznat", "по-кратко"]);
    const parvi = posleden(["> sa-poznat"]).blokove.find((b) => b.vid === "gotov");
    const kratak = r.blokove.find((b) => b.vid === "gotov");
    if (kratak?.vid === "gotov" && parvi?.vid === "gotov") expect(kratak.tekst.length).toBeLessThan(parvi.tekst.length);
    else expect(tekst(r)).toContain("Скъси го");
    expect(tekst(r)).not.toContain("Напомняне след");
    expect(kamove(r)).toContain("promyana-tekst");
  });
  it.each(["по-просто", "не разбрах", "по-кратко"])("след цена „%s“ е едно изречение за клиента", (x) => {
    expect(tekst(posleden(["> klient-pita-cena", x]))).toBe(`Кажи му: „От ${evro(MIN_CENA)} без ДДС, на 2 части. Точната цена е в офертата, след безплатната консултация.“`);
  });
  it("не разбрах повтаря последното накратко, а в началото обяснява програмата", () => {
    const r = razgovor(["> koga-plashtate", "нищо не разбрах"]);
    expect(r[1].tema).toBe("koga-plashtate");
    expect(tekst(r[1]).length).toBeLessThan(tekst(r[0]).length);
    expect(posleden(["не разбрах"]).tema).toBe("kak-raboti");
  });
  it.each(["не ме разбра", "не това питах"])("„%s“ не се брои за „не разбрах“", (x) => expect(tekst(posleden(["> koga-plashtate", x]))).not.toContain("Казано накратко"));
  it("не това и друго питам предлагат, вместо да се откажат", () => {
    expect(tekst(posleden(["> klient-pita-cena", "не това"]))).toBe("Какво търсиш?");
    expect(tekst(posleden(["> klient-pita-cena", "друго питам"]))).toContain("Кажи какво търсиш");
  });
  it("кратко начало не остава само „Честито!“", () => expect(tekst(posleden(["> kakvo-sled-sdelkata", "не разбрах"])).split("\n")[1].length).toBeGreaterThan(25));
});

describe("да", () => {
  it("след меню пита кой случай", () => expect(tekst(posleden(["> saobshtenia", "да"]))).toBe("Кой от случаите е твоят?"));
  it.each([["къде да търся клиенти"], ["дай ми съобщение"]])("след повторено „%s“ отваря бутона, който се вижда", (x) => {
    const r = razgovor([x, x, "да"]);
    const glaven = r[1].butoni.find((b) => b.glaven);
    expect(r[1].sastoyanie.pak).toBe(true);
    if (glaven?.kam) expect(r[2].tema).toBe(glaven.kam);
    else if (glaven) expect(tekst(r[2])).toContain(glaven.tekst);
    else expect(kamove(r[2])).toEqual(kamove(r[1]));
  });
  it("„pak“ отпада при друга тема", () => expect(posleden(["дай ми съобщение", "дай ми съобщение", "> kolko-poluchavam"]).sastoyanie.pak).toBeUndefined());
});

describe("отказалият клиент", () => {
  it.each(["кога да му звънна пак", "а може ли да пробвам пак с него", "какво да му пиша"])("„%s“ не дава текст за пращане", (x) => {
    const r = posleden(["клиентът ми каза не", "> moite-klienti", x]);
    expect(r.tema).toBe("klient-otkaza");
    expect(r.blokove.some((b) => b.vid === "gotov")).toBe(false);
  });
  it("не се настоява", () => expect(tekst(posleden(["казва не ме интересува", "а ако настоявам"]))).toContain("Не настоявай"));
  it("нов бранш или запис отменя отказа", () => {
    expect(posleden(["клиентът ми каза не", "имам познат с автосервиз"]).sastoyanie.otkazal).toBeUndefined();
    expect(posleden(["клиентът ми каза не", "> zapishi-klient"]).sastoyanie.otkazal).toBeUndefined();
  });
});

describe("гостът се записва сам", () => {
  it.each(["добре, къде се записвам", "ок как се записвам", "iskam da se zapisha"])("„%s“ → registracia", (x) => expect(posleden([x], GOST).tema).toBe("registracia"));
  it("а после са първите стъпки", () => expect(posleden(["ок как се записвам", "а после"], GOST).tema).toBe("parvi-stapki"));
  it("„искам да започна“ е за него, а не за клиента", () => {
    expect(posleden(["искам да започна"], GOST).tema).toBe("parvi-stapki");
    expect(posleden(["искам да почна"]).tema).toBe("parvi-stapki");
  });
  it("клиент се записва другаде", () => expect(posleden(["как да запиша клиент"], GOST).tema).toBe("zapishi-klient"));
});

describe("голите суми и продължението на сметката", () => {
  it.each(["5000", "5000 евро", "5000 лв", "1000", "9000", "10000", "12000", "3 900 €", "5 000 €", "5к", "5000лв", "а от 3900", "сделка за 5 000 €"])("„%s“ е сметка", (x) => {
    expect(posleden([x], GOST).tema).toBe("smetachka");
    expect(posleden(["> smetachka", x], GOST).tema).toBe("smetachka");
  });
  it.each(["5", "123"])("„%s“ без разговор за пари не е", (x) => expect(posleden([x], GOST).tema).not.toBe("smetachka"));
  it("„а за 5 сделки“ след сметачката", () => expect(posleden(["> smetachka", "а за 5 сделки"], GOST).tema).toBe("smetachka"));
  it("помни сумата и броя", () => {
    expect(tekst(posleden(["от 5000 колко получавам", "а за 3"], GOST))).toContain(evro(1500));
    expect(tekst(posleden(["ако доведа 3 клиента", "по 3900"], GOST))).toContain(evro(1170));
  });
  it("10 клиента на поддръжка са по поддръжката, не по минимума", () => {
    const r = posleden(["> smetachka", "10 клиента на поддръжка"], GOST);
    expect(tekst(r)).toContain(`${evro(50)} на месец от 10 клиенти`);
    expect(tekst(r)).toContain(`${evro(komisiona(1800))} на месец от клиент`);
  });
  it("сделка и месечно са на два реда, без общ сбор", () => {
    const r = posleden(["> smetachka", "сделка за 3900 и 50 евро на месец"], GOST);
    expect(r.blokove.find((b) => b.vid === "chisla")).toEqual({ vid: "chisla", redove: [{ etiket: "Веднъж, от сделката", stoinost: evro(390) }, { etiket: "На месец, докато клиентът плаща", stoinost: evro(5) }] });
    expect(tekst(r)).not.toContain(evro(395));
  });
  it("общата сума се смята веднъж, а „за“ казва по колко всяка", () => {
    expect(tekst(posleden(["> smetachka", "3 сделки за общо 10000"], GOST))).toContain(`3 сделки за общо ${evro(10000)}`);
    expect(tekst(posleden(["> smetachka", "3 сделки за 3900"], GOST))).toContain(`Смятам по ${evro(3900)} всяка.`);
  });
  it("за година няма обещание", () => expect(tekst(posleden(["> kolko-poluchavam", "колко прави за година"], GOST))).not.toMatch(/ще изкараш|ще спечелиш/i));
});

describe("клиент по име", () => {
  it("показва само него", () => {
    const r = posleden(["> moite-klienti", "a petar"], S_KLIENTI);
    expect(r.tema).toBe("moite-klienti");
    expect(tekst(r)).toContain("Петър: Има среща");
    expect(tekst(r)).toContain("Денят и часът са в „Моите клиенти“.");
    expect(tekst(r)).not.toContain("Салон");
    expect(JSON.stringify(r.sastoyanie)).not.toContain("Петър");
  });
  it("двама с едно име: пита кой", () => expect(tekst(posleden(["а Иван"], S_KLIENTI))).toMatch(/Иван Първи.*Иван Втори/));
  it("„салон“ е клиентът само в разговор за клиенти или с цялото име", () => {
    expect(posleden(["салон"], S_KLIENTI).tema).toBe("bransh-krasota");
    expect(posleden(["> moite-klienti", "а салонът"], S_KLIENTI).tema).not.toBe(KLUCH_NERAZBRAN);
    expect(tekst(posleden(["салон пример"], S_KLIENTI))).toContain("Салон Пример: Има оферта");
  });
  it("гостът и новият нямат такива", () => expect(posleden(["Петър"], GOST).tema).not.toBe("moite-klienti"));
});

describe("ресторантът се помни, макар да го няма в списъка", () => {
  it("за демото и за предложението", () => {
    expect(tekst(posleden(["имам познат с ресторант", "и демо има ли"]))).toContain("ресторант");
    expect(posleden(["имам познат с ресторант", "какво да му предложа"]).tema).toBe("bransh-restoranti");
    expect(posleden(["имам познат с ресторант", "имам познат с хотел"]).sastoyanie.branshTema).toBeUndefined();
  });
});

it("същият отговор втори път го казва", () => expect(tekst(posleden(["трябва ли фактура", "трябва ли фактура"]))).toMatch(/^Това е същото, което ти писах\./));

it("състоянието остава малко и без празни полета", () => {
  const r = posleden(["дай ми съобщение", "за хотел", "а после", "шушу"]);
  expect(Object.values(r.sastoyanie)).not.toContain(undefined);
  expect(pomoshtnik.otgovori({ tekst: "а после" }, Object.freeze({ ...NACHALO, posledno: "zapishi-klient" }), NOV).tema).toBe("sled-zapisa");
});

describe("за фирма: цена, части и оферта с две думи", () => {
  const OTKADE = ["klient-iska-demo", "demota", "test-period", "klient-pita-cena", "bransh-avtoservizi", "bransh-lekari", "bransh-hoteli"];
  const VAPROSI: [string, string][] = [
    ["а цената", "klient-pita-cena"], ["а цената за него", "klient-pita-cena"], ["а цената за нея", "klient-pita-cena"], ["a cenata", "klient-pita-cena"],
    ["може ли на части", "plashtane-klient"], ["на вноски може ли", "plashtane-klient"], ["може ли разсрочено", "plashtane-klient"],
    ["а оферта", "klient-iska-oferta"], ["оферта кога", "klient-iska-oferta"], ["а офертата кога", "klient-iska-oferta"],
  ];
  it.each(OTKADE.flatMap((predi) => VAPROSI.map(([x, kluch]) => [predi, x, kluch] as const)))("след %s „%s“ → %s", (predi, x, kluch) => {
    for (const k of [NOV, GOST]) expect(posleden([`> ${predi}`, x], k).tema).toBe(kluch);
  });
  it.each([
    [["друг въпрос: автосервиз иска демо", "а цената за него", "може ли на части", "а оферта", "оферта кога"], ["klient-iska-demo", "klient-pita-cena", "plashtane-klient", "klient-iska-oferta", "klient-iska-oferta"]],
    [["магазин за дрехи иска демо", "а цената"], ["demota", "klient-pita-cena"]],
  ])("цял разговор %j", (repliki, temi) => expect(razgovor(repliki).map((r) => r.tema)).toEqual(temi));
});
