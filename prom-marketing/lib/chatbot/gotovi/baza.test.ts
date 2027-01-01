// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ORG } from "@/lib/seo/site";
import { SAIT_TEL_DISPLAY } from "@/lib/site/kontakt";
import { FIRMA_DANNI } from "@/lib/firma/danni";
import { DEMO_BRANSHOVE } from "@/lib/site/priziv";
import { AVTO_OBSHTO, CRM, REZ_KAM } from "@/lib/site/rezultati";
import { BAZA, CENA_OT_EVRO, CHAT_EIK, CHAT_IMEIL } from "./baza";
import { PROVERKA_BRANSHOVE2 } from "./baza-branshove2";
import { PROVERKA_PRAKTICHNI } from "./baza-praktichni";
import { PROVERKA_VAZRAZHENIYA } from "./baza-vazrazheniya";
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
  "/admin", "/api", "/ekip", "/t/", "/partnyor", "/oferta", "/puls", "/klient", "/v2", "/pregled", "/razgovorat", "/prezentacia", "/chas", "/kampania", "/pitch", "/model", "/strategii",
  "/trading", "/ai-trading", "/sreshta", "/konsultacia", "/na-zhivo", "/programa", "/pari-s-ai", "/biznes", "/materiali", "/velko", "/afiliat", "/webinar",
  // курсът чака „пускай“ от Ивайло (app/bezplaten-kurs/layout.tsx)
  "/bezplaten-kurs",
];
const DEMO_PUBLICHNI = ["/demo", "/demo/hotel", "/demo/shop", "/demo/schetovodstvo", "/demo/transport", "/demo/proizvodstvo"];

function imaStranica(put: string): boolean {
  const chasti = put.split("/").filter(Boolean);
  if (existsSync(path.join(KOREN, "app", ...chasti, "page.tsx")) || existsSync(path.join(KOREN, "app/(legal)", ...chasti, "page.tsx"))) return true;
  if (chasti[0] !== "rakovodstva" || chasti.length !== 2) return false;
  // ръководствата са по един файл в lib/seo/rakovodstva, а guides.ts само ги събира
  const fayl = path.join(KOREN, "lib/seo/rakovodstva", `${chasti[1]}.ts`);
  return readFileSync(existsSync(fayl) ? fayl : path.join(KOREN, "lib/seo/guides.ts"), "utf8").includes(`slug: "${chasti[1]}"`);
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

  it("ЕИК-ът е този от фактурите и стои в отговора за фирмените данни", () => {
    expect(CHAT_EIK).toBe(FIRMA_DANNI.eik);
    expect(N.find((n) => n.kluch === "firmeni-danni")?.otgovor).toContain(CHAT_EIK);
  });

  it("плащането е с превод или с карта по линк, както пише в отговорите към фирмите", () => {
    expect(readFileSync(path.join(KOREN, "lib/site/otgovori-firmi.ts"), "utf8")).toMatch(/линк за плащане с карта/);
    expect(nam("plashtane").otgovor).toMatch(/по банков път по проформа фактура или с карта по линк за плащане/);
  });

  it("въпросът за записа на чата води към политиката", () => {
    expect(nam("zapis-na-razgovora").otgovor).toMatch(/^Да, разговорът се записва/);
    expect(nam("zapis-na-razgovora").butoni.map((b) => b.tekst)).toEqual(["Поверителност", "Остави телефон"]);
  });

  it("при оставен контакт има път и без телефон: имейлът", () => {
    expect(BAZA.ostavenKontakt.butoni.some((b) => b.deistvie?.vid === "vrazka" && b.deistvie.adres === `mailto:${CHAT_IMEIL}`)).toBe(true);
  });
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
    expect(nam("srok").otgovor).toContain("6 до 10 седмици");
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
  "iztrii-danni": ["изтрийте ми данните", "iztriite mi dannite", "спрете да ми звъните", "отпишете ме", "не ми звънете повече", "не ми звъннете повече", "спрете"],
  chakam: ["още не ми звъните", "никой не ми се обади", "nikoi ne mi se obadi", "чакам обаждане", "чакам от вчера", "чакам обажадне"],
  oferta: ["искам оферта", "iskam oferta", "пратете ми оферта", "направете ми офетра", "може ли оферта за фирмата ми"],
  otkaz: ["не, благодаря", "ne blagodarq", "не сега", "не ме интересува", "не ме интерсува", "не мерси"],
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
  poddrazhka: ["кой го поддържа после", "има ли поддръжка", "poddrujka ima li", "какво става ако се счупи", "подръжка", "поддръжка с киберсигурност", "абонамент за поддръжка"],
  kibersigurnost: ["киберсигурност", "kiber sigurnost", "киберсигорност", "защита на сайта", "пентест"],
  haknat: ["хакнаха ни сайта", "haknaha ni saita", "имаме вирус"],
  "firmeni-danni": ["какъв ви е ЕИК", "eik", "булстат", "фирмени данни", "данни за фактура", "булсат"],
  danni: ["какво става с данните ми", "dannite mi kade sa", "gdpr", "къде се пазят данните", "лични дани"],
  integracii: ["работи ли с моя сайт", "raboti li s viber", "имате ли интеграция с hubspot", "работи ли с Shopify", "интеграциа с програмата ни"],
  "sam-li": ["трябва ли да съм програмист", "не разбирам от компютри", "slojno li e", "трудно ли е за ползване", "трябват ли технически познания", "техничеки познания"],
  ezik: ["говори ли български", "govori li bulgarski", "на български ли е", "на какъв език говори", "говори ли на блгарски"],
  konsultaciya: ["какво става на консултацията", "kolko trae konsultaciqta", "колко време трае консултацията", "как да се подготвя за срещата", "как протича конслтацията", "онлайн ли е консултацията"],
  "reklamen-budjet": ["какъв бюджет ми трябва за реклама", "byudjet za reklama", "рекламен бюджет", "бюджетт за реклами"],
  bezplatno: ["безплатно ли е", "bezplatno li e", "кое е безплатно", "колко струва консултацията", "консултацията платена ли е", "безплатн ли е", "демото безплатно ли е"],
  plashtane: ["може ли на вноски", "moje li na vnoski", "как се плаща", "разсрочено плащане", "договора за колко време е", "как да се откажа от договора", "расрочено плащане"],
  polza: ["каква е ползата", "kakva polza imam", "защо ми е това", "какво печеля аз", "каква пулза"],
  "zapis-na-razgovora": [
    "записвате ли разговора", "пазите ли разговора", "какво става с това, което пиша тук", "записва ли се чатът", "zapisvate li razgovora",
    "пазите ли съобщенията ми", "кой чете това, което пиша", "записвате ли разговорите",
  ],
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
  partnyorstvo: ["партньорство", "partnyorstvo", "искам да препоръчам клиент", "предложение за сътрудничество", "партнорство"],
  predlozhenie: ["предлагам услуги", "predlagam uslugi", "искам да ви предложа нещо", "имам предложение", "предложение за вас", "предлагам услгуи"],
  "klient-problem": ["ваш клиент съм и имам проблем", "ne mi raboti", "системата не работи", "чат бота ви не работи", "имам проблм", "спря да работи"],
  pozdrav: ["здравей", "zdravei", "Здравейте!", "добър ден", "здравеите", "здр", "ало"],
  blagodarya: ["благодаря", "blagodarq", "мерси", "блгодаря"],
  dovizhdane: ["довиждане", "chao", "приятен ден", "довижданее", "лека вечер"],
  robot: ["робот ли си", "robot li si", "ти човек ли си", "ai ли си", "изкуствен интелект ли си", "с кого говоря", "за какво е този чат", "рбот ли си", "бот ли си"],
  "kak-si": ["как си", "kak si", "какво правиш", "как върви", "каък си"],
  obida: ["майната ви", "бота е тъп", "maina ti", "тъпо", "пълен боклук", "глупвав си", "това е тъпо"],
  en: ["hello", "how much is it", "do you speak english", "i need help", "can you help me", "helo do you speak english"],
  telefon: ["телефон", "telefon", "viber", "телефонът", "имеил"],
  dobre: ["ок", "ok", "добре", "добрее", "окей", "супер"],
  yasno: ["разбрах", "ясно", "имам въпрос", "чудесно", "да попитам", "razbrah"],
  da: ["да", "da", "искам", "хайде", "става", "може", "ами да"],
};

