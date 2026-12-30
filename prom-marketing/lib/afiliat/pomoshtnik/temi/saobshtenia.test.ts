// @vitest-environment node
import { describe, expect, it } from "vitest";
import { SAOBSHTENIA } from "@/lib/afiliat/tekstove";
import { KLIENTI_BRANSHOVE } from "@/lib/site/targovci-klienti";
import { pomoshtnik as p } from "../index";
import { GOST, KLUCH_NESIGUREN, NACHALO, type Chisla, type Kontekst, type Otgovor } from "../tipove";
import { SAOBSHTENIA_TEMI } from "./saobshtenia";

const CHISLA: Chisla = { klienti: 2, vPregovori: 1, zatvoreni: 0, procent: 10, nachisleno: 0, izplateno: 0, zaIzplashtane: 0, posledni: [], linkove: 1, klikove: 3 };
const VLYAZAL: Kontekst = { vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", grad: "Пловдив", linkPrezentacia: "https://promarketing.pw/r/primer", linkNachalo: "https://promarketing.pw/r/primer2", chisla: CHISLA };
const HORA: Kontekst[] = [GOST, VLYAZAL, { ...VLYAZAL, chisla: null }];

const POZNAVA: Record<string, string[]> = {
  "kak-pisha-yasno": ["как да напиша съобщение", "как да пиша по-ясно", "не им е ясно", "хората не разбират", "не ме разбират", "по-хубаво съобщение", "копирайтинг", "как се пише първо съобщение", "какво да има в съобщението", "kak da pisha po qsno", "ne im e qsno", "horata ne razbirat", "kopiraiting"],
  "proveri-saobshtenie": ["провери ми съобщението", "ясен ли е текстът", "този текст разбираем ли е", "добро ли е това съобщение", "виж това съобщение", "proveri mi saobshtenieto", "yasen li e tekstat", "dobro li e tova saobshtenie"],
  saobshtenia: ["Дай ми съобщение за Viber", "какво да му напиша", "готово съобщение до собственик", "napishi mi saobshtenie za viber", "daj tekst za whatsapp", "дай нещо кратко", "кво да му пиша", "имаш ли готови текстове", "дай ми саобщение", "съобщения"],
  "sa-poznat": ["искам да пиша на познат с фирма дай нещо", "съобщение за познат", "daj saobshtenie za poznat", "за познат", "какво да напиша на приятел с фирма", "текст за познати", "дай съобшение за познат", "имам познат с фирма какво да му пратя"],
  "sa-sled-razgovor": ["говорих с него", "говорих с нея", "говорихме", "говорих с него по телефона дай какво да му пратя след това", "съобщение след разговор", "след разговор", "sled razgovor kakvo da napisha", "говорих със собственик какво да му напиша", "saobshtenie sled razgovor", "след разгвор какво да пратя"],
  "sa-sled-da-prezentacia": ["каза да прати ми презентацията", "след да презентацията", "каза да на презентацията", "съобщение с презентацията", "kaza da na prezentaciqta", "покана с презентацията"],
  "sa-pokana-sreshta": ["покана на консултация", "съобщение за покана на среща", "покана за среща", "pokana za sreshta", "дай ми покана за консултация", "съобщение да си запише час", "какво да напиша да си запази час", "покана за срешта"],
  "sa-poznat-sreshta": ["линк за час на познат", "познат иска час", "poznat iska chas", "познатият се съгласи какво да му пратя", "говорих с познат какво да му пратя", "до познат линкът за час", "до познат презентацията", "презентацията за познат", "приятел иска час дай съобщение", "познатия иска срещa"],
  "sa-vapros": ["първи въпрос", "първо съобщение до непознат", "дай ми съобщение с въпрос", "съобщение до непознат собственик", "parvo saobshtenie do nepoznat", "готов въпрос за първо съобщение", "текст за непознат с фирма"],
  "sa-sled-video": ["той гледа видеото а сега кво да му пиша", "съобщение след видеото", "sled videoto kakvo da napisha", "видя демото какво да му пратя", "хареса му видеото какво да пиша", "след като е гледал демото", "изгледа видеoто кво да пиша"],
  "sa-napomnyane": ["а ако не отговори", "колко дни да чакам", "и ако пак мълчи", "кога да му звънна пак", "пратих му линка преди седмица и мълчи какво да напиша", "напомнящо съобщение", "да му напомня", "napomnqne", "писах му и не отговаря", "не ми отговаря какво да му пратя", "да му пиша ли пак", "клиентът не отговаря на съобщенията", "напомнане след няколко дни"],
  postove: ["а във фейсбук", "Дай ми пост за група", "искам да пусна в група какво да напиша", "post za facebook", "gotov post ima li", "нещо за фейсбук групите", "пост за автосервизи", "искам реклама в групата на града", "кво да пусна в linkedin", "пост", "за фейсбук", "за група", "дай пуст за група"],
  "post-obazhdania": ["дайте пост за пропуснати обаждания", "пост за телефона който звъни", "post za propusnati obajdania", "пост за обажданията", "публикация за пропуснати обаждания", "пост за пропуснти обаждания"],
  "post-oferti": ["пост за оферти", "post za oferti", "пост за офертите", "публикация за оферти", "пост за еднакви отговори", "дай пост за запитвания", "пост за оферите"],
  "post-marketing": ["пост за маркетинга", "post za marketing", "публикация за маркетинг", "пост за социалните мрежи", "дай ми пост за маркетинг", "пост за маркетинк"],
  imeil: ["Дай ми готов имейл", "как да пиша на фирма по имейл", "imeil za firma", "шаблон за писмо", "искам да пратя имейл на хотел", "daj mi email tekst", "темата на писмото каква да е", "мейл", "готов имеил"],
  "imeil-pravila": ["какво е КЗП регистъра", "правила за имейлите", "какво да пиша за да не отиде в спам", "мога ли да пращам имейл на непозната фирма", "kakvo e kzp", "от коя поща да пращам", "регистър на кзп", "непоискани писма", "правлиа за имейл"],
  "videa-otzivi": ["а видео", "прати ми видео", "пита има ли отзиви", "да му пратя ли нещо преди срещата", "имам клиент на среща утре", "какво да му кажа докато чака", "Имате ли отзиви?", "видеа от доволни клиенти", "имате ли доказателства", "otzivi", "kude sa videata ot klienti", "как да свалля видео", "кога да пратя видео", "имате ли клип да му покажа", "кои фирми сте правили", "видеата от клеинти"],
  "snimki-otzivi": ["имам снимка на отзив, мога ли да я пусна в група", "какво пишат клиентите ви", "мога ли да пратя скрийншотите на клиент", "snimki ot klienti", "как да сваля снимката от клиента", "съобщения от клиенти имате ли", "какво казват клиентите", "скриншоти", "какво пишт клиентите"],
  materiali: ["какво има в материали", "къде са материалите", "materiali", "имате ли каталог", "имате ли презентация", "какво мога да пращам", "какво да му покажа", "какво има в матириалите"],
  demota: ["дай пример", "Имате ли демо за автосервиз?", "демо за салон за красота", "demo za hotel", "счетоводна кантора демо", "демо за ресторант", "фитнес демо", "zubolekar demo", "имате ли примери за системи", "мога ли да показвам 3D демото", "демота по бранж"],
  "promyana-tekst": ["мога ли да променям текстовете", "може ли да променя съобщението", "moga li da promenq teksta", "да го напиша със свои думи", "мога ли да редактирам поста", "мога ли да допиша нещо в текста", "може ли да сменя съобщенйето", "свой текст може ли"],
  "tekst-za-mrezhite": ["какъв текст да напиша в LinkedIn", "мога ли да пусна в TikTok", "мога ли да пусна обява в OLX", "какво да пиша в Messenger", "може ли да пускам обяви в олх", "kakvo da pisha v messenger", "мога ли да пусна в тик ток", "нещо за инстаграм", "какав текст да напиша в линкедин"],
  "snimka-kam-posta": ["ще пусна ли снимка от отзивите във фейсбук група", "с каква снимка", "каква снимка да сложа към поста", "имате ли картинка за публикация", "да го пусна ли без снимка", "мога ли да си направя картинка", "kakva snimka da sloja kum posta", "снимка за поста", "каква снмка към поста"],
  "videa-v-reklama": ["мога ли да режа видеата от клиенти", "да сложа ли видеата в реклама", "може ли да кача видеото в моя профил", "да махна ли надписа от видеото", "moga li da reja videata", "мога ли да режа видеото", "правя клипове мога ли да режа вашите видеа", "мога ли да изрежа видеoто"],
  "primeri-rabota": ["мога ли да видя примери на ваша работа", "имате ли портфолио", "с кого сте работили", "колко клиенти имате", "клиентът иска да види какво сте правили", "imate li portfolio", "имате ли портфольо", "референции"],
  "klient-referencia": ["иска телефон на ваш клиент да се чуе", "поиска референция с телефон", "кои фирми да му кажа", "иска да говори с ваш клиент преди да реши", "iska telefon na vash klient", "може ли да се чуе с ваши клиенти", "иска да се чуе с ваш клеинт"],
  "demo-na-zhivo": ["как да му покажа демото на живо", "как да представя демото", "ще ходя при него какво да отворя", "какво да му покажа на срещата", "kak da mu pokaja demoto", "как да покажа демото", "как да придставя демото"],
  "prati-vmesto-men": ["може ли ти да му пишеш", "прати му съобщението вместо мен", "звънни му ти", "може ли да ми пишеш ти", "prati mu go ti", "прати ми", "прати го", "прати му съобщенито вместо мен"],
  "vapros-ili-link": ["не искам линк в първото", "без линк в първото", "първо въпрос или направо линка", "да започна с въпрос ли", "purvo vupros ili linka", "направо да пратя линка ли", "кога да пратя линка", "съобщение без линк може ли", "линк или въпроз"],
};

const NE_E: [string, string[]][] = [
  ["saobshtenia", ["изпратете му вие съобщение", "пиши на Ивайло във Viber", "какво да пиша в бележката", "Дай ми линк за среща"]],
  ["primeri-rabota", ["колко клиенти имам", "имате ли демо за автосервиз", "имате ли примери за системи"]],
  ["snimka-kam-posta", ["как да кача снимка", "снимка към клиент", "каква снимка да кача", "снимки на отзиви"]],
  ["videa-v-reklama", ["да правя видеа за вас", "дай ми видео от клиент", "може ли да пусна реклама с моя линк във фейсбук"]],
  ["tekst-za-mrezhite", ["кво да пусна в linkedin", "в olx пишеше друга сума", "може ли в messenger"]],
  ["imeil", ["мога ли масово имейли", "може ли масово имейли", "имейл при регистрация задължителен ли е", "как да сменя имейла си"]],
  ["postove", ["pravila za grupite", "колко поста на ден", "Мога ли да пускам в групи?", "може ли да пусна реклама с моя линк във фейсбук"]],
  ["sa-poznat", ["нямам никакви познати с фирма", "мога ли да запиша познат с фирма"]],
  ["sa-napomnyane", ["Ивайло не ми отговаря", "Ивайло не ми пише"]],
  ["sa-pokana-sreshta", ["кога е срещата на клиента ми", "искам среща с Ивайло"]],
  ["snimki-otzivi", ["как да кача снимка", "снимка към клиент"]],
  ["sa-napomnyane", ["колко дни да чакам парите", "колко дни да чакам да му звъннете"]],
  ["demo-na-zhivo", ["мога ли да показвам 3D демото", "имате ли демо за хотел", "какво да му покажа", "трябва ли да ходя на срещата"]],
  ["prati-vmesto-men", ["прати ми линка", "обадете се на клиента", "напиши ми съобщение", "звъннете му вие"]],
  ["klient-referencia", ["с кого сте работили", "дай ми телефона на Ивайло", "колко клиенти имате"]],
  ["videa-otzivi", ["мога ли без камера и видео", "имам клиент"]],
];

const tema = (tekst: string, k: Kontekst) => p.otgovori({ tekst }, NACHALO, k);
const tekstNa = (x: Otgovor) => x.blokove.flatMap((b) => (b.vid === "tekst" ? [b.tekst] : b.vid === "spisak" ? b.redove : [])).join("\n");

describe("съобщенията се познават", () => {
  it.each(Object.entries(POZNAVA).flatMap(([kl, l]) => l.map((x) => [x, kl] as const)))("„%s“ → %s", (x, kl) => {
    for (const k of [GOST, VLYAZAL]) expect(tema(x, k).tema).toBe(kl);
  });
  it.each(SAOBSHTENIA_TEMI.map((x) => [x.etiket, x.kluch] as const))("етикетът „%s“ води до %s", (x, kl) => expect(tema(x, GOST).tema).toBe(kl));
  it("всяка тема има поне 6 изречения", () => {
    for (const x of SAOBSHTENIA_TEMI) expect(POZNAVA[x.kluch]?.length ?? 0, x.kluch).toBeGreaterThanOrEqual(6);
  });
});

describe("капаните", () => {
  it.each(NE_E.flatMap(([kl, l]) => l.map((x) => [x, kl] as const)))("„%s“ не е %s", (x, kl) => {
    const r = tema(x, GOST);
    expect(r.tema).not.toBe(kl);
    if (r.tema === KLUCH_NESIGUREN) expect(r.butoni.map((b) => b.kam)).not.toContain(kl);
  });
});

/** Първото съобщение и първото писмо са само въпрос. */
const BEZ_LINK_V_TEKSTA = ["sa-vapros", "imeil", "kak-pisha-yasno"];

describe("отговорите", () => {
  const BRANSHOVE = [null, "hoteli", "krasota", "krediti", "magazini", "fitnes"];
  const vsichki = SAOBSHTENIA_TEMI.flatMap((x) =>
    HORA.flatMap((k) => BRANSHOVE.flatMap((bransh) => ["", "3D демо", "кога да пратя видео", "колко клиенти имате"].flatMap((v) => [x.otgovor, x.otgovorPak].flatMap((f) => (f ? [{ x, k, otg: f(k, { ...NACHALO, bransh }, v) }] : []))))),
  );
  it("блок с текст, до 6 бутона, най-много един главен, етикет до 30 знака", () => {
    for (const { x, otg } of vsichki) {
      expect(x.etiket.length, x.kluch).toBeLessThanOrEqual(30);
      expect(tekstNa(otg).trim().length, x.kluch).toBeGreaterThan(0);
      expect(otg.butoni.length, x.kluch).toBeGreaterThan(0);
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
      expect(tekstNa(otg).split(/\s+/).length, `${x.kluch}: ${tekstNa(otg)}`).toBeLessThanOrEqual(x.kluch.startsWith("imeil") ? 105 : 85);
      expect(tekstNa(otg), x.kluch).not.toMatch(/[—–]|Petev\.ai|гарант|да се чуем ли|undefined|null|\{LINK\}/i);
    }
  });
  it("готовият текст носи личния линк, а за гост казва къде идва", () => {
    for (const { x, k, otg } of vsichki)
      for (const b of otg.blokove) {
        if (b.vid !== "gotov") continue;
        if (BEZ_LINK_V_TEKSTA.includes(x.kluch)) {
          expect(b.tekst, x.kluch).not.toMatch(/https?:|promarketing\.pw|тук идва твоят линк/);
          expect(b.tekst, x.kluch).toMatch(x.kluch === "kak-pisha-yasno" ? /консултация за AI автоматизации във Вашата фирма\?$/ : /презентация\?/);
          continue;
        }
        expect(b.gotovZaPrashtane, x.kluch).toBe(k.vlyazal);
        expect(b.tekst, x.kluch).toContain(k.linkPrezentacia ?? "(тук идва твоят линк)");
        expect(b.tekst, x.kluch).not.toMatch(/\{LINK\}|\{IME\}/);
      }
  });
  it("всяко съобщение има своя тема, а менюто води до тях: познатият с час е бутон в „До познат“", () => {
    const menyu = p.temaPoKluch("saobshtenia")!.otgovor(VLYAZAL, NACHALO, "").butoni.map((b) => b.kam);
    const poznat = p.temaPoKluch("sa-poznat")!.otgovor(VLYAZAL, NACHALO, "").butoni.map((b) => b.kam);
    expect(menyu).toContain("obuchenie-bez-firma");
    for (const g of SAOBSHTENIA) expect([...menyu, ...poznat], g.id).toContain(`sa-${g.id}`);
  });
  it("постовете и менюто не искат дописване, съобщенията го слагат след поздрава", () => {
    const za = (kl: string) => tekstNa(p.temaPoKluch(kl)!.otgovor(VLYAZAL, { ...NACHALO, bransh: "stroitelstvo" }, ""));
    for (const kl of ["saobshtenia", "post-obazhdania", "post-oferti", "post-marketing"]) expect(za(kl), kl).not.toContain("Строителни фирми");
    for (const g of SAOBSHTENIA) expect(za(`sa-${g.id}`), g.id).toContain("След поздрава може да добавиш");
    expect(za("imeil")).toContain("сложи след „Здравейте,“");
    expect(za("postove")).toContain("по правилата на групата");
  });
  it("гостът научава, че „Материали“ иска профил", () => {
    for (const kl of ["videa-otzivi", "snimki-otzivi", "materiali", "snimka-kam-posta"]) expect(tekstNa(p.temaPoKluch(kl)!.otgovor(GOST, NACHALO, "")).toLowerCase(), kl).toContain("с профил");
  });
  it("съкращенията остават с главни букви при всеки бранш", () => {
    for (const b of KLIENTI_BRANSHOVE)
      for (const x of SAOBSHTENIA_TEMI) expect(tekstNa(x.otgovor(VLYAZAL, { ...NACHALO, bransh: b.id }, "")), `${x.kluch} · ${b.id}`).not.toMatch(/(^|[^\p{L}])(aI|cRM|b2B)/u);
  });
  it("постът с главен бутон пасва на бранша, а без ясен пост няма главен", () => {
    const glaven = (bransh: string | null, k: Kontekst = VLYAZAL) => p.temaPoKluch("postove")!.otgovor(k, { ...NACHALO, bransh }, "").butoni.find((b) => b.glaven);
    expect(glaven("krasota")?.kam).toBe("post-obazhdania");
    for (const b of ["turizam", "advokati", "proizvodstvo"]) expect(glaven(b)?.kam, b).toBe("post-oferti");
    expect(glaven("fitnes")?.kam).toBe("post-marketing");
    for (const b of ["krediti", "b2b", null]) expect(glaven(b), String(b)).toBeUndefined();
    expect(glaven("krediti", GOST)?.tekst).toBe("Направи си профил");
  });
  it("говори според разговора", () => {
    const sled = (posledno: string, tekst: string, bransh: string | null = null) => p.temaPoKluch(tema(tekst, VLYAZAL).tema)!.otgovor(VLYAZAL, { ...NACHALO, posledno, bransh }, tekst);
    expect(sled("kp-skapo", "какво да му напиша").butoni.find((b) => b.glaven)?.kam).toBe("kp-skapo");
    expect(sled("klient-otkaza", "какво да му пиша").blokove[0]).toMatchObject({ tekst: expect.stringContaining("След ясно „не“") });
    expect(sled("klient-otkaza", "кога да му звънна пак").blokove[0]).toMatchObject({ tekst: expect.stringContaining("След ясно „не“") });
    expect(sled("bransh-hoteli", "какво да му пиша", "hoteli").blokove.some((b) => b.vid === "gotov")).toBe(true);
    expect(sled("imeil", "а ако не отговори").blokove[0]).toMatchObject({ tekst: expect.stringContaining("едно писмо на фирма") });
    expect(tekstNa(sled("sa-napomnyane", "и ако пак мълчи"))).toContain("Едно напомняне стига");
    expect(p.otgovori({ kam: "sa-napomnyane" }, { ...NACHALO, posledno: "sa-napomnyane" }, VLYAZAL).blokove.some((b) => b.vid === "gotov")).toBe(true);
    expect(p.otgovori({ kam: "saobshtenia" }, { ...NACHALO, posledno: "saobshtenia" }, VLYAZAL).butoni).toHaveLength(6);
    expect(tekstNa(sled("videa-otzivi", "как да го пратя по viber"))).toContain("Под видеото");
    expect(tekstNa(sled("kolko-poluchavam", "дай пример"))).toContain("250 €");
    expect(sled("kade-tarsya", "дай пример").blokove.some((b) => b.vid === "gotov")).toBe(true);
    expect(tekstNa(sled("bransh-restoranti", "имате ли демо"))).toContain("за ресторант още няма");
  });
  it("снимките на отзиви остават за личен чат, а за собствена картинка се пита Ивайло", () => {
    const otg = (kl: string) => p.temaPoKluch(kl)!.otgovor(VLYAZAL, NACHALO, "");
    for (const kl of ["snimki-otzivi", "snimka-kam-posta", "tekst-za-mrezhite"]) expect(tekstNa(otg(kl)), kl).toContain("за личен чат");
    expect(otg("snimka-kam-posta").butoni.some((b) => b.deistvie?.vid === "ivailo")).toBe(true);
  });
  it("помни бранша", () => {
    const r = p.temaPoKluch("sa-poznat")!.otgovor(VLYAZAL, { ...NACHALO, bransh: "hoteli" }, "");
    expect(tekstNa(r)).toContain("Хотели");
    expect(p.temaPoKluch("demota")!.otgovor(VLYAZAL, { ...NACHALO, bransh: "hoteli" }, "").blokove).toContainEqual({ vid: "vzemi-link", etiket: "Демо: Хотели, къщи за гости, СПА", cel: "/demo/hotel" });
  });
});
