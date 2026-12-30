// @vitest-environment node
import { describe, expect, it } from "vitest";
import { celPoPat } from "@/lib/afiliat/celi";
import { KLIENTI_BRANSHOVE } from "@/lib/site/targovci-klienti";
import { GOST, KLUCH_NESIGUREN, NACHALO, pomoshtnik, type Kontekst, type Otgovor } from "../index";
import { LINKOVE } from "./linkove";

const VLYAZAL: Kontekst = {
  vlyazal: true,
  ime: "Мария",
  imeCyalo: "Мария Примерова",
  grad: "Пловдив",
  linkPrezentacia: "https://promarketing.pw/r/primer",
  linkNachalo: "https://promarketing.pw/r/primer2",
  chisla: { klienti: 2, vPregovori: 1, zatvoreni: 0, procent: 10, nachisleno: 0, izplateno: 0, zaIzplashtane: 0, posledni: [], linkove: 3, klikove: 20 },
};
const BEZ_CHISLA: Kontekst = { ...VLYAZAL, chisla: null };
const BEZ_LINK_SRESHTA: Kontekst = { ...BEZ_CHISLA, linkPrezentacia: null, linkNachalo: null };
const NOV: Kontekst = { ...VLYAZAL, chisla: { ...VLYAZAL.chisla!, klienti: 0, klikove: 0 } };
const BEZ_KLIENTI: Kontekst = { ...VLYAZAL, chisla: { ...VLYAZAL.chisla!, klienti: 0, klikove: 1 } };

const POZNAVA: Record<string, string[]> = {
  "moyat-link": ["Къде ми е линкът?", "линк?", "kude mi e linka", "дай ми моя линк", "прати ми линка", "къде са ми линковете", "искам моя личен линк", "личнияТ ми линк къде е", "не намирам линка си", "dai mi linka"],
  "link-sreshta": [
    "къде ми е линкът с презентацията", "какво е презентацията", "kakvo e prezentaciqta", "какво вижда човекът в презентацията", "трябва ли да си остави телефона", "старият ми линк работи ли", "има ли календар в презентацията", "pokaji mi prezentaciqta mi", "линкът към презентацията",
  ],
  "link-za-chas": [
    "защо няма линк за среща", "къде изчезна линкът за среща", "имам ли линк с календар", "линк да си избере час сам", "старият ми линк за среща работи ли", "дай ми линк да си запише",
    "Дай ми линк за среща", "прати ми линк да си запише час", "kude e linka za sreshta", "линк към безплатната консултация", "daj link za konsultaciqta", "искам линк за среща за клиент", "линк за записвне", "къде да се запише за консултация", "линк към календара",
  ],
  "kak-raboti-linkat": ["как работи линкът", "какво прави моят линк", "kak raboti linka", "колко време се помни линкът", "как разбирате че е от моя линк", "какво става като отвори линка", "изтича ли линкът", "как работи линкат", "къде води линкът ми"],
  "link-ne-raboti": ["не ми показва клик", "кликът не се брои", "ne pokazva klik", "а ако не се е броил", "не ми работи линкът", "linkut ne otvarya", "линкът не работи", "пратих го на човек а не се брои", "записа се през линка а го няма", "линкът не се отчете", "не се отчита клиентът", "линка не раоти", "моят линк не се отваря"],
  "link-greshna-stranica": ["линкът дава 404", "линкът води към началната страница", "случайно изпратих грешен линк", "дълъг ли е линкът", "linkut vodi kum nachalnata", "линкът ми отваря началната страница", "как да скъся линка", "пратих грешн линк на клиента"],
  "drugo-ustroistvo": ["отвори линка на телефона, а се записа от компютъра", "отвори го на друго устройство", "ot drug telefon se zapisa", "записа се от лаптопа", "той го отвори от друг браузър", "друго устроиство ползва, губя ли го"],
  "nov-link": ["как да си направя нов линк", "мога ли да имам различен линк за всяка група", "мога ли да сменя къде води линка", "линк към видео отзивите", "трябва ми линк към резултатите", "nov link", "искам линк към демо", "отделен линк за всяка гурпа", "видеото с моя линк как да го пратя", "генерирам линк"],
  "na-kogo-linka": ["къде да сложа линка", "kude da sloja linka", "имам ли линк за инстаграм био", "къде да пусна линка", "на кого да пратя линка", "къде да споделям линкът", "линка ми какво да го правя с линка", "да сложа линка в групи"],
  klikove: ["колко клика имам", "kolko klika imam", "пише кликове 0 а аз го пуснах в група", "колко души са натиснали линка", "защо нямам записани като имам 20 клика", "отвори ли някой линка ми", "колко кликвове имам", "къде е статистиката"],
  "devetdeset-dni": ["колко време е мой клиентът", "90 дни ли е", "ako kupi sled 3 meseca moi li e", "след 90 дни губя ли всичко", "докога е мой", "ако купи след 90-ия ден", "колко врме клиентът е мой", "може ли да удължите срока"],
  "reklama-s-linka": ["мога ли да пусна платена реклама с моя линк", "да пусна реклама във фейсбук", "platena reklama", "може ли google ads", "искам да рекламирам линка", "мога ли да пускам реклами", "платена рклама"],
};