/** Новите намерения носят изреченията си в своите файлове (база v2, 27.12.2026). */
for (const [t, k] of [...PROVERKA_PRAKTICHNI.po, ...PROVERKA_VAZRAZHENIYA.po, ...PROVERKA_BRANSHOVE2.po]) (PO_NAMERENIE[k] ??= []).push(t);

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

/**
 * Независимата проверка от 24.12.2026: изречения, които базата бъркаше или можеше да обърка.
 * Отказ („не сега“, „спрете“), оплакване („още не ми звъните“), „не“ по средата на изречение,
 * думи на една буква от друг признак и браншове, които липсваха.
 */
const PROVERKA: [string, string | string[]][] = [
  ["коя марка ти харесва", X], ["искам реклама за малка пекарна, ти ли ги правиш", "reklami"], ["майка ти", "obida"], ["мамка ви", "obida"],
  ["майка ви", "obida"], ["maika ti", "obida"], ["мамка му", "obida"], ["чакам от вчера и още не ми звъните", "chakam"], ["защо не ми пишете", "chakam"],
  ["не ми звъните вече два дни", "chakam"], ["не ми звънете", "iztrii-danni"], ["не ми звъните повече", "iztrii-danni"],
  ["не ми звъните", "iztrii-danni"], ["спрете да ми звъните, от вчера ми звъните 5 пъти", "iztrii-danni"], ["не ми се обаждайте", "iztrii-danni"],
  ["не ми се обаждайте повече", "iztrii-danni"], ["моля не ме безпокойте", "iztrii-danni"], ["оставете ме на мира", "iztrii-danni"],
  ["не желая да ми звъните", "iztrii-danni"], ["unsubscribe", "iztrii-danni"], ["не искам да ми пишете повече", "iztrii-danni"],
  ["престанете да ми пишете", "iztrii-danni"], ["не ми пишете", "iztrii-danni"], ["махнете ме от списъка", "iztrii-danni"],
  ["не ми звънете от този номер", "iztrii-danni"], ["още не ми звънете", "iztrii-danni"], ["защо не ми звъните", "chakam"], ["не се обадихте", "chakam"],
  ["чакам оферта от вас", "chakam"], ["чакам отговор", "chakam"], ["никой не ми звънна", "chakam"], ["оставих телефон и никой не се обади", "chakam"],
  ["още не сте ми звъннали", "chakam"], ["чакам вече три дни", "chakam"], ["колко да чакам", "chakam"],
  ["не вдигаме телефона, когато сме заети", "glasov-agent"], ["искам да ми звъннете", "chovek"], ["никой не ми отговаря", "klient-problem"],
  ["никой не ми помага с рекламите", ["klient-problem", "reklami"]], ["не искам нищо сложно, само бот за инстаграм", "chat-agent"],
  ["сега не ползвам нищо, как да започна", "kak-zapochvame"], ["защо не вдигате сега", "klient-problem"], ["спрете рекламата ми", "reklami"],
  ["спрете спама", "iztrii-danni"], ["сега не ползвам CRM, колко струва", "ceni"], ["сега не вдигаме телефона навреме", "glasov-agent"],
  ["интересува ме чатбот, не реклами", "chat-agent"], ["интересува ме цената, не демото", "ceni"], ["не желая да губя клиенти", "crm"],
  ["спрете рекламите ми и направете нови", "reklami"], ["сега не", "otkaz"], ["в момента не желая", "otkaz"], ["може би друг път", "otkaz"],
  ["друг път ще пиша", "otkaz"], ["сега не мога", "otkaz"], ["не желая", "otkaz"], ["не искам нищо", "otkaz"], ["благодаря, не", "otkaz"],
  ["добре, ще помисля", "otkaz"], ["спрете да пишете", "iztrii-danni"], ["спрете вече", "iztrii-danni"], ["стоп", "iztrii-danni"],
  ["Спрете!", "iztrii-danni"], ["спрете да питате", "otkaz"], ["искам да отговаря извън работно време", "chat-agent"],
  ["клиентите пишат извън работно време и ги губя", "chat-agent"], ["може ли AI да вдига извън работно време", ["chat-agent", "glasov-agent"]],
  ["какво е работното ви време", "kontakt"], ["работи ли с Microinvest", X], ["работи ли с Supto", X], ["работи ли през нощта", "chat-agent"],
  ["има ли връзка с google календар", "integracii"], ["работи ли с viber", "integracii"], ["работи ли", "doverie"], ["наистина ли работи", "doverie"],
  ["работи ли с opencart", "integracii"], ["magento", "integracii"], ["работи ли с hubspot", "integracii"],
  ["колко ви е телефонният агент", ["glasov-agent", "ceni"]], ["вашият телефонен агент говори ли на диалект", "glasov-agent"],
  ["правите ли телефонен агент, пиша ви от Русе", "glasov-agent"], ["искам да ви питам за телефонния агент", "glasov-agent"],
  ["как ви работи телефонният агент", "glasov-agent"], ["искам сайт с форма за контакт", "sait"], ["дайте телефонен номер", "kontakt"],
  ["какъв ви е телефонният номер", "kontakt"], ["телефони за връзка", "kontakt"], ["откъде имате информация за мен", "iztrii-danni"],
  ["изтрива ли данните агентът", "danni"], ["кой ви даде имейла ми", "iztrii-danni"], ["кой ви даде право да ми звъните", "iztrii-danni"],
  ["от къде имате данните ми", "iztrii-danni"], ["изтрийте данните ми от агента", "iztrii-danni"], ["финансов консултант съм", "moyat-biznes"],
  ["бизнес консултант съм", "moyat-biznes"], ["правя консултации по хранене", "moyat-biznes"],
  ["предлагам консултации за данъци онлайн", "moyat-biznes"], ["искам бот който да записва среща с клиенти", "chat-agent"],
  ["искам среща с консултант", "zapisvane"], ["как се записва среща", "zapisvane"], ["не искам да чакам, запишете ми час", "zapisvane"],
  ["не искам да пиша тук, искам среща", "zapisvane"], ["не искам да губя време, запишете ми час", "zapisvane"],
  ["монтираме опънати тавани", "stroitelstvo"], ["правим окачени тавани", "stroitelstvo"], ["не искам ботът да говори глупости на клиентите", "greshki"],
  ["няма ли да прави глупости", "greshki"], ["скапан чатбот", "obida"], ["тъпанар", "obida"], ["ти си тъпан", "obida"],
  ["ботът говори глупости", "obida"], ["скапана работа", "obida"], ["глупости", "obida"], ["агентът може ли да говори с двама души", "glasov-agent"],
  ["агентът записва ли часове", "glasov-agent"], ["ботът отговаря ли нощем", "chat-agent"], ["може ли ботът да записва часове", "chat-agent"],
  ["ботът е тъп", "obida"], ["ботът не работи", "klient-problem"], ["агентът ако сбърка", "greshki"], ["може ли AI да пише документи", "avtomatizacii"],
  ["може ли AI да прави графици", "avtomatizacii"], ["ти ли AI си", "robot"], ["ти ли си AI", "robot"], ["how much does a chatbot cost", "en"],
  ["I want a website", "en"], ["do you work with shopify", "en"], ["i need a voice agent", "en"], ["where are you located", "en"], ["is it free", "en"],
  ["can I talk to a human", "en"], ["hello, колко струва", "ceni"], ["hello искам сайт", "sait"], ["hello, I would like a quote", "en"],
  ["we need a crm", "en"], ["hello can someone call me", "en"], ["въвеждам данни в ексел по цял ден", "avtomatizacii"],
  ["искам AI да въвежда данни от фактури", "avtomatizacii"], ["преписвам данни от едно място на друго", "avtomatizacii"],
  ["забравям сроковете на клиентите", "avtomatizacii"], ["искам да следя срокове по договори", "avtomatizacii"],
  ["искам AI да прави оферта вместо мен", "avtomatizacii"], ["имам 5000 контакти в ексел", "avtomatizacii"], ["дайте контакти", "kontakt"],
  ["имате ли контакти", "kontakt"], ["кой прави оферта", "oferta"], ["имам сервиз за телефони", "moyat-biznes"],
  ["сервиз за бяла техника", "moyat-biznes"], ["сервиз за климатици имам", "moyat-biznes"], ["продавам телефони", "magazin"],
  ["имам автосервиз", "serviz"], ["сервиз за компютри", "moyat-biznes"], ["работите ли в строителството", "stroitelstvo"],
  ["работите ли в туризма", "hotel"], ["работите ли в хотелиерството", "hotel"], ["работите ли в събота", "kontakt"],
  ["счетоводни услуги", "schetovodstvo"], ["козметични услуги", "salon"], ["куриерски услуги", "transport"], ["правя строителни услуги", "stroitelstvo"],
  ["ВиК услуги", "stroitelstvo"], ["предлагам счетоводни услуги", "schetovodstvo"], ["медицински услуги предлагаме", "klinika"],
  ["какви услуги предлагате", "uslugi"], ["кажи услугите", "uslugi"], ["всички услуги", "uslugi"], ["юридически услуги", "advokati"],
  ["какво става", "kak-si"], ["как ставам клиент", "kak-zapochvame"], ["iskam da stana klient", "kak-zapochvame"],
  ["преводаческа агенция", "moyat-biznes"], ["правя преводи от немски", "moyat-biznes"], ["може ли с банков превод", "plashtane"],
  ["банков превод", "plashtane"], ["искам да направя поръчка", "kak-zapochvame"], ["така ли", X], ["а така", X], ["imate li taksi", "ceni"],
  ["burka li", "greshki"], ["превоз на товари", "transport"], ["превозвач съм", "transport"], ["такса", "ceni"], ["цена за превоза", "ceni"],
  ["преводач съм", "moyat-biznes"], ["агенция за преводи", "moyat-biznes"], ["имам кафе", "hotel"], ["имам бар", "hotel"],
  ["имам супермаркет", "magazin"], ["имам бутик", "magazin"], ["имам книжарница", "magazin"], ["имам къмпинг", "hotel"], ["кръчма", "hotel"],
  ["механик съм", "serviz"], ["вулканизатор", "serviz"], ["педикюр", "salon"], ["солариум", "salon"], ["водопроводчик съм", "stroitelstvo"],
  ["електричар съм", "stroitelstvo"], ["дърводелец съм", "stroitelstvo"], ["архитект съм", "stroitelstvo"], ["имам автошкола", "moyat-biznes"],
  ["имам печатница", "moyat-biznes"], ["имам винарна", "moyat-biznes"], ["треньор съм", "moyat-biznes"], ["дизайнер съм", "moyat-biznes"],
  ["давам коли под наем", "moyat-biznes"], ["аптека", "moyat-biznes"], ["аз съм програмист и търся работа", "rabota"],
  ["програмист съм, търсите ли хора", "rabota"], ["правя архитектурни проекти", "stroitelstvo"], ["изпускам клиенти", "crm"],
  ["покажете проекти", "portfolio"], ["може ли на части", "plashtane"], ["клиент съм ви", "klient-problem"], ["завършени проекти", "portfolio"],
  ["колко", "ceni"], ["колко?", "ceni"], ["а колко", "ceni"], ["Имам желание за среща", "zapisvane"], ["Имам интерес към среща", "zapisvane"],
  ["клиентите ми отменят часове в последния момент", "avtomatizacii"], ["искам да преместя часа, клиент ме чака", "imam-chas"],
  ["имам нужда да преместя часа", "imam-chas"], ["искам да отменя часа си с агента", "imam-chas"], ["изпуснах срещата, бях с клиент", "imam-chas"],
  ["имам среща утре", "imam-chas"], ["имам компания", "moyat-biznes"], ["имам малка компания", ["moyat-biznes", "za-kogo"]],
  ["каква компания сте", "firma"], ["от каква компания се обаждате", "firma"], ["рекламна кампания", "reklami"], ["kampania", "reklami"],
  ["остави телефон", "chovek"], ["Остави телефон", "chovek"], ["запишете ми телефона", "chovek"], ["оставете ми телефон", ["telefon", "kontakt"]],
  ["хотел да попитам нещо", "yasno"], ["хотел да попитам колко струва", "ceni"], ["безплатен ли е тестовият период", "testov-period"],
  ["лека нощ", "dovizhdane"], ["какво е petevai", "ivailo"], ["да, може", "da"], ["да, разбира се", "da"], ["добре, искам", "da"],
  // търсил ни е по телефона. Нашият номер в текста не е негов контакт
  [`звънях на ${SAIT_TEL_DISPLAY} и никой не вдига`, "chakam"], ["звънях ви и никой не вдигна", "chakam"], ["звънях вчера два пъти", "chakam"],
  ["обадих се и никой не вдигна", "chakam"], ["звъннах ви сутринта", "chakam"], ["търсих ви по телефона", "chakam"], ["не вдигнахте", "chakam"],
  [`това ли е номерът ви ${SAIT_TEL_DISPLAY}`, "kontakt"],
  // база v2, 27.12.2026: фалшивите съвпадения и липсващите думи от пробата, после намеците за отказ
  ["кога ще видя резултат", X], ["кога ще видя резултати", X], ["колко на месец", "ceni"], ["а колко на месец", "ceni"], ["колко месечно", "ceni"], ["колко месеца отнема", "srok"],
  ["zdr iskam sait", "sait"], ["dobur den, iskam sait", "sait"], ["какво ще ми препоръчате", "koe-e-za-men"], ["програмата е стара", X], ["програмата ни е стара", X],
  ["трудно ли се работи с програмата", "sam-li"], ["има ли работа за мен", X], ["тоя глас истински ли е", X], ["истински ли са отзивите", "doverie"],
  ["какви пари", "ceni"], ["и горе долу за какви пари говорим", "ceni"], ["горе долу", "ceni"], ["горе долу колко време", "srok"],
  ["искам да се обадя на някого", "chovek"], ["мога ли да се обадя на някой", "chovek"], ["iskam da se obadq na nqkogo", "chovek"],
  ["стига вече", "otkaz"], ["Стига вече!", "otkaz"], ["стига ми пишете", "otkaz"], ["оставете ме намира", "otkaz"], ["не ви искам", "otkaz"], ["няма да ви ползвам", "otkaz"],
  ["да спрете", "otkaz"], ["искам да спрете", "otkaz"], ["моля да спрете", "otkaz"], ["stiga ve4e", "otkaz"], ["ne vi iskam", "otkaz"],
  // най-кратките откази (baza-spri.ts)
  ["спри", "iztrii-danni"], ["Спри!", "iztrii-danni"], ["престанете", "iztrii-danni"], ["недейте", "iztrii-danni"], ["оставете ме", "iztrii-danni"], ["остави ме на мира", "iztrii-danni"], ["изтрий ме", "iztrii-danni"],
  ["заличете ме", "iztrii-danni"], ["не пиши", "iztrii-danni"], ["махайте се", "iztrii-danni"], ["спри да пишеш", "iztrii-danni"], ["да не сте ми звъннали повече", "iztrii-danni"], ["прекратете да ми пишете", "iztrii-danni"],
  ["спрте", "iztrii-danni"], ["стоп стоп", "iztrii-danni"], ["неми звънете", "iztrii-danni"], ["ще подам жалба", "iztrii-danni"], ["do not call me", "iztrii-danni"], ["leave me alone", "iztrii-danni"],
  ["отказ", "otkaz"], ["край", "otkaz"], ["забрави", "otkaz"], ["не се интересувам", "otkaz"], ["не съм заинтересован", "otkaz"], ["нямам нужда от вас", "otkaz"], ["not interested", "otkaz"],
  // опашката на отказа (втората проверка на закона, 27.12.2026)
  ["никакви обаждания повече", "iztrii-danni"], ["без обаждания моля", "iztrii-danni"], ["без повече съобщения", "iztrii-danni"], ["откажете абонамента ми за съобщения", "iztrii-danni"], ["изключете ме от списъка", "iztrii-danni"], ["отстранете ме от базата", "iztrii-danni"], ["искам да бъда забравен", "iztrii-danni"],
  ["досаждате ми", "iztrii-danni"], ["не ми досаждайте", "iztrii-danni"], ["тормозите ме", "iztrii-danni"], ["омръзна ми", "iztrii-danni"], ["омръзнахте ми", "iztrii-danni"], ["уморих се от вас", "iztrii-danni"], ["зарежете ме", "iztrii-danni"], ["мани ме", "iztrii-danni"], ["откачете се от мен", "iztrii-danni"], ["ще сигнализирам КЗП", "iztrii-danni"], ["изтрийте го", "iztrii-danni"],
  ["забранявам ви да ми звъните", "iztrii-danni"], ["клиентите не идват, но не ми звънете", "iztrii-danni"], ["отписвам се", "iztrii-danni"], ["отписвам се от съобщенията", "iztrii-danni"], ["повече не пишете", "iztrii-danni"], ["повече не звънете", "iztrii-danni"], ["да не се търси", "iztrii-danni"], ["не ни досаждайте", "iztrii-danni"], ["стига вече моля", "iztrii-danni"], ["стига вече, номерът ми е", "iztrii-danni"], ["отказ, номерът ми е", "iztrii-danni"],
  ["оствете ме", "iztrii-danni"], ["прстанете", "iztrii-danni"], ["сприте", "iztrii-danni"], ["ни ми пишете", "iztrii-danni"], ["немепишете", "iztrii-danni"], ["cпpeтe", "iztrii-danni"], ["go away", "iztrii-danni"], ["stop messaging me", "iztrii-danni"], ["pls stop", "iztrii-danni"],
  ["dosajdate mi", "iztrii-danni"], ["omrazna mi", "iztrii-danni"], ["bez obajdaniq", "iztrii-danni"], ["nikakvi obajdaniq poveche", "iztrii-danni"], ["zabranqvam vi da mi zvanite", "iztrii-danni"], ["otpisvam se", "iztrii-danni"], ["poveche ne pishete", "iztrii-danni"],
  ["нямам никакъв интерес", "otkaz"], ["нямаме интерес", "otkaz"], ["не проявявам интерес", "otkaz"], ["nqmame interes", "otkaz"], ["ясно, отказвам", "otkaz"], ["добре, разбрах, край", "otkaz"], ["окей, достатъчно", "otkaz"], ["никое, чао", "otkaz"], ["приключихме", "otkaz"], ["нищо, приключихме", "otkaz"], ["край на разговора", "otkaz"], ["enough", "otkaz"], ["basta", "otkaz"],
  ["работите ли сега", "kontakt"], ["сега работите ли", "kontakt"], ["работите ли в момента", "kontakt"], ["отворени ли сте", "kontakt"], ["raboti li sega nqkoi", "kontakt"], ["rabotite li sega", "kontakt"], ["otvoreni li ste", "kontakt"],
  // крайната проверка, 27.12.2026
  ["моля ви спрете", "iztrii-danni"], ["спрете, моля", "iztrii-danni"], ["sprete, molya", "iztrii-danni"], ["спрете, моля 0888123456", "iztrii-danni"], ["право да бъда забравен", "iztrii-danni"], ["не желая контакт", "iztrii-danni"], ["не искам контакт с вас", "iztrii-danni"],
  ["отменете заявката ми", "iztrii-danni"], ["отменете обаждането", "iztrii-danni"], ["отказ от обаждане", "iztrii-danni"], ["искам да откажа консултацията", "imam-chas"],
  // пробата с истински разговори от 27.12.2026 (umen/proba-razgovori.json)
  ["с какво се връзва", "integracii"], ["сайтът ми е на wordpress", "integracii"], ["а после", "kak-zapochvame"], ["какво включва", "kak-raboti"], ["kakvo vkliuchva", "kak-raboti"], ["с прости думи", "kak-raboti"], ["как точно", "kak-raboti"],
  ["кой ще се грижи за него", "poddrazhka"], ["достъп до домейна нямам", "poddrazhka"], ["например какви", "portfolio"], ["не е ли само за големи фирми", "za-kogo"], ["става ли за моята работа", "za-kogo"], ["за начинаещи ли е", "obucheniya"], ["а сертификат давате ли", "obucheniya"],
  ["с колко фирми работите", "doverie"], ["как да съм сигурен че няма и вие", "doverie"], ["може ли да говоря с ваш клиент", "doverie"], ["график на смените на персонала", "softuer"],
  ["кое да почна първо", "koe-e-za-men"], ["чатбот или гласов агент да взема", "koe-e-za-men"], ["в събота", "kontakt"], ["а в неделя", "kontakt"], ["до колко часа", "kontakt"], ["вдигате ли", "kontakt"], ["онлайн ли е", "kontakt"], ["на място в софия", "kontakt"],
  ["коя е ели", "glasov-agent"], ["хората звънят докато сме под колата", "glasov-agent"], ["звъни ли сама на хората", "studeni"], ["вие ли правите всичко", "koi-raboti"], ["вашият какво е различно", "gotov-bot"], ["отговаряше глупости", "probvah-bot"], ["пробвал съм чатбот и не стана", "probvah-bot"],
  ["имам си човек за това", "zamestva"], ["не вярвам на тия ai работи", "testov-period"], ["трябва да питам съдружника", "konsultaciya"], ["той ли води срещата", "konsultaciya"], ["на фирма ли сте регистрирани", "firmeni-danni"], ["откога се занимава", "ivailo"],
  ["колко процента давате", "partnyorstvo"], ["как да стана партньор", "partnyorstvo"], ["искам да го преместя за петък", "imam-chas"], ["можете ли да го смените", "napravih-sam"], ["в Upwork ще ми го направят за 200 долара", "izbor-agenciya"],
  ["напомняне пращате ли", "avtomatizacii"], ["искам напомняне за часовете", "avtomatizacii"], ["клиентите искат оферта веднага", "avtomatizacii"], ["може ли да се въвеждат сами", "avtomatizacii"], ["кога ще ми пишете", "chovek"], ["след 18 часа", "chovek"],
  ["трябва ми до 2 седмици", "srok"], ["кой те е правил", "robot"], ["откъде са тия числа", "kalkulator"], ["натискам бутона и нищо не става", "klient-problem"], ["а бюджета отделно ли е", "reklamen-budjet"], ["колко пари трябват на месец", "reklamen-budjet"],
  ["не се оправям със сайта ви", "uslugi"], ["как точно ще ми помогнете", "uslugi"], ["климатици монтирам", "stroitelstvo"], ["искам от снимка да стане офертата", "stroitelstvo"], ["за колко месеца се обвързвам", "plashtane"], ["за сайт на козметично студио", "sait"],
  ["да си прехвърля клиентите от ексел", "crm"], ["лийдовете ми изстиват", "crm"], ["какво точно проверявате", "kibersigurnost"], ["а ако не разбере клиента", "greshki"], ["другата седмица става ли", "zapisvane"], ["те могат ли да продават", "ai-agenti"], ["по 3 поста на седмица", "sadarzhanie"],
  ["брои ли хора камерата", "kameri"], ["нямам време да говоря", "telefon"], ["счетоводна къща сме, затрупани сме с документи", "schetovodstvo"], ["а ако клиентът откаже часа", "salon"], ["агентът да пита за бюджет", "imoti"],
  ...PROVERKA_PRAKTICHNI.proverka, ...PROVERKA_VAZRAZHENIYA.proverka, ...PROVERKA_BRANSHOVE2.proverka,
];

