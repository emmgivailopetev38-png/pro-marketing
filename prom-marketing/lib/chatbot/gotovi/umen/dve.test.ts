import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { chat } from "../index";
import { dumi } from "../skelet";
import { stariTablici } from "../stari-tablici";
import { chasti, imaOtricanie, kratko, sglobi } from "./dve";
import { dveKluch } from "./kluchove";
import { NAI_DALAG_OTGOVOR, proveriTekst } from "./zakoni";

const CHASTI: [string, string[]][] = [
  // два и три въпроса
  ["колко струва и за колко време", ["колко струва", "за колко време"]],
  ["kolko struva i za kolko vreme", ["kolko struva", "za kolko vreme"]],
  ["Колко струва? За колко време става?", ["Колко струва?", "За колко време става?"]],
  ["колко струва\nкога става", ["колко струва", "кога става"]],
  ["цена и срок", ["цена", "срок"]],
  ["cena i srok", ["cena", "srok"]],
  ["цена, срок и гаранция", ["цена", "срок", "гаранция"]],
  ["колко струва и срок", ["колко струва", "срок"]],
  ["правите ли сайтове и реклами", ["правите ли сайтове", "реклами"]],
  ["имате ли демо и колко е цената на гласовия агент", ["имате ли демо", "колко е цената на гласовия агент"]],
  ["може ли чатбот на английски и немски и да праща в crm", ["може ли чатбот на английски и немски", "да праща в crm"]],
  ["къде сте и до колко часа работите", ["къде сте", "до колко часа работите"]],
  ["какво е ели и мога ли да я чуя", ["какво е ели", "мога ли да я чуя"]],
  ["искам сайт, реклами и някой да вдига телефона", ["искам сайт", "реклами", "някой да вдига телефона"]],
  ["питам за crm и чатбот", ["питам за crm", "чатбот"]],
  ["интересува ме цената и как започваме", ["интересува ме цената", "как започваме"]],
  ["чатбот + crm", ["чатбот", "crm"]],
  ["какви услуги предлагате и имате ли отзиви", ["какви услуги предлагате", "имате ли отзиви"]],
  // повече от три: излишното остава в третата
  ["искам сайт, реклами, crm и чатбот", ["искам сайт", "реклами", "crm и чатбот"]],
  // уводът и представянето отиват при въпроса
  ["а колко струва", ["колко струва"]],
  ["здравейте, колко струва и за колко време", ["здравейте колко струва", "за колко време"]],
  ["какво правите и колко струва, моля", ["какво правите", "колко струва"]],
  ["имам салон, колко струва и за колко време", ["имам салон, колко струва", "за колко време"]],
  ["имам салон, колко струва", ["имам салон, колко струва"]],
  ["имам автосервиз и изпускам обаждания", ["имам автосервиз, изпускам обаждания"]],
  // едно е
  ["колко струва", ["колко струва"]],
  ["а за салон и за хотел", ["за салон и за хотел"]],
  ["работи ли с crm и календар", ["работи ли с crm и календар"]],
  ["каква е разликата между чатбот и гласов агент", ["каква е разликата между чатбот и гласов агент"]],
  ["колко струва сайт и реклама", ["колко струва сайт и реклама"]],
  ["искам бот, който отговаря и записва часове", ["искам бот, който отговаря и записва часове"]],
  ["искам да записва часове и да отговаря на въпроси", ["искам да записва часове и да отговаря на въпроси"]],
  ["искам сайт, че старият е грозен", ["искам сайт, че старият е грозен"]],
  ["n8n или make", ["n8n или make"]],
  ["we need a crm", ["we need a crm"]],
  ["здравейте", ["здравейте"]],
  ["", [""]],
];

const DA = [
  "нямам нужда от crm и реклами", "не искам чатбот и гласов агент", "не ми трябва чатбот, а сайт", "без реклами и без сайт", "нямаме нужда от сайт и crm",
  "интересува ме чатбот, не реклами", "сайт, а не чатбот", "не желая реклами и видеа", "недейте с реклами и чатбот", "нито сайт, нито реклами",
  "отказвам реклами и crm", "ne iskam chatbot i reklami", "nqmam nujda ot sait i reklami", "сайт вместо реклами и чатбот", "всичко освен реклами и crm",
  "никакви реклами и сайтове", "не ме интересуват реклами и сайт", "сега не ползвам crm и реклами", "не ви искам сайта и рекламите", "не ми звънете и не ми пишете",
];
const NE = [
  "колко струва и за колко време", "не знам колко струва и за колко време", "не разбирам от реклами и сайтове", "никой не вдига телефона и губя клиенти",
  "нямам време за реклами и постове", "не е ли скъпо и колко време отнема", "няма ли демо и колко струва", "не искам да губя клиенти, правите ли чатбот и crm",
  "не само сайт, но и реклами", "защо не чатбот и crm", "без предплащане ли е и колко струва", "не съм сигурен колко струва и кога става", "не смогвам с обажданията и съобщенията",
  "не може ли чатбот и сайт заедно", "клиентите не идват на часа и губя пари", "няма кой да вдига телефона и да пише", "нещо за реклами и сайт", "не ми се обаждат клиенти, реклами и сайт правите ли",
];

