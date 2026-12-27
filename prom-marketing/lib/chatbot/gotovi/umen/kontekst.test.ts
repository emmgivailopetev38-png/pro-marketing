/* Тема × аспект върху истинската база: R1–R4, доуточнението, остаряването на темата и бутоните. */

import { describe, expect, it } from "vitest";
import { DEMO_BRANSHOVE, type DemoBransh } from "@/lib/site/priziv";
import { BAZA } from "../baza";
import { napraviDvigatel, type Dvigatel } from "../dvigatel";
import { skelet } from "../skelet";
import { NACHALO, type Aspekt, type Namerenie, type Sastoyanie } from "../tipove";
import { butoniZaKletka, eDoutochnenie, POMOSHTNI, reshiAspekt, reshiBolka, samoPomoshtni, type Kletka } from "./kontekst";
import { aspektKluch, bolkaKluch } from "./kluchove";
import { sledvashto, zaYadroto } from "./sastoyanie";
import { ASPEKT_OT, ASPEKTI_SPISAK, TEMI } from "./temi";
import { prazniZnaniya } from "./test-znaniya";
import type { Znaniya } from "./tipove";
import { proveriAdres, proveriButon } from "./zakoni";

/** Намеренията от ASPEKT_OT, които още ги няма в BAZA: пише ги П9 (baza-praktichni.ts). */
const IDVA_S_P9 = ["kak-raboti", "kakvo-e-nuzhno"];

const novo = (kluch: string, priznaci: string[]): Namerenie => ({ kluch, etiket: kluch, tezhest: 2, priznaci, otgovor: "", butoni: [] });
const yadro: Dvigatel = napraviDvigatel({
  ...BAZA,
  namereniya: [
    ...BAZA.namereniya,
    ...[novo("kak-raboti", ["как работи", "как действа"]), novo("kakvo-e-nuzhno", ["какво е нужно", "какво ще трябва"])].filter((n) => !BAZA.namereniya.some((x) => x.kluch === n.kluch)),
  ],
});

/** Знания, в които всяка клетка я има: гледат се правилата, а не текстовете. */
const kletka = (ime: string): Kletka => ({ otgovor: ime });
const poTemi = <T>(f: (tema: string) => T): Record<string, T> => Object.fromEntries(Object.keys(TEMI).map((t) => [t, f(t)]));
const Z: Znaniya = {
  ...prazniZnaniya(),
  temi: TEMI,
  aspektOt: ASPEKT_OT,
  aspekti: poTemi((t) => Object.fromEntries(ASPEKTI_SPISAK.map((a) => [a, kletka(aspektKluch(t, a))]))),
  bolki: Object.fromEntries((Object.keys(DEMO_BRANSHOVE) as DemoBransh[]).map((b) => [b, poTemi((t) => kletka(bolkaKluch(b, t)))])),
};

const s = (tema?: string, aspekt?: Aspekt): Sastoyanie => sledvashto(NACHALO, { ...(tema ? { tema } : {}), ...(aspekt ? { aspekt } : {}) });

function aspekt(tekst: string, sast: Sastoyanie = NACHALO, z: Znaniya = Z): string | null {
  const r = yadro.razbor({ tekst }, zaYadroto(sast));
  const o = reshiAspekt({ red: r.red, s: sast, tekst: r.tekst }, z);
  return o && aspektKluch(o.tema, o.aspekt);
}

function bolka(tekst: string, z: Znaniya = Z): string | null {
  const o = reshiBolka(yadro.razbor({ tekst }), z);
  return o && bolkaKluch(o.bransh, o.usluga);
}

/** Разговор така, както ще го води обвивката: темата и аспектът се помнят, останалото старее. */
function razgovor(...saobshteniya: string[]): { kluchove: (string | null)[]; s: Sastoyanie } {
  let sast = NACHALO;
  const kluchove = saobshteniya.map((tekst) => {
    const r = yadro.razbor({ tekst }, zaYadroto(sast));
    const o = reshiAspekt({ red: r.red, s: sast, tekst: r.tekst }, Z);
    const parvi = r.red[0]?.p.n.kluch;
    sast = sledvashto(sast, o ? { tema: o.tema, aspekt: o.aspekt } : parvi && parvi in TEMI ? { tema: parvi } : {});
    return o && aspektKluch(o.tema, o.aspekt);
  });
  return { kluchove, s: sast };
}