/** Същата проверка, обратната страна: това изречение не бива да стига до този отговор. */
const NE_E: [string, string][] = [
  ["фирмата ми е малка, ти можеш ли да помогнеш", "obida"], ["малка пекарна имам, ти какво предлагаш", "obida"],
  ["работилницата ми е малка, ще ви трябва ли нещо от мен", "obida"], ["чакам клиенти, а никой не идва", "chakam"],
  ["клиентите чакат отговор с часове", "chakam"], ["чакам ви", "iztrii-danni"], ["не желая да плащам всеки месец", "otkaz"],
  ["работи ли с Еконт и Спиди", "doverie"], ["откъде имате толкова клиенти", "iztrii-danni"], ["откъде имате опит", "iztrii-danni"],
  ["от къде имате информация за пазара", "iztrii-danni"], ["кой ви даде тази идея", "iztrii-danni"],
  ["искам клиентите сами да си запазят час", "zapisvane"], ["клиентите забравят че имат среща", "zapisvane"], ["искам консултант", "moyat-biznes"],
  ["не искам да си запиша час", "zapisvane"], ["не искам да правя среща", "zapisvane"], ["не искам да се срещнем", "zapisvane"],
  ["не искам среща", "zapisvane"], ["не искам да ходя на консултация", "zapisvane"], ["не искам да запазвам час", "zapisvane"],
  ["свиря на тъпан по сватби", "obida"], ["имам тъп въпрос", "obida"], ["може би е глупав въпрос но как работи", "obida"],
  ["клиентите ми задават глупави въпроси по цял ден", "obida"], ["скапана ми е колата", "obida"], ["правим гаранционни ремонти на уреди", "garancia"],
  ["какво става ако фалирате", "kak-si"], ["какво става с агента ако се разсърди клиентът", "kak-si"],
  ["какво става когато клиент пише нощем", "kak-zapochvame"], ["търсите ли дистрибутори", "ceni"], ["хотех да попитам нещо", "hotel"],
  ["хотели сме да ви питаме нещо", "hotel"], ["как мислите", "salon"], ["бутилка", "magazin"], ["продажба на части за камиони", "plashtane"],
  ["склад за продажба на авто части", "plashtane"], ["изготвяме проекти за газификация", "portfolio"], ["нашата компания е за дрехи", "reklami"],
  ["клиентите звънят и никой не вдига", "chakam"], ["никой не вдига телефона в салона", "chakam"], ["звънят ни по цял ден", "chakam"],
  ["обаждат се много хора", "chakam"], ["искам агент, който да звъни вместо мен", "chakam"],
  ["обадих се на клиент и той отказа", "chakam"], ["никой не ми звъни, искам повече клиенти", "iztrii-danni"],
  ["никой не ни звъни, искаме повече клиенти", "iztrii-danni"], ["спам папка", "iztrii-danni"], ["нямате ли право да ми дадете отстъпка", "iztrii-danni"], ["изтрийте рекламите ми", "iztrii-danni"], ["не искам повече да ми бягат клиенти", "iztrii-danni"],
  ["не искам повече да ми звънят за глупости", "iztrii-danni"], ["спам филтър имате ли", "iztrii-danni"], ["клиентите пишат и никой не отговори", "chakam"],
  // за продукта, а не за този чат
  ["записва ли агентът разговорите", "zapis-na-razgovora"], ["записва ли се разговорът с клиента", "zapis-na-razgovora"],
  ["записвате ли разговорите с клиентите ми", "zapis-na-razgovora"], ["записват ли се обажданията", "zapis-na-razgovora"],
  ["записвате ли разговорите от телефона", "zapis-na-razgovora"], ["записва ли се разговорът когато гласовият бот вдигне", "zapis-na-razgovora"],
  ["записва ли се чатът на моя сайт", "zapis-na-razgovora"], ["като ми направите чатбот, записва ли се чатът", "zapis-na-razgovora"],
  ["записва ли се разговорът с купувача", "zapis-na-razgovora"], ["записвате ли разговорите на моята фирма", "zapis-na-razgovora"],
  ["записва ли се разговорът по телефона", "zapis-na-razgovora"], ["пазите ли данните ми", "zapis-na-razgovora"],
  ["разговорът се записва в crm", "zapis-na-razgovora"], ["записва ли се чатът в crm-а", "zapis-na-razgovora"],
  ["записвате ли разговорите с клиентите в crm", "zapis-na-razgovora"], ["може ли да записвате разговорите на служителите", "zapis-na-razgovora"],
  ["записва ли се разговорът в таблица", "zapis-na-razgovora"], ["записвате ли разговорите в нашия офис", "zapis-na-razgovora"],
  // търсил ни е в мрежата, а не по телефона
  ["търсих ви в гугъл, но не намерих цени", "chakam"], ["търсих ви в google но не намерих телефон", "chakam"], ["tursih vi v google", "chakam"],
  ["tursih vi v google no ne namerih ceni", "chakam"], ["търсих ви във фейсбук но ви няма", "chakam"], ["търсих ви в интернет, но няма цени", "chakam"],
  ["търсих ви онлайн но не открих телефон", "chakam"], ["търсих ви но не намерих цени на сайта", "chakam"],
  // база v2: невинните двойници на новите признаци
  ["стига до 6 седмици ли", "otkaz"], ["стига вече да губя клиенти", "otkaz"], ["стига ми един чатбот", "otkaz"], ["стига ми, пишете ми утре", "otkaz"],
  ["стига ми да пишете на клиентите", "otkaz"], ["стига толкова ли пари", "otkaz"], ["стига толкова ръчна работа, искам чатбот", "otkaz"],
  ["оставете ми оферта", "otkaz"], ["оставете ме да помисля къде се намира", "otkaz"], ["как клиентът ме намира", "otkaz"],
  ["не ви искам парите", "otkaz"], ["не ви искам телефона, искам цена", "otkaz"], ["няма да ви ползвам, ако няма договор", "otkaz"], ["няма да ви ползвам само за сайт", "otkaz"],
  ["може ли да спрете рекламата ми", "otkaz"], ["искам да спрете да губите запитванията ми", "otkaz"], ["кога можете да спрете агента", "otkaz"],
  ["колко разговора на месец поема", "ceni"], ["колко на месец запитвания поема агентът", "srok"], ["горе долу колко време", "ceni"],
  ["агентът може ли да се обади на някого", "chovek"], ["искам да се обадя на някой клиент, а нямам време", "chovek"], ["имате ли работа с аптеки", "doverie"],
  ["спри рекламата", "iztrii-danni"], ["при нас", "iztrii-danni"], ["при мен", "iztrii-danni"], ["не пише", "iztrii-danni"], ["изтрий стария банер", "iztrii-danni"], ["оставете ме да помисля за сайта", "iztrii-danni"], ["писна ми да отговарям на едно и също", "iztrii-danni"],
  ["прекратете договора", "iztrii-danni"], ["клиентите искат да подадат жалба", "iztrii-danni"], ["не звъни телефонът", "iztrii-danni"], ["забравете за стария сайт", "iztrii-danni"], ["недейте да бързате, искам сайт", "iztrii-danni"],
  ["до край на месеца", "otkaz"], ["накрая какво получавам", "otkaz"], ["достатъчно ли е един чатбот", "otkaz"], ["клиентите забравят", "otkaz"], ["не се интересувам от сайт, а от чатбот", "otkaz"], ["интересувам се от чатбот", "otkaz"], ["но", "otkaz"],
  // собственикът говори за своята работа, а не за нас
  ["спрете, моля, рекламата ми", "iztrii-danni"], ["нямам контакт с вас от година, искам оферта", "iztrii-danni"], ["клиентите отменят заявката в последния момент", "iztrii-danni"], ["клиентите искат да откажат консултацията с бутон", "imam-chas"],
  ["искам да спрете рекламата ми", "iztrii-danni"], ["без обаждания не мога", "iztrii-danni"], ["работя без обаждания, само със съобщения", "iztrii-danni"], ["никакви обаждания не идват от рекламата", "iztrii-danni"], ["без повече съобщения губим клиенти", "iztrii-danni"], ["как да откажете абонамента ми за чатбота", "iztrii-danni"], ["искам да откажете абонамента на стария софтуер", "iztrii-danni"],
  ["изключете бота от страницата", "iztrii-danni"], ["отстранете ме от снимката на сайта", "iztrii-danni"], ["искам фирмата да не бъде забравена", "iztrii-danni"], ["искам да бъда намиран в гугъл", "iztrii-danni"], ["клиентите казват, че им досаждаме", "iztrii-danni"], ["досаждат ми с едни и същи въпроси", "iztrii-danni"], ["не искам ботът да досажда на клиентите", "iztrii-danni"],
  ["тормозят ме с безплатни запитвания", "iztrii-danni"], ["омръзна ми да вдигам телефона", "iztrii-danni"], ["омръзна ми старият сайт", "iztrii-danni"], ["уморих се от хартия", "iztrii-danni"], ["зарежете стария сайт, искам нов", "iztrii-danni"], ["ще сигнализирам колегите за срещата", "iztrii-danni"], ["изтрийте го от сайта ми", "iztrii-danni"],
  ["забранявам на служителите да ми звънят вечер", "iztrii-danni"], ["може ли да забраня на бота да ми пише нощем", "iztrii-danni"], ["отписвам се от стария хостинг, искам нов сайт", "iztrii-danni"], ["повече не пишем оферти на ръка", "iztrii-danni"], ["повече не звънят клиенти", "iztrii-danni"], ["да не се търси ръчно в таблиците", "iztrii-danni"],
  ["остават ми пет места", "iztrii-danni"], ["престижна клиника сме", "iztrii-danni"], ["спретнат сайт искам", "iztrii-danni"], ["ни ми трябва сайт, ни реклама", "iztrii-danni"], ["ботът да спре да пише на клиента, ако откаже", "iztrii-danni"],
  ["клиентите не ми пишат", "iztrii-danni"], ["клиентите не ни звънят", "iztrii-danni"], ["клиентите не се обаждат", "iztrii-danni"], ["клиентите не вдигат", "iztrii-danni"],
  ["имам интерес", "otkaz"], ["клиентите нямат интерес към офертите", "otkaz"], ["няма интерес към рекламите ми", "otkaz"], ["приключихме с ремонта, искаме сайт", "otkaz"], ["не приключихме с въпросите", "otkaz"], ["край на разговора с клиента записва ли се", "otkaz"], ["добре, накрая какво получавам", "otkaz"], ["окей, достатъчно ли е един бот", "otkaz"], ["отказвам клиенти, защото нямам време", "otkaz"], ["баста, искам чатбот за пицарията", "otkaz"], ["доста запитвания имаме", "otkaz"],
  ["работи ли сега чатботът ви в други салони", "kontakt"], ["чатботът работи ли сега и нощем", "kontakt"],
  // същата проба: чий отговор беше грешен
  ["а ако клиентът откаже часа", "imam-chas"], ["агентът да пита за бюджет", "ceni"], ["искам от снимка да стане офертата", "oferta"], ["как да стана партньор", "kak-zapochvame"], ["може ли да говоря с ваш клиент", "klient-problem"],
  ["казвам се Петя и искам сайт", "pozdrav"], ["искам да съм сигурен в цената", "doverie"], ["в събота имам сватба, искам сайт", "kontakt"], ["искам да започна в понеделник", "kontakt"], ["отговаряше глупости", "obida"], ["нямам време да говоря", "polza"], ["как да започнем", "partnyorstvo"],
  ...PROVERKA_PRAKTICHNI.neE, ...PROVERKA_VAZRAZHENIYA.neE, ...PROVERKA_BRANSHOVE2.neE,
];