const NE_E: [string, string][] = [
  ["не искам линк в първото", "moyat-link"],
  ["не искам линк в първото", "link-sreshta"],
  ["кога е срещата на клиента ми", "link-sreshta"],
  ["искам среща с Ивайло", "link-sreshta"],
  ["как да запиша клиента", "link-sreshta"],
  ["как работи програмата", "kak-raboti-linkat"],
  ["как работи AI агентът", "kak-raboti-linkat"],
  ["не работи системата на клиента", "link-ne-raboti"],
  ["не ми работи линкът", "kak-raboti-linkat"],
  ["как работи линкът", "link-ne-raboti"],
  ["колко време отнема да се направи", "devetdeset-dni"],
  ["колко струва рекламата на клиента", "reklama-s-linka"],
  ["правите ли реклами", "reklama-s-linka"],
  ["колко на месец взимам", "devetdeset-dni"],
  ["дай пост за група", "nov-link"],
  ["искам демо за клиента", "nov-link"],
  ["линк към началната страница", "link-greshna-stranica"],
  ["не работи линкът", "link-greshna-stranica"],
  ["кой линк да пращам", "link-greshna-stranica"],
];

const tema = (tekst: string, k = GOST) => pomoshtnik.otgovori({ tekst }, NACHALO, k);
const tekstNa = (otg: Otgovor) => otg.blokove.flatMap((b) => (b.vid === "tekst" ? [b.tekst] : b.vid === "spisak" ? b.redove : [])).join("\n");

describe("линковете се познават", () => {
  const redove = Object.entries(POZNAVA).flatMap(([kluch, l]) => l.map((x) => [x, kluch] as const));
  it.each(redove)("„%s“ → %s", (x, kluch) => {
    expect(tema(x).tema).toBe(kluch);
    expect(tema(x, VLYAZAL).tema).toBe(kluch);
  });
  it.each(LINKOVE.map((x) => [x.etiket, x.kluch]))("етикетът „%s“ води до %s", (x, kluch) => expect(tema(x).tema).toBe(kluch));
  it("всяка тема има поне 6 изречения", () => {
    for (const x of LINKOVE) expect(POZNAVA[x.kluch]?.length ?? 0, x.kluch).toBeGreaterThanOrEqual(6);
  });
  it.each(NE_E)("„%s“ не е %s", (x, kluch) => {
    const r = tema(x);
    expect(r.tema).not.toBe(kluch);
    if (r.tema === KLUCH_NESIGUREN) expect(r.butoni[0]?.kam).not.toBe(kluch);
  });
});

