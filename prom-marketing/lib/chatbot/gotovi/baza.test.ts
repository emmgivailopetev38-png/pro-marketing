// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ORG } from "@/lib/seo/site";
import { DEMO_BRANSHOVE } from "@/lib/site/priziv";
import { AVTO_OBSHTO, CRM, REZ_KAM } from "@/lib/site/rezultati";
import { BAZA, CENA_OT_EVRO, CHAT_IMEIL } from "./baza";
import { napraviDvigatel } from "./dvigatel";
import { KLUCH_NERAZBRAN, NACHALO, type Buton } from "./tipove";

const KOREN = process.cwd();
const { otgovori } = napraviDvigatel(BAZA);
const pita = (tekst: string, s = NACHALO) => otgovori({ tekst }, s);

const N = BAZA.namereniya;
const nam = (kluch: string) => {
  const n = N.find((x) => x.kluch === kluch);
  if (!n) throw new Error(`няма намерение ${kluch}`);
  return n;
};
const GOTOVI = { pozdrav: BAZA.pozdrav, nerazbran: BAZA.nerazbran, nerazbranPak: BAZA.nerazbranPak, ostavenKontakt: BAZA.ostavenKontakt };

/** Всички отговори с бутоните им: намеренията и четирите без признаци. */
const OTGOVORI: { ime: string; otgovor: string; butoni: Buton[] }[] = [
  ...N.map((n) => ({ ime: n.kluch, otgovor: n.otgovor, butoni: n.butoni })),
  ...N.filter((n) => n.otgovorPak).map((n) => ({ ime: `${n.kluch} (пак)`, otgovor: n.otgovorPak ?? "", butoni: n.butoni })),
  ...Object.entries(GOTOVI).map(([ime, g]) => ({ ime: `готов: ${ime}`, ...g })),
];
/** Всеки текст, който човек може да види. */
const TEKSTOVE = [
  ...OTGOVORI.flatMap((o) => [{ ime: o.ime, tekst: o.otgovor }, ...o.butoni.map((b) => ({ ime: `${o.ime} · бутон`, tekst: b.tekst }))]),
  ...N.map((n) => ({ ime: `${n.kluch} · етикет`, tekst: n.etiket })),
];

/* ── 1. Строеж ───────────────────────────────────────────────────────────── */

/** Котвите на началната (компонентите в components/landing/v2). */
const KOTVI = new Set([
  "top", "video-otzivi", "demo-firma", "patyat", "otzivi", "uspehi", "klienti", "3d-demota", "services", "kameri", "uslugi-spisak", "video", "ekspert", "roi",
  "faq", "kontakti", "sledvai",
]);
const ZABRANENI = [
  "/admin", "/api", "/ekip", "/t/", "/partnyor", "/oferta", "/puls", "/klient", "/v2", "/pregled", "/razgovorat", "/prezentacia", "/pitch", "/model", "/strategii",
  "/trading", "/ai-trading", "/sreshta", "/konsultacia", "/na-zhivo", "/programa", "/pari-s-ai", "/biznes", "/materiali", "/velko", "/afiliat", "/webinar",
  // курсът чака „пускай“ от Ивайло (app/bezplaten-kurs/layout.tsx)
  "/bezplaten-kurs",
];
const DEMO_PUBLICHNI = ["/demo", "/demo/hotel", "/demo/shop", "/demo/schetovodstvo", "/demo/transport", "/demo/proizvodstvo"];

function imaStranica(put: string): boolean {
  const chasti = put.split("/").filter(Boolean);
  if (existsSync(path.join(KOREN, "app", ...chasti, "page.tsx")) || existsSync(path.join(KOREN, "app/(legal)", ...chasti, "page.tsx"))) return true;
  if (chasti[0] !== "rakovodstva" || chasti.length !== 2) return false;
  return readFileSync(path.join(KOREN, "lib/seo/guides.ts"), "utf8").includes(`slug: "${chasti[1]}"`);
}