describe("данните", () => {
  it("всеки ключ в TEMI е намерение от BAZA", () => {
    const vBazata = new Set(BAZA.namereniya.map((n) => n.kluch));
    expect(Object.keys(TEMI).filter((k) => !vBazata.has(k))).toEqual([]);
    expect(Object.keys(ASPEKT_OT).filter((k) => !vBazata.has(k) && !IDVA_S_P9.includes(k))).toEqual([]);
  });

  it("11 услуги, 8 стъпки и 12 бранша; всеки бранш с демо е сред тях", () => {
    const broi = (vid: string): number => Object.values(TEMI).filter((t) => t.vid === vid).length;
    expect([broi("usluga"), broi("stapka"), broi("bransh")]).toEqual([11, 8, 12]);
    for (const b of Object.keys(DEMO_BRANSHOVE)) expect(TEMI[b]?.vid).toBe("bransh");
  });

  it("всеки аспект има точно едно общо намерение", () => {
    expect(Object.values(ASPEKT_OT).sort()).toEqual([...ASPEKTI_SPISAK].sort());
  });

  it("страниците на темите са позволени адреси", () => {
    expect(Object.values(TEMI).flatMap((t) => (t.stranica ? proveriAdres(t.stranica) : []))).toEqual([]);
  });

  it("помощните думи са в скелетна форма", () => {
    expect([...POMOSHTNI].filter((d) => skelet(d) !== d)).toEqual([]);
    for (const d of ["a", "ami", "tova", "toy", "nego", "neya", "vas", "6te", "li", "pak"]) expect(POMOSHTNI.has(d)).toBe(true);
    for (const d of ["ne", skelet("изобщо"), skelet("всички"), skelet("цяло")]) expect(POMOSHTNI.has(d)).toBe(false);
  });
});

describe("R1: темата и въпросът са в едно съобщение", () => {
  it.each([
    ["колко струва гласов AI агент", "glasov-agent:cena"],
    ["kolko struva glasov agent", "glasov-agent:cena"],
    ["за колко време става чатбот", "chat-agent:srok"],
    ["колко струва сайт", "sait:cena"],
    ["колко струва сайт за салон", "sait:cena"],
    ["колко струва чатбот за салон", "chat-agent:cena"],
    ["колко струва демото", "demo:cena"],
    ["искам демо на гласов агент", "glasov-agent:demo"],
    ["искам демо за салон", "salon:demo"],
    ["имате ли примери за реклами", "reklami:primer"],
    ["цена на crm", "crm:cena"],
    ["как се поддържа crm", "crm:poddrazhka"],
    ["интеграция на crm с shopify", "crm:integracii"],
    ["колко струва автоматизация на рекламите", "reklami:cena"],
    ["колко струва ai агент", "ai-agenti:cena"],
    ["как работи чатботът", "chat-agent:kak"],
    ["колко струва обучението", "obucheniya:cena"],
  ])("%s → %s", (tekst, k) => expect(aspekt(tekst)).toBe(k));

  it("темата в съобщението е пред темата от разговора", () => {
    expect(aspekt("колко струва сайт", s("glasov-agent"))).toBe("sait:cena");
    expect(aspekt("искам демо на чатбот", s("glasov-agent"))).toBe("chat-agent:demo");
  });

  it.each([
    ["не искам гласов агент, колко струва чатбот", "chat-agent:cena"],
    ["не ми трябва чатбот а колко струва сайт", "sait:cena"],
    ["колко струва без чатбот", null],
  ])("отречената тема не се взима: %s", (tekst, k) => expect(aspekt(tekst)).toBe(k));

  it("сайтът в „работи ли с моя сайт“ е чуждата система, а не темата", () => {
    expect(aspekt("работи ли с моя сайт")).toBeNull();
    expect(aspekt("работи ли с моя сайт", s("glasov-agent"))).toBe("glasov-agent:integracii");
  });
});