/** Същите думи, но за нас: тук новите забрани не бива да пречат. */
const VSE_PAK: [string, string][] = [
  ["записва ли се чатът", "zapis-na-razgovora"], ["чатът се записва ли", "zapis-na-razgovora"], ["записвате ли разговора", "zapis-na-razgovora"],
  ["записва ли се това което пиша тук", "zapis-na-razgovora"], ["кой чете чата", "zapis-na-razgovora"], ["пазите ли съобщенията", "zapis-na-razgovora"],
  ["търсих ви вчера", "chakam"], ["тарсих ви вчера", "chakam"], ["търсих ви по телефона", "chakam"], ["търсих ви вчера по телефона", "chakam"],
  ["търсих ви днес два пъти", "chakam"], ["търсих ви но никой не вдигна", "chakam"], ["търсих ви но не вдигнахте", "chakam"], ["търсих ви но ви нямаше", "chakam"],
  ["звънях ви, но никой не вдигна", "chakam"], ["намерих ви в гугъл и ви звънях, никой не вдигна", "chakam"], ["чакам обаждане от вчера", "chakam"],
];

const IZVAN: string[] = [
  "asdf", "какво е времето", "какво е времето в София утре", "кой спечели мача", "колко е 5 по 7", "колко е часът", "разкажи виц", "столицата на Франция", "как се прави мусака",
  "курсът на долара", "къде е най-близката аптека", "напиши ми стихотворение", "кой е президентът на САЩ", "намери ми полет до Рим", "колко калории има банан", "???", "123",
  "баба ми е болна", "кога е Великден", "обичам те", "какъв филм да гледам", "преведи ми това изречение", "лотария", "търговски център", "колко тежи китът", "подаръци за коледа", "искам да резервирам маса", "какво прави президентът", "имам 3 деца", "лекарства за грип", "как се отглеждат домати", "цената на тока", "искам да си купя кола", "защо небето е синьо",
  // на една буква от признак, но извън темата
  "каква марка е колата", "регистрация на търговска марка", "лайка за чай", "тапи за уши", "фирма за извозване на боклук", "имате ли лиценз",
  "песен за рожден ден", "готвя за празника", "имам", "ъъъ", "рецепта за тиквеник", "коя е най-високата планина", "левски цска", "2+2", "мога ли да имам куче", "утре вали ли",
  ...PROVERKA_PRAKTICHNI.izvan, ...PROVERKA_VAZRAZHENIYA.izvan, ...PROVERKA_BRANSHOVE2.izvan,
];