describe("отговорите за линковете", () => {
  const vsichki = LINKOVE.flatMap((x) =>
    [GOST, VLYAZAL, BEZ_CHISLA, BEZ_LINK_SRESHTA, NOV, BEZ_KLIENTI].flatMap((k) => [x.otgovor, x.otgovorPak].flatMap((f) => (f ? [{ x, k, otg: f(k, NACHALO, "") }] : []))),
  );
  it("блокове, бутони и етикети са в границите", () => {
    for (const { x, otg } of vsichki) {
      expect(otg.blokove.some((b) => b.vid === "tekst"), x.kluch).toBe(true);
      expect(otg.butoni.length, x.kluch).toBeGreaterThanOrEqual(2);
      expect(otg.butoni.length, x.kluch).toBeLessThanOrEqual(6);
      expect(otg.butoni.filter((b) => b.glaven).length, x.kluch).toBeLessThanOrEqual(1);
      expect(x.etiket.length, x.kluch).toBeLessThanOrEqual(30);
      for (const b of otg.butoni) {
        expect(b.tekst.length, b.tekst).toBeLessThanOrEqual(30);
        expect(!!b.kam !== !!b.deistvie, b.tekst).toBe(true);
      }
    }
  });
  it("кратко и без забраненото", () => {
    for (const { x, otg } of vsichki) {
      expect(tekstNa(otg).split(/\s+/).length, x.kluch).toBeLessThanOrEqual(90);
      expect(tekstNa(otg), x.kluch).not.toMatch(/[—–]|Petev\.ai|гарант|да се чуем ли|undefined|null|NaN/i);
    }
  });
  it("личният линк е в отговора за влязъл, а гостът получава покана за профил", () => {
    for (const kluch of ["moyat-link", "link-sreshta"]) {
      const x = LINKOVE.find((y) => y.kluch === kluch)!;
      const blokove = x.otgovor(VLYAZAL, NACHALO, "").blokove;
      expect(blokove.some((b) => b.vid === "link" && b.url === VLYAZAL.linkPrezentacia)).toBe(true);
      expect(blokove.some((b) => b.vid === "gotov" && b.gotovZaPrashtane && b.tekst.includes(VLYAZAL.linkPrezentacia!))).toBe(true);
      expect(x.otgovor(GOST, NACHALO, "").butoni.find((b) => b.glaven)?.deistvie).toEqual({ vid: "stranica", adres: "/afiliat/registracia" });
    }
  });
  // Решение от 30.12.2026 (Ивайло): линкът има календар, човекът сам си избира ден и час
  it("линкът води към календар: всеки въпрос за него получава своя отговор", () => {
    const x = LINKOVE.find((y) => y.kluch === "link-sreshta")!;
    const za = (v: string, k = VLYAZAL) => tekstNa(x.otgovor(k, NACHALO, v));
    for (const k of [VLYAZAL, GOST]) {
      expect(za("старият ми линк работи ли", k)).toContain("работят и водят към презентацията с календара");
      expect(za("трябва ли да си остави телефона", k)).toMatch(/^Да, телефонът е задължителен/);
      expect(za("какво вижда човекът в презентацията", k)).toContain("„Нямам фирма, искам да се науча на AI“");
      for (const v of ["", "какво е презентацията", "старият ми линк работи ли"]) {
        expect(za(v, k), v).toContain("сам си избира ден и час за безплатната консултация, онлайн, 60 минути");
        expect(za(v, k), v).toContain("Не намери ли удобен час, оставя само телефона си и екипът му звъни.");
        expect(za(v, k), v).not.toMatch(/не записваш|не се избира|между 12 и 18/);
      }
    }
  });
  // Решение от 30.12.2026 (Ивайло): личен линк право към календара и съобщения, които водят към него
  it("линкът за среща: личният линк, подходящото съобщение и път към останалите", () => {
    const LICHEN = "https://promarketing.pw/r/chas01";
    const x = LINKOVE.find((y) => y.kluch === "link-za-chas")!;
    const za = (v: string, k: Kontekst = { ...VLYAZAL, linkSreshta: LICHEN }) => x.otgovor(k, NACHALO, v);
    expect(za("").blokove).toContainEqual({ vid: "link", etiket: "Линк за среща", url: LICHEN });
    const tekst = (v: string, k?: Kontekst) => za(v, k).blokove.flatMap((b) => (b.vid === "gotov" ? [b] : []))[0];
    for (const [v, ime] of [["дай ми линк за среща", "След „да“"], ["линк за среща за познат", "До познат"], ["гледа презентацията, линк за среща", "След като е гледал презентацията или видео"], ["линк за среща в instagram", "Кратко, за чат в Instagram и Facebook"], ["не ми отговаря, линк за среща", "Напомняне след няколко дни"]]) {
      expect(tekst(v).ime, v).toBe(ime);
      expect(tekst(v).tekst, v).toContain(LICHEN);
      expect(tekst(v).tekst, v).not.toContain(VLYAZAL.linkPrezentacia!);
    }
    // стар профил без линк за среща: пада на презентацията, в нея също има календар
    expect(tekst("", VLYAZAL).tekst).toContain(VLYAZAL.linkPrezentacia!);
    expect(tekstNa(za("къде изчезна линкът за среща"))).toMatch(/^Линк за среща пак има/);
    expect(za("").butoni.find((b) => b.glaven)?.deistvie).toEqual({ vid: "stranica", adres: "/afiliat/materiali#sreshta" });
    expect(za("", GOST).butoni.find((b) => b.glaven)?.deistvie).toEqual({ vid: "stranica", adres: "/afiliat/registracia" });
  });
  it("новият линк води само към позволени страници и помни бранша", () => {
    const x = LINKOVE.find((y) => y.kluch === "nov-link")!;
    const celi = (bransh: string | null, vapros = "") => x.otgovor(VLYAZAL, { ...NACHALO, bransh }, vapros).blokove.flatMap((b) => (b.vid === "vzemi-link" ? [b.cel] : []));
    for (const b of [null, ...KLIENTI_BRANSHOVE.map((y) => y.id)]) for (const cel of celi(b, "линк към резултатите")) expect(celPoPat(cel)?.path, cel).toBe(cel);
    expect(celi("hoteli")[0]).toBe("/demo/hotel");
    expect(celi(null, "трябва ми link kam rezultatite")).toContain("/portfolio");
  });
  it("за определена страница с услуга дава личен линк към нея (Ивайло, 27.12.2026)", () => {
    const x = LINKOVE.find((y) => y.kluch === "nov-link")!;
    const celi = (vapros: string) => x.otgovor(VLYAZAL, NACHALO, vapros).blokove.flatMap((b) => (b.vid === "vzemi-link" ? [b.cel] : []));
    expect(celi("линк към страницата за гласовия агент")).toContain("/glasov-ai-agent");
    expect(celi("link za chatbota")).toContain("/ai-chatbot");
    expect(celi("линк към CRM-а")).toContain("/ai-crm");
    expect(celi("персонален линк за киберсигурност")).toContain("/kibersigurnost");
    expect(celi("линк към страница за маркетинг")).toContain("/ai-marketing");
    expect(celi("линк за услуга")).toContain("/ai-avtomatizacia");
    expect(celi("нов линк")).not.toContain("/ai-avtomatizacia");
    for (const c of celi("линк за маркетинг и киберсигурност")) expect(celPoPat(c)?.path, c).toBe(c);
  });
  it("кликовете идват от профила", () => {
    const x = LINKOVE.find((y) => y.kluch === "klikove")!;
    expect(tekstNa(x.otgovor(VLYAZAL, NACHALO, ""))).toContain("20 пъти");
    expect(tekstNa(x.otgovor(BEZ_KLIENTI, NACHALO, ""))).toContain("1 път ");
    expect(tekstNa(x.otgovor(NOV, NACHALO, ""))).toContain("още нямат кликове");
    expect(x.otgovor(NOV, NACHALO, "").blokove.some((b) => b.vid === "gotov" && b.ime === "До познат с фирма")).toBe(true);
  });
  it("на госта не се казва да пуска пост с линк, който още няма", () => {
    const x = LINKOVE.find((y) => y.kluch === "reklama-s-linka")!;
    expect(tekstNa(x.otgovor(GOST, NACHALO, ""))).not.toContain("още сега");
    expect(x.otgovor(GOST, NACHALO, "").butoni.some((b) => b.deistvie?.vid === "stranica" && b.deistvie.adres === "/afiliat/registracia")).toBe(true);
    expect(tekstNa(x.otgovor(VLYAZAL, NACHALO, ""))).toContain("още сега");
  });
  it("неотчетеният запис казва и за пробата със своя телефон, а липсващият клик си има отговор", () => {
    const x = LINKOVE.find((y) => y.kluch === "link-ne-raboti")!;
    for (const k of [GOST, VLYAZAL]) {
      expect(tekstNa(x.otgovor(k, NACHALO, ""))).toContain("попълнил си формата със своя телефон");
      expect(tekstNa(x.otgovor(k, NACHALO, "не ми показва клик"))).toMatch(/^Клик се брои/);
      expect(tekstNa(x.otgovor(k, NACHALO, "кликнал е, но не се отчете"))).toContain("попълнил си формата");
    }
  });
  it("на госта линкът със сбъркан код не се дава като негов", () => {
    const x = LINKOVE.find((y) => y.kluch === "link-greshna-stranica")!;
    expect(tekstNa(x.otgovor(GOST, NACHALO, ""))).toMatch(/^Личният линк идва с профила ти/);
  });
});