describe("R2: темата е от разговора", () => {
  it.each<[string, Aspekt]>([
    ["а колко струва", "cena"], ["kolko struva", "cena"], ["ami kolko struva?", "cena"], ["колко стува", "cena"], ["цена?", "cena"],
    ["а колко ще ми струва", "cena"], ["каква е цената му", "cena"], ["добре, а колко струва", "cena"], ["горе долу каква е цената", "cena"],
    ["колко струва при вас", "cena"], ["бих искал да знам цената", "cena"], ["колко струва тази услуга", "cena"], ["колко струва агентът", "cena"],
    ["колко струва агента", "cena"], ["колко е месечно", "cena"], ["за колко време", "srok"], ["a za kolko vreme", "srok"],
    ["а за колко време става", "srok"], ["колко време ви трябва", "srok"], ["за колко време ще го направите", "srok"], ["какъв е срокът", "srok"],
    ["искам демо", "demo"], ["може ли демо", "demo"], ["с какво се интегрира", "integracii"], ["имате ли интеграция", "integracii"],
    ["работи ли с моя софтуер", "integracii"], ["работи ли с viber", "integracii"], ["имате ли примери", "primer"], ["може ли да видя пример", "primer"],
    ["за кого е подходящо", "za-kogo"], ["става ли за малък бизнес", "za-kogo"], ["кой го поддържа", "poddrazhka"], ["а как работи", "kak"],
    ["какво е нужно", "nuzhno"],
  ])("гласов агент → %s", (tekst, a) => expect(aspekt(tekst, s("glasov-agent"))).toBe(`glasov-agent:${a}`));

  it.each([
    "колко струва логото", "колко струва поддръжката", "колко струват услугите ви", "колко време пазите данните", "колко струва обучението",
    "какви са ви цените изобщо", "какви са ви цените", "колко струва сайт", "колко струва чатбот", "колко струва консултацията",
    "колко време трае срещата", "колко струва всичко общо", "цената на рекламите", "колко време сте на пазара", "колко струва един преводач",
    "колко струва визитка", "колко искате за видео", "колко струва месечната поддръжка", "колко струва цялата система", "за колко време правите сайт",
    "за колко време отговаряте", "какъв е срокът за рекламация", "имате ли примери за реклами", "примери на сайтове", "искам демо на чатбот",
    "искам демо за салон", "поддръжка на сайт", "кой поддържа сървърите", "колко струва тестовият период", "колко струва да наема човек",
    "колко взимате на час", "не искам демо", "колко струва ai агент", "колко струват ai агентите", "ценоразпис на всички услуги",
    "колко време трябва да чакам за отговор", "интеграция на crm с shopify", "колко струва логото и визитката", "колко струва като цяло",
  ])("не е за гласовия агент: %s", (tekst) => expect(aspekt(tekst, s("glasov-agent")) ?? "").not.toMatch(/^glasov-agent:/));

  it("няма тема, няма и предположение", () => {
    for (const t of ["колко струва", "за колко време", "искам демо", "кой го поддържа"]) expect(aspekt(t)).toBeNull();
  });

  it("„искам демо“ и „поддръжка“ след себе си не се уточняват със себе си", () => {
    expect(aspekt("искам демо", s("demo"))).toBeNull();
    expect(aspekt("поддръжка", s("poddrazhka"))).toBeNull();
  });

  it("непозната тема в състоянието не важи", () => {
    expect(aspekt("колко струва", s("nyama-takava"))).toBeNull();
    expect(aspekt("колко струва", { ...s("crm"), temaNa: 7 })).toBeNull();
  });

  it("samoPomoshtni гледа само думите на победителя", () => {
    const ceni = yadro.poKluch.get("ceni")!;
    expect(samoPomoshtni("а колко струва", ceni)).toBe(true);
    expect(samoPomoshtni("колко струва логото", ceni)).toBe(false);
    expect(samoPomoshtni("за колко време", ceni)).toBe(false);
    expect(samoPomoshtni("", ceni)).toBe(false);
  });
});