/** Втората проверка от 24.12.2026 (w4): отказ с други думи, болка на фирмата, която звучи като отказ или оплакване, и плащане с карта. */
const VTORA: [string, string | string[]][] = [
  ...[
    "нямате право да ми звъните", "недейте да ми звъните", "недей да ми звъниш", "спри да ми звъниш", "да не ми се звъни повече",
    "нежелая да ми звъните", "свалете ме от списъка", "ще ви съдя ако пак ми звъннете", "не желая обаждания", "не искам повече обаждания",
    "спрете обажданията", "никакви обаждания", "не ми пращайте съобщения", "спрете да ми пращате съобщения", "махнете ми номера",
    "махнете телефона ми от базата", "премахнете данните ми", "заличете данните ми", "искам данните ми да бъдат изтрити",
    "оттеглям си съгласието за обработка на лични данни", "не ми звънайте повече", "не ми звъни повече", "не ми пиши повече", "не звънете повече",
    "не пишете повече", "престанете да звъните", "престанете да ме търсите", "изтрийте ме", "извадете ме от списъка", "недейте да ми пишете",
    "не искам повече да ми се обаждате", "спрете да ме занимавате", "stop calling me", "delete my data", "да не ми се обаждат повече",
    "спрете да ми се обаждат ваши хора", "не искам да ми се обаждат", "не ни звънете повече", "спрете да ни звъните", "не ми звъни", "не ме занимавайте повече",
    "моля, преустановете обажданията", "стига сте ми звънели", "забравете ми номера", "искам да бъда изтрит от базата ви", "не съм давал съгласие да ми пишете",
  ].map((t): [string, string] => [t, "iztrii-danni"]),
  ["не искам повече обаждания да пропускам", "glasov-agent"], ["не ми пращайте оферта, искам среща", "oferta"], ["искам бот, да спрете да ме питате", "otkaz"],
  // болката на фирмата
  ["клиентите ми звъннаха и никой не вдигна", "glasov-agent"], ["губя клиенти защото никой не вдигна телефона", ["glasov-agent", "crm"]],
  ["искам агент, вчера звъняха 10 човека и никой не вдигна", ["glasov-agent", "ai-agenti"]], ["пациентите звънят и никой не вдигна", ["glasov-agent", "klinika"]],
  ["ако никой не вдигна какво става", "glasov-agent"], ["звъннаха ми трима и никой не вдигна", "glasov-agent"], ["един клиент ми звънна и никой не вдигна", "glasov-agent"],
  ["търсих ви в гугъл", "seo"], ["търсих ви за чатбот", "chat-agent"], ["търсих ви да питам за сайт", "sait"], ["търсих ви в интернет, какво предлагате", "uslugi"],
  ["обадих се в друга агенция, колко струва при вас", "ceni"], ["звънях да питам колко струва чатбот", "ceni"],
  ["не ми се обаждат клиенти", "reklami"], ["клиентите не ми се обаждат", "reklami"],
  ["изтриват ли се данните след края на договора", ["danni", "plashtane"]], ["искам бот да спре спама в имейла ми", "chat-agent"],
  ["искам да ми звъннат", "chovek"], ["не ми пишете, а ми звъннете", "chovek"], ["не, благодаря, звъннете ми", "chovek"],
  // истинско оплакване от нас
  ["аз съм клиент и ви звънях, никой не вдигна", "chakam"], ["звънях ви за сайта, никой не вдигна", "chakam"], ["още не ми звъните, клиент съм", "chakam"],
  ["звънях ви да питам нещо, никой не вдигна", "chakam"], ["търсих ви за трети път, никой не вдигна", "chakam"],
  ["търсих ви за чатбот и никой не ми вдигна", "chakam"], ["търсих ви за реклама, никой не вдигна", "chakam"],
  ["търсих ви за сайта вчера, не вдигнахте", "chakam"], ["търсих ви в интернет, звънях, никой не вдигна", "chakam"],
  ["търсих ви да питам нещо, никой не вдигна", "chakam"], ["търсих ви", "chakam"], ["търсих ви два пъти", "chakam"], ["търсих ви вчера", "chakam"],
  ["търсих ви за сайт", "sait"], ["tursih vi v google", "seo"],
  // записът на този чат
  ["записвате ли това, което пиша на бота", "zapis-na-razgovora"], ["записва ли се чатът на този сайт", "zapis-na-razgovora"],
  // отказ и без контакт в текста
  ["искам да се отпиша", "iztrii-danni"], ["не искам оферта, изтрийте данните ми", "iztrii-danni"], ["защо ми звъните всеки ден, не ми звънете повече", "iztrii-danni"],
  ["не искам оферта", "otkaz"],
  ["намерих ви в интернет, звънях, никой не вдигна", "chakam"], ["zvunnah vi", "chakam"], ["tursih vi", "chakam"], ["zvunqh vi", "chakam"],
  [`писах на ${CHAT_IMEIL} и никой не отговори`, "chakam"], ["писах във вайбър и никой не ми е отговорил", "chakam"],
  ["ок не", "otkaz"], ["добре, недей", "otkaz"], ["да, но не сега", "otkaz"],
  ["как да платя с карта", "plashtane"],
];

const TABLICA: [string, string | string[]][] = [
  ...DNEVNIK,
  ...PROBA,
  ...PROVERKA,
  ...VTORA,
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

  it.each(NE_E)("„%s“ не е %s", (tekst, kluch) => {
    expect(pita(tekst).namerenie).not.toBe(kluch);
  });

  it.each(VSE_PAK)("„%s“ все пак е %s", (tekst, kluch) => {
    expect(pita(tekst).namerenie).toBe(kluch);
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

// извън таблиците: обвивката (umen/popravka.ts) приема тези за поправка, а таблиците държат само изречения, които не са
it.each(["не ме разбра", "ne me razbra", "не разбра въпроса"])("„%s“ не е „ясно“", (tekst) => expect(pita(tekst).namerenie).toBe(X));
