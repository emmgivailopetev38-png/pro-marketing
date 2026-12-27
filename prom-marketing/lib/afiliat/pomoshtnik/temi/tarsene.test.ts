// @vitest-environment node
import { describe, expect, it } from "vitest";
import { pomoshtnik as p } from "../index";
import { GOST, KLUCH_NESIGUREN, NACHALO, type Chisla, type KlientKratko, type Kontekst, type Otgovor } from "../tipove";
import { TARSENE } from "./tarsene";

const NULA: Chisla = { klienti: 0, vPregovori: 0, zatvoreni: 0, procent: 10, nachisleno: 0, izplateno: 0, zaIzplashtane: 0, posledni: [], linkove: 1, klikove: 0 };
const VLYAZAL: Kontekst = { vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", grad: "Пловдив", linkPrezentacia: "https://promarketing.pw/r/primer", linkNachalo: "https://promarketing.pw/r/primer2", chisla: NULA };
const s = (ch: Partial<Chisla>): Kontekst => ({ ...VLYAZAL, chisla: { ...NULA, ...ch } });
const klient = (ime: string, vid: string): KlientKratko => ({ ime, vid, status: vid, komisiona: null });
const S_KLIENTI = s({ klienti: 4, klikove: 9, posledni: [klient("Ана", "otkaz"), klient("Боян", "chaka"), klient("Вили", "sreshta"), klient("Гого", "govorihme")] });
const HORA: Kontekst[] = [GOST, { ...VLYAZAL, chisla: null }, VLYAZAL, s({ klikove: 1 }), S_KLIENTI, s({ klienti: 1, zatvoreni: 1, posledni: [klient("Ана", "zatvoren")] })];

const POZNAVA: Record<string, string[]> = {
  "kade-tarsya": ["а къде да търся", "има ли друг начин да намеря хора", "ami nqmam poznati s firmi", "Къде да търся клиенти?", "kude da turisq klienti", "на кого да продавам", "нямам никакви познати с фирма", "как да намеря клиенти", "къде да търся клиенти в моя град", "на кого да пиша", "не познавам никого с бизнес", "къде да тарся клеинти"],
  kanali: ["мога ли да пиша в инстаграм на фирми", "в кои канали да пиша", "откъде да пиша", "otkude da pisha", "може ли в messenger", "viber или имейл", "може ли по whatsapp", "кои канли"],
  "grupi-spam": ["имам ли право да пиша на непознати фирми", "Мога ли да пускам в групи?", "спам ли е ако пиша на много фирми", "може ли масово имейли", "pravila za grupite", "имам ли право да пиша на фирми които не познавам", "може ли да купя база с имейли", "какво е забранено", "правила за групте"],
  "samo-pisane": ["от къщи ли се работи", "a ot kashti li stava", "работи ли се дистанционно", "мога ли без обаждания", "само по чат става ли", "samo s pisane moje li", "мога ли без камера и видео", "не искам да се показвам може ли", "не обичам да говоря по телефона", "може ли само по имейл да търся клиенти", "само с писне"],
  zvanene: ["Трябва ли да звъня?", "trqbva li da zvunq", "по-добре да звъня или да ходя", "по телефона или на място", "аз ли да им звъня", "мога ли да ходя на място", "трябва ли да звана", "трябва ли да се обждам"],
  "skript-obazhdane": ["какво да кажа по телефона", "имате ли скрипт", "kakvo da kaja po telefona", "какво да кажа като му звънна", "как да му се обадя", "скрипт за обаждане", "какво да кажа по тилефона"],
  "pritesnyavam-se": ["притеснявам се да звънна", "pritesnqvam se", "срам ме е да пиша", "страх ме е да се обадя", "неудобно ми е да предлагам", "ами ако ми откажат", "притеснвам се да звънна"],
  "kolko-na-den": ["а колко да пускам на ден", "колко съобщения на ден", "колко поста на ден", "kolko suobshteniq na den", "каква е дневната норма", "колко обаждания на ден", "вайбър ще ме блокира ли", "колко имейла на ден", "колко съобшения на ден"],
  "plan-za-denya": ["какво да правя днес", "kvo da pravq dnes", "план за деня", "каква е следващата стъпка", "какво да направя сега", "а сега", "какво да прявя днес"],
  "nyamam-prodazhba": ["записах 10 клиента и нито един не се затвори", "защо отказват моите клиенти", "всичките ми клиенти отказаха", "екипът ви не може да продава", "още нямам продажба", "nqmam prodajbi", "никой не се записва", "не ми се получава", "нямам нито една сделка", "никой не проявява интерес", "все ми отказват", "нямам продажбa още", "нямам продажпи"],
  "kak-se-ucha": ["как да се науча да продавам", "kak da se naucha da prodavam", "дай съвети за продажби", "не умея да продавам", "искам да стана добър търговец", "как се продава", "как да се наоча да продавам"],
  "koga-da-pisha": ["кога е най-добре да пиша", "в колко часа да звъня", "през празниците да пиша ли", "кой ден е най-добър", "има ли смисъл през лятото или през януари", "koga e nai dobre da pisha", "сутрин или вечер", "кой ден е най-добар", "в неделя да звъня ли"],
  "blokiran-v-mrezha": ["ами ако ме изтрият от групата", "вайбър ме блокира", "блокираха ме във Facebook групата", "изтриха ми поста", "пише, че не мога да пращам съобщения", "обявиха ме за спам", "viber me blokira", "изгониха ме от групата", "не ме приемат в групите", "блокирха ме във фейсбук", "изтриха ми поста от групата"],
  "nameri-kontakt": ["a kak da mu namerq imeila", "как да намеря телефона му", "как да намеря имейла на фирма", "как да стигна до собственика", "не откривам телефон на собственика", "откъде да взема контакт", "на кого да пиша във фирмата", "kak da namerq sobstvenika", "как да намеря телефона на собственика", "как да намеря собственика на ресторант", "как да намеря имеила на фирма"],
  "kontakti-na-firmi": ["давате ли контакти", "откъде са лийдовете", "ще ми дадете ли списък с фирми", "davate li kontakti na firmi", "имате ли телефони на фирми", "дайте ми лийдове", "давате ли контакти на фрими", "вие ли давате клиенти"],
};

const NE_E: [string, string[]][] = [
  ["blokiran-v-mrezha", ["ще ме блокира ли viber", "защо сте ме блокирали", "блокира ме човека", "клиентът отказа", "дай ми пост за група"]],
  ["samo-pisane", ["строи къщи", "къщи за гости"]],
  ["koga-da-pisha", ["кога да му звънна пак", "кога ще му звъннете", "кога да пратя видео", "кога ще ми платите", "кога да му пиша пак"]],
  ["nameri-kontakt", ["давате ли контакти на фирми", "ще ми дадете ли списък с фирми", "кой е собственик на системата и данните", "как да се свържа с Ивайло", "къде да търся клиенти"]],
  ["zvanene", ["кога ще му звъннете", "обадете ми се", "обадете се на клиента", "вие ли ще му звъннете"]],
  ["kade-tarsya", ["търсите ли хора за моя град", "намерих клиент", "като намеря клиент и го пратя какво се случва", "имам клиент"]],
  ["grupi-spam", ["Дай ми пост за група", "готов имейл", "искам да пусна в група какво да напиша"]],
  ["kontakti-na-firmi", ["дай ми телефона на Ивайло", "имате ли клиенти в строителството да покажа", "телефон за контакт"]],
  ["kolko-na-den", ["колко на месец взимам", "колко получавам", "колко струва"]],
  ["nyamam-prodazhba", ["имам проблем и никой не отговаря", "никой не му се е обадил", "клиентът се отказа"]],
  ["pritesnyavam-se", ["клиентът се притеснява за данните си"]],
  ["plan-za-denya", ["регистрирах се и сега какво правя"]],
];

const tema = (tekst: string, k: Kontekst) => p.otgovori({ tekst }, NACHALO, k);
const tekstNa = (x: Otgovor) => x.blokove.flatMap((b) => (b.vid === "tekst" ? [b.tekst] : b.vid === "spisak" ? b.redove : [])).join("\n");

describe("търсенето на клиенти се познава", () => {
  it.each(Object.entries(POZNAVA).flatMap(([kl, l]) => l.map((x) => [x, kl] as const)))("„%s“ → %s", (x, kl) => {
    for (const k of [GOST, VLYAZAL]) expect(tema(x, k).tema).toBe(kl);
  });
  it.each(TARSENE.map((x) => [x.etiket, x.kluch] as const))("етикетът „%s“ води до %s", (x, kl) => expect(tema(x, GOST).tema).toBe(kl));
  it("всяка тема има поне 6 изречения", () => {
    for (const x of TARSENE) expect(POZNAVA[x.kluch]?.length ?? 0, x.kluch).toBeGreaterThanOrEqual(6);
  });
});

describe("капаните", () => {
  it.each(NE_E.flatMap(([kl, l]) => l.map((x) => [x, kl] as const)))("„%s“ не е %s", (x, kl) => {
    const r = tema(x, GOST);
    expect(r.tema).not.toBe(kl);
    if (r.tema === KLUCH_NESIGUREN) expect(r.butoni.map((b) => b.kam)).not.toContain(kl);
  });
});

describe("отговорите", () => {
  const vsichki = TARSENE.flatMap((x) => HORA.flatMap((k) => ["", "ще ме блокира ли viber"].flatMap((v) => [x.otgovor, x.otgovorPak].flatMap((f) => (f ? [{ x, otg: f(k, NACHALO, v) }] : [])))));
  it("блок с текст, до 6 бутона, най-много един главен, етикет до 30 знака", () => {
    for (const { x, otg } of vsichki) {
      expect(x.etiket.length, x.kluch).toBeLessThanOrEqual(30);
      expect(tekstNa(otg).trim().length, x.kluch).toBeGreaterThan(0);
      expect(otg.butoni.length, x.kluch).toBeGreaterThan(1);
      expect(otg.butoni.length, x.kluch).toBeLessThanOrEqual(6);
      expect(otg.butoni.filter((b) => b.glaven).length, x.kluch).toBeLessThanOrEqual(1);
      expect(new Set(otg.butoni.map((b) => b.tekst)).size, x.kluch).toBe(otg.butoni.length);
      for (const b of otg.butoni) {
        expect(b.tekst.length, b.tekst).toBeLessThanOrEqual(30);
        expect(!!b.kam !== !!b.deistvie, b.tekst).toBe(true);
      }
    }
  });
  it("кратко и без забраненото", () => {
    for (const { x, otg } of vsichki) {
      expect(tekstNa(otg).split(/\s+/).length, `${x.kluch}: ${tekstNa(otg)}`).toBeLessThanOrEqual(85);
      expect(tekstNa(otg), x.kluch).not.toMatch(/[—–]|Petev\.ai|гарант|да се чуем ли|undefined|null|ще изкараш/i);
    }
  });
});

describe("планът за деня гледа числата", () => {
  const plan = (k: Kontekst) => p.otgovori({ kam: "plan-za-denya" }, NACHALO, k);
  const glaven = (k: Kontekst) => plan(k).butoni.find((b) => b.glaven);
  it("нов човек тръгва с познати, човек с отваряния напомня", () => {
    expect(glaven(VLYAZAL)?.kam).toBe("sa-poznat");
    expect(glaven(s({ klikove: 5 }))?.kam).toBe("sa-napomnyane");
    expect(glaven(GOST)?.deistvie).toEqual({ vid: "stranica", adres: "/afiliat/registracia" });
  });
  it("с клиенти: първо най-важните двама, после едно ново съобщение", () => {
    const x = plan(S_KLIENTI);
    const redove = x.blokove.flatMap((b) => (b.vid === "spisak" ? b.redove : []));
    expect(redove).toHaveLength(3);
    expect(redove[0]).toContain("Вили");
    expect(redove[1]).toContain("Гого");
    expect(x.butoni.map((b) => b.kam)).toEqual(expect.arrayContaining(["videa-otzivi", "sa-napomnyane", "sa-poznat"]));
  });
  it("винаги има готов текст като бутон", () => {
    for (const k of HORA) expect(plan(k).butoni.some((b) => b.kam?.startsWith("sa-"))).toBe(true);
  });
});

describe("честно към човека", () => {
  const otg = (kluch: string, k: Kontekst) => p.otgovori({ kam: kluch }, NACHALO, k);
  it("напомня само на тези, които не са отговорили", () => {
    for (const kluch of ["plan-za-denya", "nyamam-prodazhba"]) expect(tekstNa(otg(kluch, s({ klikove: 5 }))), kluch).toContain("не са ти отговорили");
  });
  it("при повече клиенти, отколкото вижда, не говори за всички", () => {
    const posledni = Array.from({ length: 8 }, (_, i) => klient(`К${i}`, "otkaz"));
    expect(tekstNa(otg("plan-za-denya", s({ klienti: 12, posledni })))).toContain("За последните 8");
    expect(tekstNa(otg("plan-za-denya", s({ klienti: 8, posledni })))).toContain("За тях днес няма");
  });
  it("записани без сделка: къде спират и какво да провери", () => {
    const x = otg("nyamam-prodazhba", S_KLIENTI);
    expect(tekstNa(x)).toContain("4 записани клиенти");
    expect(tekstNa(x)).toContain("Има оферта");
    expect(x.butoni.find((b) => b.glaven)?.deistvie).toEqual({ vid: "stranica", adres: "/afiliat/klienti" });
  });
  it("нов човек без клиенти получава първите стъпки, а без познати друг път", () => {
    const pitai = (tekst: string, k: Kontekst) => p.otgovori({ tekst }, NACHALO, k);
    expect(tekstNa(pitai("нямам никакви клиенти още", VLYAZAL))).toContain("трима души");
    for (const x of ["нямам познати с фирми", "не познавам никого с бизнес", "свършиха ми познатите"]) expect(tekstNa(pitai(x, VLYAZAL)), x).toContain("И без познати става");
    expect(tekstNa(pitai("къде да търся клиенти", VLYAZAL))).toContain("Започни от хората");
  });
  it("за постовете няма норма, а гостът научава за профила преди обаждането", () => {
    expect(tekstNa(p.otgovori({ tekst: "колко поста на ден" }, NACHALO, VLYAZAL))).toContain("Норма за постовете няма");
    expect(tekstNa(otg("skript-obazhdane", GOST))).toContain("Направи си профил, преди да звъннеш");
  });
  it("затворена сделка: пак същото място, после смяна", () => {
    const x = tekstNa(otg("nyamam-prodazhba", s({ klienti: 1, zatvoreni: 1 })));
    expect(x).toContain("същото място");
    expect(x).not.toContain("работи");
  });
});