describe("R3: същият въпрос за друга тема", () => {
  it.each([
    ["а за хотел?", "hotel:srok"], ["a za hotel", "hotel:srok"], ["а за салон", "salon:srok"], ["ами сайт?", "sait:srok"], ["и чатбот?", "chat-agent:srok"],
    ["за клиника", "klinika:srok"], ["а crm", "crm:srok"], ["а ако имам хотел", "hotel:srok"], ["за адвокати", "advokati:srok"],
  ])("%s → %s", (tekst, k) => expect(aspekt(tekst, s("glasov-agent", "srok"))).toBe(k));

  it.each(["а какво е crm", "имам хотел", "а правите ли сайтове", "гласов агент", "искам чатбот за сайта си"])("нов въпрос: %s", (tekst) =>
    expect(aspekt(tekst, s("glasov-agent", "srok"))).toBeNull(),
  );

  it("без предишен въпрос няма какво да се пренесе", () => expect(aspekt("а за хотел?", s("glasov-agent"))).toBeNull());
});

describe("eDoutochnenie", () => {
  it.each([
    "а за хотел?", "а за салон", "ами сайт?", "и чатбот?", "за клиника", "а crm", "а ако имам хотел", "ами рекламите", "и за магазин", "за адвокати",
    "a za hotel", "ami za salon", "а при автосервиз", "а гласовият агент", "и реклами", "за моя салон", "а за малък хотел", "а за онлайн магазин",
    "ами за счетоводна кантора", "и за транспорт", "а демото", "а за сайта", "ама за ресторант", "а ако съм адвокат", "за недвижими имоти", "а обученията",
  ])("да: %s", (t) => expect(eDoutochnenie(t)).toBe(true));

  it.each([
    "", "а", "а за", "хотел", "имам хотел", "гласов агент", "а какво е crm", "а как работи чатботът", "а колко струва", "за колко време", "а правите ли сайтове",
    "и имате ли примери", "за какво става въпрос", "а не искам сайт", "за съжаление не", "а имам хотел", "а искам и сайт", "и търся реклами", "за сайт искам оферта",
    "а вие кои сте", "а ти робот ли си", "и звъннете ми", "и аз съм адвокат", "а защо да ви вярвам", "а за моя малък семеен хотел край морето",
    "за момента не", "а може ли сайт",
  ])("не: „%s“", (t) => expect(eDoutochnenie(t)).toBe(false));
});

describe("R4: болката на бранша", () => {
  it.each([
    ["в салона губим обаждания", "bolka:salon:glasov-agent"],
    ["имам фризьорски салон, изпускаме обаждания", "bolka:salon:glasov-agent"],
    ["в хотела пропускаме обаждания", "bolka:hotel:glasov-agent"],
    ["автосервиз сме и никой не вдига телефона", "bolka:serviz:glasov-agent"],
    ["чатбот за онлайн магазин", "bolka:magazin:chat-agent"],
    ["имам салон и искам реклами", "bolka:salon:reklami"],
    ["crm за имоти", "bolka:imoti:crm"],
    ["сайт за клиника", "bolka:klinika:sait"],
  ])("%s → %s", (tekst, k) => expect(bolka(tekst)).toBe(k));

  it.each(["имам салон", "гласов агент", "колко струва чатбот за салон", "искам демо за салон", "чатбот за адвокати", "здравейте", "абвгд", "запишете ме за салона"])(
    "няма: %s",
    (tekst) => expect(bolka(tekst)).toBeNull(),
  );

  it("без клетка няма отговор за болка", () => expect(bolka("в салона губим обаждания", { ...Z, bolki: { salon: { crm: kletka("x") } } })).toBeNull());
});