describe("chasti", () => {
  it("случаите са поне 30", () => expect(CHASTI.length).toBeGreaterThanOrEqual(30));
  it.each(CHASTI)("„%s“", (tekst, ochakvano) => expect(chasti(tekst)).toEqual(ochakvano));

  it("в дългия разказ части са само въпросите", () => {
    const razkaz = "Имаме малка фирма за почистване в Пловдив, петима души сме. Поръчките идват от препоръки и фейсбук групи, вечер отговаря жена ми и хората вече са намерили друг.";
    expect(chasti(razkaz)).toEqual([razkaz]);
    const s = chasti(`${razkaz} Колко струва и за колко време става?`);
    expect(s).toHaveLength(2);
    expect(s[1]).toBe("за колко време става?");
  });

  it("за всяко старо изречение: 1 до 3 непразни части и нито една дума, която човекът не е писал", () => {
    for (const [tekst] of stariTablici().ochakvano) {
      const c = chasti(tekst);
      expect(c.length, tekst).toBeGreaterThanOrEqual(1);
      expect(c.length, tekst).toBeLessThanOrEqual(3);
      const napisani = new Set([...dumi(tekst), "i"]);
      for (const x of c) {
        expect(x.trim(), tekst).not.toBe("");
        for (const d of dumi(x)) expect(napisani.has(d), `${tekst}: ${d}`).toBe(true);
      }
    }
  });

  it("двата въпроса от пробата стигат до две различни намерения", () => {
    const kluchove = (t: string) => chasti(t).map((x) => chat.otgovori({ tekst: x }).namerenie);
    expect(kluchove("колко струва и за колко време става")).toEqual(["ceni", "srok"]);
    expect(kluchove("правите ли сайтове и реклами")).toEqual(["sait", "reklami"]);
    expect(kluchove("имате ли демо и колко е цената на гласовия агент")).toEqual(["demo", "ceni"]);
    expect(kluchove("може ли чатбот на английски и немски и да праща в crm")).toEqual(["ezik", "crm"]);
  });
});

describe("imaOtricanie", () => {
  it("случаите са поне по 15", () => {
    expect(DA.length).toBeGreaterThanOrEqual(15);
    expect(NE.length).toBeGreaterThanOrEqual(15);
  });
  it.each(DA)("да: „%s“", (t) => expect(imaOtricanie(t)).toBe(true));
  it.each(NE)("не: „%s“", (t) => expect(imaOtricanie(t)).toBe(false));
});

describe("kratko и sglobi", () => {
  const N = chat.podgotveni.map((p) => p.n).filter((n) => n.tezhest === 1 || n.tezhest === 2);

  it("реже само на край на изречение и до 2 изречения", () => {
    expect(kratko("Едно. Две! Три?")).toBe("Едно. Две!");
    expect(kratko("Едно. Две.", 6)).toBe("Едно.");
    expect(kratko("Дълго изречение без място.", 10)).toBeNull();
    expect(kratko("Работим на гр. Русе и с n8n.io. После друго.", 35)).toBe("Работим на гр. Русе и с n8n.io.");
    expect(kratko("Казва се „Ели.“ Вдига.", 16)).toBe("Казва се „Ели.“");
    expect(kratko("без точка")).toBe("без точка");
    expect(kratko("Първо. после без точка", 10)).toBe("Първо.");
    expect(kratko("  ")).toBeNull();
  });

  it("сглобява с празен ред и пази тавана", () => {
    expect(sglobi("А.", "Б.")).toBe("А.\n\nБ.");
    expect(sglobi("А.", "А.")).toBeNull();
    expect(sglobi("", "Б.")).toBeNull();
    expect(sglobi("а".repeat(169), "б".repeat(169))).toHaveLength(NAI_DALAG_OTGOVOR);
    expect(sglobi("а".repeat(170), "б".repeat(169))).toBeNull();
  });

  it("за всяко намерение с тежест 1–2 краткото е цели изречения от началото на отговора", () => {
    expect(N.length).toBeGreaterThan(40);
    for (const n of N) {
      const k = kratko(n.otgovor);
      if (k === null) continue;
      expect(k.length, n.kluch).toBeLessThanOrEqual(165);
      expect(n.otgovor.startsWith(k), n.kluch).toBe(true);
      expect(k, n.kluch).toMatch(/[.!?…]$/);
      expect(n.otgovor.slice(k.length), n.kluch).toMatch(/^(\s|$)/);
    }
  });

  it("всяка наредена двойка е до 340 знака и минава законите за текста", () => {
    const losho: string[] = [];
    for (const a of N) {
      for (const b of N) {
        if (a === b) continue;
        const [x, y] = [kratko(a.otgovor), kratko(b.otgovor)];
        const t = x && y ? sglobi(x, y) : null;
        if (t === null) continue;
        // думата „гаранция“ стои само в своя отговор, а слоеният ключ не е „garancia“
        const g = proveriTekst(t, { kluch: dveKluch(a.kluch, b.kluch) }).filter((z) => !(z.startsWith("garancia") && [a.kluch, b.kluch].includes("garancia")));
        // „en“ е на английски и не се смесва, но дължината и законите важат и за него
        if (t.length > NAI_DALAG_OTGOVOR || g.length > 0) losho.push(`${a.kluch}+${b.kluch}: ${g.join("; ")}`);
      }
    }
    expect(losho).toEqual([]);
  });

  it("няма поглед назад в изразите: по-старият Safari не ги чете", () => {
    for (const f of ["dve.ts", "tarsene.ts", "stranici.ts"]) expect(readFileSync(path.join(process.cwd(), "lib/chatbot/gotovi/umen", f), "utf8")).not.toMatch(/\(\?<[=!]/);
  });
});