describe("строеж на базата", () => {
  it("ключовете са уникални и по шаблон", () => {
    const kl = N.map((n) => n.kluch);
    expect(new Set(kl).size).toBe(kl.length);
    for (const k of kl) expect(k).toMatch(/^[a-z][a-z0-9-]*$/);
    expect(kl).not.toContain(KLUCH_NERAZBRAN);
  });

  it("етикетите и бутоните са до 28 знака", () => {
    const dalgi = [...N.map((n) => n.etiket), ...OTGOVORI.flatMap((o) => o.butoni.map((b) => b.tekst))].filter((t) => t.length > 28 || !t.trim());
    expect(dalgi).toEqual([]);
  });

  it("до 4 бутона, най-много един главен, поне 2 (без отказ и довиждане)", () => {
    for (const o of OTGOVORI) {
      expect(o.butoni.length, o.ime).toBeLessThanOrEqual(4);
      expect(o.butoni.filter((b) => b.glaven).length, o.ime).toBeLessThanOrEqual(1);
      expect(new Set(o.butoni.map((b) => b.tekst)).size, o.ime).toBe(o.butoni.length);
      if (!["otkaz", "dovizhdane"].includes(o.ime)) expect(o.butoni.length, o.ime).toBeGreaterThanOrEqual(2);
    }
  });

  it("отговорите са до 340 знака и до 3 изречения", () => {
    for (const o of OTGOVORI) {
      expect(o.otgovor.length, `${o.ime}: ${o.otgovor.length}`).toBeLessThanOrEqual(340);
      expect(o.otgovor.split(/[.!?]+(?:\s|$)/).filter(Boolean).length, o.ime).toBeLessThanOrEqual(4);
      expect(o.otgovor, o.ime).not.toMatch(/https?:|www\.|promarketing\.pw/i);
    }
  });

  it("всеки бутон води някъде: съществуващ ключ, действие или жив адрес", () => {
    for (const o of OTGOVORI) {
      for (const b of o.butoni) {
        const kade = `${o.ime} → ${b.tekst}`;
        expect(Boolean(b.kam) !== Boolean(b.deistvie), kade).toBe(true);
        if (b.kam) {
          expect(nam(b.kam).kluch, kade).toBe(b.kam);
          expect(b.kam, `${kade}: бутон към себе си`).not.toBe(o.ime);
        }
        if (b.deistvie?.vid !== "vrazka") continue;
        const a = b.deistvie.adres;
        if (/^(tel:\+|viber:\/\/|mailto:)/.test(a)) continue;
        expect(a, kade).toMatch(/^\//);
        const [put, kotva] = a.split("#");
        for (const z of ZABRANENI) expect(put === z.replace(/\/$/, "") || put.startsWith(z.endsWith("/") ? z : `${z}/`), `${kade}: ${a}`).toBe(false);
        if (kotva !== undefined) {
          expect(put, kade).toBe("/");
          expect(KOTVI.has(kotva), `${kade}: ${a}`).toBe(true);
        } else {
          expect(imaStranica(put), `${kade}: ${a}`).toBe(true);
          if (put.startsWith("/demo")) expect(DEMO_PUBLICHNI, kade).toContain(put);
        }
      }
    }
  });

  it("браншът се слага само за шестте ключа от демото и всеки от тях го има", () => {
    const br = N.flatMap((n) => (n.bransh ? [n.bransh] : []));
    expect([...br].sort()).toEqual(Object.keys(DEMO_BRANSHOVE).sort());
  });

  it("имейлът е този от сайта", () => expect(CHAT_IMEIL).toBe(ORG.email));
});

/* ── 2. Законите за текста ───────────────────────────────────────────────── */

const L = "(?<![\\p{L}\\p{N}])";
const R = "(?![\\p{L}\\p{N}])";
const r = (s: string, f = "iu") => new RegExp(s, f);
const ZAKONI: Record<string, RegExp> = {
  dalgoTire: r("[—–]", "u"),
  emoji: r("\\p{Extended_Pictographic}", "u"),
  neXaY: r(`${L}не\\s+(е\\s+|са\\s+|съм\\s+)?[^.!?\\n]{1,60},\\s*(а|но)\\s+`),
  neSamo: r(`${L}не\\s+само${R}`),
  neTochkaNe: r("(^|[.!?]\\s+)Не\\s+[^.!?\\n]{1,30}[.!]\\s+Не\\s+", "u"),
  bezBezBez: r(`${L}без\\s+[^,.!?\\n]{1,30},\\s*без\\s+`),
  predstaviSi: r(`${L}представ(и|ете)\\s+си${R}`),
  prehodi: r(`${L}(нека\\s+(се|ти|ви|разгледаме|бъдем)|работата\\s+е\\s+там|в\\s+крайна\\s+сметка|в\\s+днешния|независимо\\s+дали|освен\\s+това|нещо\\s+повече|с\\s+други\\s+думи|важно\\s+е\\s+да|като\\s+се\\s+има\\s+предвид|както\\s+казах|истината\\s+е|и\\s+още\\s+нещо)`),
  shum: r(`${L}(отключ\\p{L}*|революцион\\p{L}*|иновативн\\p{L}*|безпроблемн\\p{L}*|следващо(то)?\\s+ниво|холистич\\p{L}*|трансформир\\p{L}*|оптимизир\\p{L}*|скалира\\p{L}*|уникалн\\p{L}*|пътешествие|всеобхват\\p{L}*|ключов\\p{L}*|служи\\s+като|представлява)`),
  broshura: r(`${L}(качествен\\p{L}*|професионал(ен|на|но|ни)|индивидуален\\s+подход|широка\\s+гама)${R}`),
  prevod: r(`${L}(в\\s+рамките\\s+на|с\\s+цел\\s+да|по\\s+отношение\\s+на|осъществяван\\p{L}*|предоставяне)`),
  nePlashtash: r(`${L}(не\\s+плащаш|не\\s+плащате|не\\s+дължиш|сигурен\\s+резултат|без\\s+пари|пасивен\\s+доход|втори\\s+доход)`),
  sIvaylo: r(`${L}с\\s+Ивайло(?!\\s+Петев)`),
  sreshtaSIvaylo: r(`${L}(среща|разговор|консултация)\\p{L}*\\s+с\\s+Ивайло`),
  titli: r(`(№\\s*1|${L}(номер\\s+едно|най[- ]добр\\p{L}*|водещ(ата|ият)?\\s+агенция|експерт\\s*№)${R})`),
  petevAi: r("Petev\\.ai", "u"),
  daSeChuem: r(`(да\\s+се\\s+чуем|днес\\s+или\\s+утре|кога\\s+(ти|ви)\\s+е\\s+удобно|не\\s+се\\s+колебай|с\\s+удоволствие|страхотен\\s+въпрос)`),
  samoprinizyavane: r(`${L}(гоня|преследвам|досаждам|натискам|извиняв\\p{L}*|да\\s+не\\s+(ти|ви)\\s+губя\\s+времето|надявам\\s+се\\s+да\\s+не)`),
  pouchitelno: r(`${L}(губиш|губите|грешно|не\\s+сте|трябваше\\s+да)${R}`),
  aiAsistent: r(`${L}аз\\s+съм\\s+(AI|ИИ)|${L}(AI|ИИ)\\s+асистент(ът|а)?\\s+на\\s+ProMarketing`),
  vie: r(`${L}(Вие|Ви|Вас|Вашият?|Вашата|Вашите|моля)${R}`, "u"),
};
const BROI_DNI = r(`(\\d+|${L}(един|два|две|три|седем|четиринадесет|тридесет))\\s*[- ]?(дни|дневн\\p{L}*|ден|седмиц\\p{L}*|месец\\p{L}*)${R}`);
const CENA_CHISLO = r(`(€|${L}(евро|EUR|лв\\.?|лева)${R})`);

describe("законите за текста", () => {
  it.each(Object.entries(ZAKONI))("%s", (_ime, shablon) => {
    expect(TEKSTOVE.filter((t) => shablon.test(t.tekst))).toEqual([]);
  });

  it("гаранция има само в своя отговор, и то в отрицание", () => {
    const s = TEKSTOVE.filter((t) => /гаран/iu.test(t.tekst)).map((t) => t.ime);
    expect(s).toEqual(["garancia", "garancia · етикет"]);
    expect(nam("garancia").otgovor).toMatch(/^Гаранция за резултат не даваме\./);
    expect(nam("garancia").otgovor.match(/гаран/giu)).toHaveLength(1);
  });

  it("брой дни и седмици има само в отговора за срок", () => {
    expect(TEKSTOVE.filter((t) => BROI_DNI.test(t.tekst)).map((t) => t.ime)).toEqual(["srok"]);
    expect(nam("srok").otgovor).toContain("Между 2 и 4 седмици");
    expect(nam("srok").otgovor).toContain("7 до 10 дни");
    expect(nam("srok").otgovor).toContain("до 6 седмици");
  });

  it("докато Ивайло не каже „да“, цена с число няма никъде", () => {
    expect(CENA_OT_EVRO).toBeNull();
    expect(TEKSTOVE.filter((t) => CENA_CHISLO.test(t.tekst))).toEqual([]);
  });

  it("телефонът не е преписан в кода", () => {
    const kod = readFileSync(path.join(KOREN, "lib/chatbot/gotovi/baza.ts"), "utf8");
    expect(kod).not.toMatch(/0877|399 ?963/);
  });

  it("числата за доверие са от rezultati.ts, с датата си", () => {
    const t = nam("doverie").otgovor;
    for (const x of [REZ_KAM, String(CRM.klienti), String(CRM.sreshti), String(AVTO_OBSHTO)]) expect(t).toContain(x);
  });

  it("чатът казва призива: консултация, демо, тестов период, екипът", () => {
    const vsichko = TEKSTOVE.map((t) => t.tekst).join("\n");
    for (const x of [/60 минути онлайн/, /консултант от екипа на Ивайло Петев/, /безплатн\p{L}* демо/iu, /тестов период/iu]) expect(vsichko).toMatch(x);
    // казва какво е: и на „човек ли си“, и на „AI ли си“ отговорът е ясен
    expect(nam("robot").otgovor).toMatch(/^Аз съм автоматичен помощник с готови отговори, без AI\./);
  });
});

/* ── 3. Истински изречения → намерение ───────────────────────────────────── */

const X = KLUCH_NERAZBRAN;

/** От дневника на чата, 22.08–14.12.2026. */
const DNEVNIK: [string, string | string[]][] = [
  ["Какъв LLM си ти?", "robot"],
  ["Кажи цените", "ceni"],
  ["Колко струва?", "ceni"],
  ["Изпрати ми оферта по имейл", "oferta"],
  ["Какво правите?", "uslugi"],
  ["Какви услуги предлагате?", "uslugi"],
  ["А реална ли е това цялото нещо", "doverie"],
  ["Да питам реално ли е това цялото дали изобщш ряботи", "doverie"],
  ["Shopify", "magazin"],
  ["Е коммерс бизнес", "magazin"],
  ["Екомърс", "magazin"],
  ["Продвам продукти", "magazin"],
  ["Аксесуари продавам", "magazin"],
  ["Среща вече имам записана на 20 юли 2027", "imam-chas"],
  ["Имам записан час за 20 юли 2027", "imam-chas"],
  ["Запазил съм час за обаждане", "imam-chas"],
  ["Еми аз те първа стартирам за тва ми тряцват добри инструменти", "novak"],
  ["Ппц всичко аз те първа започвам", "novak"],
  ["Как започваме?", "kak-zapochvame"],
  ["АСЪМ ВИДЕО ОПЕРАТОР СНИМАМ СВАДБИ БАЛОВЕ И РУЖДЕНИ ДНИ", "moyat-biznes"],
  ["СНИМАМ ОПЕРАТОРСАМ", ["moyat-biznes", X]],
  ["Недвижими имоти", "imoti"],
  ["Искам реклама във фейсбук, тик ток", "reklami"],
  ["Ама тя е готова вече", X],
  ["дай ми рецепта за баница", X],
  ["рецепта за бсница искам", X],
  ["npc", X],
  ["баница", X],
  ["what is 2+2?", X],
];

/** Поне по 3 на намерение: обикновено, на шльокавица, с правописна грешка. */
const PO_NAMERENIE: Record<string, string[]> = {
  zapisvane: ["искам консултация", "iskam konsultacia", "искам да си запиша час", "запишете ме за консултацйа", "zapishi mi chas", "kak se zapisva chas", "искам среща за гласов агент", "среща", "кога имате свободен час", "безплатна консултация", "искам среща, колко струва"],
  chovek: ["искам да говоря с човек", "обадете ми се", "obadete mi se", "звъннете ми утре", "звънете ми моля", "zvunnete mi", "искам човек", "може ли да ми се обадите", "бих хотел да ми се обадите", "няма ли човек", "свържете ме с някой", "обадтее ми се"],
  kontakt: ["какъв ви е телефонът", "telefon za vruzka", "къде се намирате", "kude se namirate", "работно време", "работно врме", "дайте ми телефона си", "как да се свържа с вас", "имате ли офис", "работите ли в Русе"],
  "imam-chas": ["искам да преместя часа си", "iskam da premestq chasa", "вече имам среща с вас", "искам да отменя срещата", "отменете ми срещтта", "записах се за утре", "искам да откажа часа"],
  "iztrii-danni": ["изтрийте ми данните", "iztriite mi dannite", "спрете да ми звъните", "отпишете ме", "не ми звънете повече", "не ми звъннете повече"],
  oferta: ["искам оферта", "iskam oferta", "пратете ми оферта", "направете ми офетра", "може ли оферта за фирмата ми"],
  otkaz: ["не, благодаря", "ne blagodarq", "не сега", "спрете", "не ме интересува", "не ме интерсува", "не мерси"],
  ceni: [
    "каква е цената", "kolko struva", "cenata", "KAJI CENITE", "колко пари е", "колко сртува", "цените моля", "скъпо ли е", "искам бот за салона, на каква цена", "колко ще ми излезе", "колко струва гласовият агент",
    "здравейте колко струва чатбот", "не искам среща, каква е цената", "бих хотел да знам цената", "ценоразпис", "имам салон, колко струва", "колко е месечната такса", "цена чатбот", "на каква цена е сайтът", "от колко почват цените",
  ],
  srok: ["за колко време става", "za kolko vreme", "кога ще е готово", "какъв е срокът", "колко вреем отнема", "сроковете какви са", "колко време отнема един сайт"],
  "kak-zapochvame": ["откъде да започна", "kak zapochvame", "как става", "какви са стъпките", "как зпочваме", "искам да започнем", "искам да ви стана клиент"],
  demo: ["искам демо", "iskam demo", "покажете ми как работи", "може ли демонстрация", "искам дмо и демо"],
  "testov-period": ["тестов период", "testov period", "мога ли да го пробвам", "има ли пробен период", "колко време е тестовият период", "тестоф период"],
  garancia: ["имате ли гаранция", "garanciq davate li", "гарнция има ли", "какво става ако не стане", "връщате ли парите"],
  doverie: ["работи ли наистина", "realno li e", "имате ли отзиви", "otzivi", "измама ли е", "мошеници", "какви резултати имате", "имате ли доволни клеинти"],
  "za-kogo": ["за какви фирми е", "за малък бизнес става ли", "za malki firmi", "работите ли с малки фирми", "сам съм във фирмата", "за каккви фирми е"],
  poddrazhka: ["кой го поддържа после", "има ли поддръжка", "poddrujka ima li", "какво става ако се счупи", "подръжка"],
  danni: ["какво става с данните ми", "dannite mi kade sa", "gdpr", "къде се пазят данните", "лични дани"],
  integracii: ["работи ли с моя сайт", "raboti li s viber", "имате ли интеграция с hubspot", "работи ли с Shopify", "интеграциа с програмата ни"],
  "sam-li": ["трябва ли да съм програмист", "не разбирам от компютри", "slojno li e", "трудно ли е за ползване", "трябват ли технически познания", "техничеки познания"],
  ezik: ["говори ли български", "govori li bulgarski", "на български ли е", "на какъв език говори", "говори ли на блгарски"],
  konsultaciya: ["какво става на консултацията", "kolko trae konsultaciqta", "колко време трае консултацията", "как да се подготвя за срещата", "как протича конслтацията", "онлайн ли е консултацията"],
  "reklamen-budjet": ["какъв бюджет ми трябва за реклама", "byudjet za reklama", "рекламен бюджет", "бюджетт за реклами"],
  bezplatno: ["безплатно ли е", "bezplatno li e", "кое е безплатно", "колко струва консултацията", "консултацията платена ли е", "безплатн ли е", "демото безплатно ли е"],
  plashtane: ["може ли на вноски", "moje li na vnoski", "как се плаща", "разсрочено плащане", "договора за колко време е", "как да се откажа от договора", "расрочено плащане"],
  polza: ["каква е ползата", "kakva polza imam", "защо ми е това", "какво печеля аз", "каква пулза"],
  greshki: ["ами ако сбърка", "ami ako sburka", "какво прави ако не знае отговора", "ако згреши"],
  zamestva: ["ще замени ли служителите ми", "shte zameni li horata", "вместо служител ли е", "ще замени ли хората ни", "ще замени ли служитлите"],
  modeli: ["кои модели ползвате", "chatgpt", "защо да не ползвам чат гпт", "ползвате ли claude", "koi modeli polzvate"],
  studeni: ["правите ли студени обаждания", "studeni obajdaniq", "да звъни на непознати", "студенни обаждания"],
  portfolio: ["имате ли портфолио", "portfolio", "покажете примери", "какво сте правили досега", "портвфолио"],
  uslugi: ["какво предлагате", "kakvo pravite", "какво е това", "услуги", "с какво се занимавате", "разкажете ми повече", "какво прдлагате"],
  "glasov-agent": ["гласов агент", "glasov agent", "кол център", "телефона ми звъни постоянно и не смогвам", "не смогвам с обажданията", "агент който вдига телефона", "гласов агент за телефона", "пропускам обаждания", "гласвов агент", "kol centar"],
  "chat-agent": ["искам чатбот", "chatbot", "чат бот за сайта", "бот за инстаграм", "да отговаря на съобщения", "чадбот", "4atbot"],
  "ai-agenti": ["ai агент", "ai agent", "виртуален асистент", "агенти за фирмата", "виртуалн асистент"],
  crm: ["crm", "искам CRM система", "губя клиенти", "црм", "система за клиентите", "система за клиетни"],
  reklami: ["правите ли реклами", "reklama vuv facebook", "нямам клиенти", "искам повече клиенти", "маркетинг", "риклами", "instagram"],
  sadarzhanie: ["правите ли видеа", "videa za tiktok pravite li", "постове за социалните мрежи", "рекламно видео", "съдаржание"],
  "demo-3d": ["3d", "искам 3д модел на къща", "3d razhodka", "виртуална разходка", "визуализаця"],
  sait: ["искам сайт", "iskam sait", "изработка на уебсайт", "направете ми онлайн магазин", "изработка на сйат", "лендинг страница"],
  seo: ["seo", "сео", "искам да излизам в гугъл", "да ме намират в google", "гугал"],
  kameri: ["камери в магазина", "kameri", "крадат ми от склада", "видеонаблюдение", "видеонаблюдене"],
  softuer: ["софтуер по поръчка", "softuer", "искам мобилно приложение", "складова програма", "софтуеър"],
  avtomatizacii: ["автоматизация", "avtomatizaciq", "искам AI", "изкуствен интелект", "аftоматизация", "автомтизация", "губя време с документи", "клиентите ми не идват на часа"],
  vaucher: ["обучение с ваучер", "vaucher", "агенция по заетостта", "вучер"],
  obucheniya: ["имате ли курс", "искам да се запиша за курса", "kurs", "искам да се науча", "менторство", "обучние", "obuchenie"],
  ivailo: ["кой е Ивайло Петев", "ivailo petev", "ивайло", "petev ai", "ивало петев"],
  firma: ["кои сте вие", "koi ste vie", "разкажете нещо за вас", "промаркетинг", "промаркетнг"],
  salon: ["имам фризьорски салон", "salon za krasota", "маникюр", "фризьроски салон", "барбершоп", "ai за салон"],
  klinika: ["зъболекарски кабинет", "stomatolog sum", "клиника", "работите ли с болници", "стоматолг", "ветеринар съм"],
  serviz: ["автосервиз", "avtoserviz", "имам сервиз за коли", "автосервис", "автомивка"],
  hotel: ["имам хотел", "restorant", "къща за гости", "ресторнат", "хотел и спа център"],
  imoti: ["брокер съм", "imoti", "агенция за недвижими имоти", "недвжими имоти"],
  magazin: ["онлайн магазин", "onlain magazin", "продавам дрехи", "имам магазин", "онлаин мгазин", "e-commerce", "електронен магазин"],
  advokati: ["адвокат съм", "advokat", "адвокатска кантора", "адвокта"],
  schetovodstvo: ["счетоводна кантора", "schetovoditel sum", "счетоводител", "щетоводител съм счетоводство", "считоводител"],
  stroitelstvo: ["строителна фирма", "имам строителна фирма", "stroitelstvo", "правя ремонти", "строитлна фирма"],
  transport: ["транспортна фирма", "transport", "имам камиони", "траспорт"],
  proizvodstvo: ["производство", "proizvodstvo", "имаме цех", "имам малък цех за сладки", "произвотство"],
  zastrahovane: ["застрахователен брокер", "zastrahovki", "застраховки", "застрховки"],
  novak: ["тепърва започвам", "tepurva zapochvam", "нов бизнес", "искам да започна бизнес", "нямам още фирма", "начинаещ съм", "тепарва започвам"],
  "moyat-biznes": ["занимавам се с кетъринг", "imam firma", "имам бизнес", "фотограф съм", "имам бизнес с цветя", "правя сватбени торти", "пекарна", "имам агенция за коли под наем", "имам фирма за почистване", "фтограф съм"],
  rabota: ["търся работа", "tursq rabota", "искам да работя при вас", "имате ли свободни позиции", "търсья работа"],
  partnyorstvo: ["партньорство", "partnyorstvo", "искам да ви предложа нещо", "предложение за сътрудничество", "партнорство"],
  "klient-problem": ["ваш клиент съм и имам проблем", "ne mi raboti", "системата не работи", "чат бота ви не работи", "имам проблм", "спря да работи"],
  pozdrav: ["здравей", "zdravei", "Здравейте!", "добър ден", "здравеите", "здр", "ало"],
  blagodarya: ["благодаря", "blagodarq", "мерси", "блгодаря"],
  dovizhdane: ["довиждане", "chao", "приятен ден", "довижданее", "лека вечер"],
  robot: ["робот ли си", "robot li si", "ти човек ли си", "ai ли си", "изкуствен интелект ли си", "с кого говоря", "за какво е този чат", "рбот ли си", "бот ли си"],
  "kak-si": ["как си", "kak si", "какво правиш", "как върви", "каък си"],
  obida: ["майната ви", "бота е тъп", "maina ti", "тъпо", "пълен боклук", "глупвав си", "това е тъпо"],
  en: ["hello", "how much is it", "do you speak english", "i need help", "can you help me", "helo do you speak english"],
  telefon: ["телефон", "telefon", "viber", "телефонът", "имеил"],
  yasno: ["ок", "ok", "добре", "разбрах", "ясно", "добрее", "имам въпрос", "чудесно"],
  da: ["да", "da", "искам", "хайде", "става", "може", "ами да"],
};

/** Пробата от 24.12.2026: изречения, които базата бъркаше, преди да я оправим. */
const PROBA: [string, string | string[]][] = [
  ["какви са таксите", "ceni"],
  ["има ли скрити такси", "ceni"],
  ["има ли допълнителни такси", "ceni"],
  ["какъв бюджет ми трябва", "ceni"],
  ["не искам да плащам много", "ceni"],
  ["карам такси", "transport"],
  ["имам такси фирма", "transport"],
  ["имам бюджет 5000 лв за реклама", "reklamen-budjet"],
  ["нямам бюджет за реклама", "reklamen-budjet"],
  ["нямам пари", "bezplatno"],
  ["нямам бюджет", "bezplatno"],
  ["имате ли безплатно обучение", "vaucher"],
  ["работите ли в сферата на недвижимите имоти", "imoti"],
  // „съм“ не е „сам“
  ["зъболекар съм, може ли AI да записва часове", "klinika"],
  ["адвокат съм и искам да го направя", "advokati"],
  ["az sam advokat", "advokati"],
  ["мога ли сам да го направя", "sam-li"],
  ["работя сама", "za-kogo"],
  ["нямам служители", "za-kogo"],
  ["кога мога да започна", "kak-zapochvame"],
  ["готов съм да започна", "kak-zapochvame"],
  ["какво ви трябва от мен", "kak-zapochvame"],
  ["утре може ли да се чуем", "chovek"],
  ["да поговорим", "chovek"],
  ["може ли по-късно да ми звъннете", "chovek"],
  ["искам да говоря с Ивайло", "chovek"],
  ["с Ивайло ли ще говоря", "konsultaciya"],
  ["с кого ще говоря", "konsultaciya"],
  ["кой ще води срещата", "konsultaciya"],
  ["кой те е направил", "robot"],
  ["как работиш", "robot"],
  ["как работите", "kak-zapochvame"],
  ["кой стои зад това", "firma"],
  ["връщате ли пари", "garancia"],
  ["какво ако не съм доволен", "garancia"],
  ["може ли на изплащане", "plashtane"],
  ["плащане с дебитна карта", "plashtane"],
  ["ще си помисля", "otkaz"],
  ["по-късно", "otkaz"],
  ["не", "otkaz"],
  ["не искам", "otkaz"],
  ["няма нужда", "otkaz"],
  ["по-късно ще запиша час", "zapisvane"],
  ["не мога да си запиша час", "klient-problem"],
  ["не се отваря календарът", "klient-problem"],
  ["нещо не е наред", "klient-problem"],
  ["кога е срещата ми", "imam-chas"],
  ["кога ми е часът", "imam-chas"],
  ["не получих имейл с линк", "imam-chas"],
  ["закъснявам за срещата", "imam-chas"],
  ["откъде имате номера ми", "iztrii-danni"],
  ["защо ми звъните", "iztrii-danni"],
  ["какво ще получа", "polza"],
  ["нямам време", "polza"],
  ["защо да избера вас", "doverie"],
  ["с какво сте по-добри от другите", "doverie"],
  ["имате ли конкуренти", "doverie"],
  ["произвеждаме мебели", "proizvodstvo"],
  ["мебели по поръчка", "proizvodstvo"],
  // ругатните печелят пред темата, за да не отговаряме с реклама на чатбота
  ["глупав бот", "obida"],
  ["тъп чатбот", "obida"],
  ["нищо не разбираш", "obida"],
  ["не разбирам какво предлагате", "uslugi"],
];

const IZVAN: string[] = [
  "asdf", "какво е времето", "какво е времето в София утре", "кой спечели мача", "колко е 5 по 7", "колко е часът", "разкажи виц", "столицата на Франция", "как се прави мусака",
  "курсът на долара", "къде е най-близката аптека", "напиши ми стихотворение", "кой е президентът на САЩ", "намери ми полет до Рим", "колко калории има банан", "???", "123",
  "баба ми е болна", "кога е Великден", "обичам те", "какъв филм да гледам", "преведи ми това изречение", "лотария", "търговски център", "колко тежи китът", "подаръци за коледа", "искам да резервирам маса", "какво прави президентът", "имам 3 деца", "лекарства за грип", "как се отглеждат домати", "цената на тока", "искам да си купя кола", "защо небето е синьо",
  // на една буква от признак, но извън темата
  "каква марка е колата", "регистрация на търговска марка", "лайка за чай", "тапи за уши", "фирма за извозване на боклук", "имате ли лиценз",
  "песен за рожден ден", "готвя за празника", "имам", "ъъъ", "рецепта за тиквеник", "коя е най-високата планина", "левски цска", "2+2", "мога ли да имам куче", "утре вали ли",
];

const TABLICA: [string, string | string[]][] = [
  ...DNEVNIK,
  ...PROBA,
  ...Object.entries(PO_NAMERENIE).flatMap(([k, red]) => red.map((t): [string, string] => [t, k])),
  ...IZVAN.map((t): [string, string] => [t, X]),
];

/* Двете поправки в razpoznai.ts, които базата извади. */
describe("разпознаването, проверено с истинската база", () => {
  it("забраната важи само за точната дума: „рекламация“ не сваля „реклами“", () => {
    const mini = napraviDvigatel({
      ...BAZA,
      namereniya: [{ kluch: "r", etiket: "Р", tezhest: 1, priznaci: ["реклам*"], bez: ["рекламации"], otgovor: "Р", butoni: [] }],
    });
    expect(mini.otgovori({ tekst: "реклами" }).namerenie).toBe("r");
    expect(mini.otgovori({ tekst: "рекламации" }).namerenie).toBe(X);
  });

  it("една дума не изпълнява две думи от фразата: „съм“ не е „сам съм“", () => {
    expect(pita("адвокат съм").namerenie).toBe("advokati");
    expect(pita("сам съм").namerenie).toBe("za-kogo");
  });
});

describe("таблицата с изречения", () => {
  it("е поне 180 изречения, от тях поне 25 извън темата, без повторения", () => {
    expect(TABLICA.length).toBeGreaterThanOrEqual(180);
    expect(IZVAN.length).toBeGreaterThanOrEqual(25);
    expect(new Set(TABLICA.map(([t]) => t)).size).toBe(TABLICA.length);
  });

  it.each(TABLICA)("„%s“ → %s", (tekst, ochakvano) => {
    const dadeno = pita(tekst).namerenie;
    expect(Array.isArray(ochakvano) ? ochakvano : [ochakvano]).toContain(dadeno);
  });

  it("всяко намерение е достижимо с поне 3 изречения, а бутонът му дава неговия отговор", () => {
    for (const n of N) {
      expect((PO_NAMERENIE[n.kluch] ?? []).length, n.kluch).toBeGreaterThanOrEqual(3);
      const o = otgovori({ kam: n.kluch }, NACHALO);
      expect(o.namerenie).toBe(n.kluch);
      expect(o.tekst).toBe(n.otgovor);
    }
    for (const k of Object.keys(PO_NAMERENIE)) expect(nam(k).kluch).toBe(k);
  });

  it("етикетът на всяка тема, написан на ръка, води до някой отговор", () => {
    const nemi = N.filter((n) => n.tezhest > 0 && pita(n.etiket).namerenie === X).map((n) => n.etiket);
    expect(nemi).toEqual([]);
  });
});

/* ── 5. Разговори от край до край ────────────────────────────────────────── */

describe("разговори", () => {
  it("помни салона, когато после питат за цена", () => {
    const a = pita("имам салон");
    expect(a.sastoyanie.bransh).toBe("salon");
    const b = pita("колко струва", a.sastoyanie);
    expect(b.namerenie).toBe("ceni");
    expect(b.sastoyanie.bransh).toBe("salon");
    expect(pita("искам час", b.sastoyanie)).toMatchObject({ namerenie: "zapisvane", deistvie: { vid: "zapisvane" }, sastoyanie: { bransh: "salon" } });
  });

  it("„кажи цените“ два пъти подред дава по-директния отговор", () => {
    const a = pita("кажи цените");
    expect(a.tekst).toBe(nam("ceni").otgovor);
    expect(pita("кажи цените", a.sastoyanie).tekst).toBe(nam("ceni").otgovorPak);
  });

  it("две неразбрани подред водят към човек", () => {
    const a = pita("баница");
    expect(a.tekst).toBe(BAZA.nerazbran.otgovor);
    expect(pita("asdf", a.sastoyanie).tekst).toBe(BAZA.nerazbranPak.otgovor);
  });

  it("темата не се губи, когато питат за цената ѝ", () => {
    expect(pita("колко струва гласовият агент").butoni[0].kam).toBe("glasov-agent");
  });

  it("написан телефон отваря формата", () => {
    expect(pita("0888 123 456")).toMatchObject({ tekst: BAZA.ostavenKontakt.otgovor, deistvie: { vid: "forma", telefon: "0888123456" } });
  });

  it("„да“ след „искам човек“ отваря формата", () => {
    const predi = pita("искам да говоря с човек");
    expect(pita("да", predi.sastoyanie)).toMatchObject({ namerenie: "da", tekst: BAZA.ostavenKontakt.otgovor, deistvie: { vid: "forma" } });
  });

  it("„да“ след цената води към записването, без да пренасочва само", () => {
    const predi = pita("колко струва");
    const r = pita("да", predi.sastoyanie);
    expect(r.namerenie).toBe("zapisvane");
    expect(r.butoni[0]).toMatchObject({ glaven: true, deistvie: { vid: "zapisvane" } });
  });

  it("„да“ в началото е обикновен отговор с теми", () => {
    expect(pita("да")).toMatchObject({ namerenie: "da", tekst: nam("da").otgovor });
    expect(pita("да").deistvie).toBeUndefined();
  });

  it("отказът няма бутон за час", () => {
    expect(nam("otkaz").butoni.some((b) => b.deistvie?.vid === "zapisvane")).toBe(false);
  });
});