describe("разговорът", () => {
  it("„Искам демо“ → „А колко струва“ е цената на демото", () => {
    expect(razgovor("Искам демо", "А колко струва").kluchove).toEqual([null, "demo:cena"]);
  });

  it("гласов агент → за колко време → а за хотел?", () => {
    expect(razgovor("гласов агент", "за колко време", "а за хотел?").kluchove).toEqual([null, "glasov-agent:srok", "hotel:srok"]);
  });

  it("гласов агент → искам демо: темата остава", () => {
    const r = razgovor("гласов агент", "искам демо", "а колко струва");
    expect(r.kluchove).toEqual([null, "glasov-agent:demo", "glasov-agent:cena"]);
    expect(r.s.tema).toBe("glasov-agent");
  });

  it("темата важи след 6 други съобщения и изтича на седмото без нея", () => {
    const drugo = (n: number): string[] => Array.from({ length: n }, () => "благодаря");
    expect(razgovor("гласов агент", ...drugo(6), "колко струва").kluchove.at(-1)).toBe("glasov-agent:cena");
    expect(razgovor("гласов агент", ...drugo(7)).s.tema).toBeUndefined();
    expect(razgovor("гласов агент", ...drugo(7), "колко струва").kluchove.at(-1)).toBeNull();
  });

  it("без клетка пак се знае темата и аспектът", () => {
    const r = yadro.razbor({ tekst: "колко струва" });
    expect(reshiAspekt({ red: r.red, s: s("crm"), tekst: r.tekst }, { ...Z, aspekti: {} })).toEqual({ tema: "crm", aspekt: "cena", kletka: null });
  });

  it("плах победител и празно класиране не минават", () => {
    const [ceni] = yadro.razbor({ tekst: "колко струва" }).red;
    expect(reshiAspekt({ red: [{ ...ceni, tochki: 0.7 }], s: s("crm"), tekst: "колко струва" }, Z)).toBeNull();
    expect(reshiAspekt({ red: [], s: s("crm"), tekst: "абвгд" }, Z)).toBeNull();
    expect(reshiBolka({ red: [] }, Z)).toBeNull();
  });
});

describe("butoniZaKletka", () => {
  const kluchove = new Set(yadro.kluchove);
  const kam = (tema: string, k: Kletka): (string | undefined)[] => butoniZaKletka(tema, k, yadro, Z).map((b) => b.kam ?? b.deistvie?.vid);

  it("час, темата, общият въпрос, телефон", () => {
    expect(kam("glasov-agent", Z.aspekti["glasov-agent"].cena!)).toEqual(["zapisvane", "glasov-agent", "ceni", "forma"]);
    expect(kam("glasov-agent", Z.bolki.salon!["glasov-agent"])).toEqual(["zapisvane", "glasov-agent", "salon", "forma"]);
  });

  it("собствените бутони на клетката важат", () => {
    const butoni = [{ tekst: "Реклами", kam: "reklami" }];
    expect(butoniZaKletka("crm", { otgovor: "", butoni }, yadro, Z)).toEqual(butoni);
  });

  it("без повторен бутон и без бутон към липсващ ключ", () => {
    expect(kam("demo", Z.aspekti.demo.demo!)).toEqual(["zapisvane", "demo", "forma"]);
    const mal = napraviDvigatel({ ...BAZA, namereniya: BAZA.namereniya.filter((n) => n.kluch !== "ceni") });
    expect(butoniZaKletka("crm", Z.aspekti.crm.cena!, mal, Z).map((b) => b.kam)).toEqual([undefined, "crm", undefined]);
  });

  it("за всяка клетка: до 4 бутона, един главен, законни", () => {
    for (const [tema, kletki] of Object.entries(Z.aspekti)) {
      for (const k of Object.values(kletki)) {
        const b = butoniZaKletka(tema, k, yadro, Z);
        expect(b.length).toBeLessThanOrEqual(4);
        expect(b.filter((x) => x.glaven)).toHaveLength(1);
        expect(b.filter((x) => !IDVA_S_P9.includes(x.kam ?? "")).flatMap((x) => proveriButon(x, kluchove))).toEqual([]);
      }
    }
  });
});
