// @vitest-environment node
import { describe, expect, it } from "vitest";
import { KLIENTI_BRANSHOVE } from "@/lib/site/targovci-klienti";
import { DEMOTA } from "@/lib/afiliat/celi";
import { GOST, NACHALO, pomoshtnik, type Blok, type Kontekst } from "../index";
import { BRANSHOVE } from "./branshove";
import { BRANSH_DUMI } from "./branshove-dumi";

const VLYAZAL: Kontekst = {
  vlyazal: true,
  ime: "Мария",
  imeCyalo: "Мария Примерова",
  grad: "Пловдив",
  linkSreshta: "https://promarketing.pw/r/primer",
  linkNachalo: "https://promarketing.pw/r/primer2",
  chisla: { klienti: 2, vPregovori: 1, zatvoreni: 0, procent: 10, nachisleno: 0, izplateno: 0, zaIzplashtane: 0, posledni: [], linkove: 1, klikove: 3 },
};
const BEZ_CHISLA: Kontekst = { ...VLYAZAL, chisla: null };

const POZNAVA: Record<string, string[]> = {
  "podhodyashti-firmi": ["кои фирми са подходящи", "кой купува от вас", "кви бизнеси купуват", "koi brangove sa nai-dobri", "koi firmi sa podhodqshti", "кои фирми са подхдящи", "за какви фирми е", "коя фирма не е подходяща"],
  "bransh-drug": ["друг бранш", "химическо чистене", "рент а кар", "kakvo za drug bransh", "познат с ателие", "погребална агенция", "има фермма за крави", "нещо за моя бранш", "автошкола", "автокъща", "аптека", "имам аптека", "avtokashta", "градинарство", "озеленяване", "нощен клуб", "оптика", "озеленителна фирма"],
  "obshtina-uchilishte": ["може ли община да е клиент", "obshtina", "училището в града", "сдружение може ли", "обществена поръчка", "читалище", "община Русе", "обществна поръчка"],
  "bransh-stroitelstvo": ["строителна фирма", "stroitel", "имам познат строител", "строи къщи", "за стротелна фирма", "фирма за саниране"],
  "bransh-imoti": ["агенция за имоти", "agenciq za imoti", "брокер", "познат брокер на имоти", "недвижими имоти", "агенция за недвжими имоти"],
  "bransh-krediti": ["кредитен консултант", "krediten konsultant", "застраховател", "кредитни посредници", "банкови консултанти", "познат кредитен консултнт"],
  "bransh-proizvodstvo": ["производство", "ceh za meso", "имат цех", "завод за рециклиране", "фабрика", "за произвоство"],
  "bransh-magazini": ["онлайн магазин", "onlain magazin", "магазин за дрехи", "продава онлайн", "магазинът на приятелка", "за магзин"],
  "bransh-turizam": ["туристическа агенция", "turisticheska agenciq", "екскурзии организира", "туроператор", "агенция за екскурзии", "туристичска агенция имам"],
  "bransh-foto": ["фотограф", "fotograf", "видеограф", "сватбена агенция", "познат фотограв", "имам декоратор"],
  "bransh-b2b": ["софтуерна фирма", "b2b", "IT фирма", "маркетинг агенция", "softuerna firma", "дигтална агенция"],
  "bransh-lichna-marka": ["терапевт", "psiholog", "коуч", "инфлуенсър", "личен треньор", "за психоолог"],
  "bransh-zemedelie": ["земеделска техника", "zemedelska tehnika", "търговец на едро", "продава трактори", "дистрибутор на напитки", "земделска техника"],
  "bransh-krasota": ["салон за красота", "frizyor", "фризьорка", "маникюристка", "бръснарница", "за козметичен салон", "познат фризор"],
  "bransh-hoteli": ["хотел", "hotel", "къща за гости", "къщи за гости", "за хотели", "спа център"],
  "bransh-restoranti": ["ресторант", "restorant", "имам ресторнт", "пицария", "кафене", "за пицария", "механа", "познат със заведение"],
  "bransh-magazin-kasa": ["книжарница", "knijarnica", "цветарски магазин", "магазин с каса", "физически магазин", "имам книжарнца", "бутик"],
  "bransh-fitnes": ["фитнес", "fitnes zala", "спортна зала", "йога студио", "зала за танци", "кросфит", "за фитнесс"],
  "bransh-schetovodstvo": ["счетоводна кантора", "schetovodna kantora", "счетоводител", "имам познат счетоводител", "считоводител", "ТРЗ"],
  "bransh-advokati": ["адвокат", "advokat", "адвокатска кантора", "нотариус", "познат юрист", "адвокад"],
  "bransh-hrani": ["месарница", "mesarnica", "пекарна", "хранителен магазин", "кетъринг", "за месрница"],
  "bransh-detski": ["детски център", "detski centar", "езикова школа", "занималня", "учебен център", "детски цетър"],
  "bransh-interior": ["интериорен дизайнер", "interioren dizain", "мебелна фирма", "фирма за ремонти", "архитект", "за обзавеждне"],
  "bransh-transport": ["транспортна фирма", "transportna firma", "спедиция", "има камиони", "куриерска фирма", "траспортна фирма"],
  "bransh-pechat": ["печатница", "pechatnica", "рекламна агенция", "брандиране", "печатни услуги печатница", "за печтница"],
  "bransh-ohrana": ["охранителна фирма", "ohranitelna firma", "видеонаблюдение", "СОТ", "монтаж на камери", "охрнителна фирма"],
  "bransh-servizi": ["климатици", "klimatici", "сервиз за климатици", "ВиК", "електротехник", "поддръжка на асансьори", "за асаньори"],
  "bransh-avtoservizi": ["сервиз", "servis za koli", "автосервиз", "avtoserviz", "автомивка", "имам познат със сервиз", "афтосервиз", "подходящ ли е автосервиз"],
  "bransh-lekari": ["зъболекар", "zubolekar", "стоматолог", "медицински кабинет", "ветеринарна клиника", "ветеринар", "познат ветеринар", "имам познат зъболикар", "познат лекар"],
};

const NE_E: [string, string][] = [
  ["бих хотел да знам колко получавам", "bransh-hoteli"],
  ["хотел съм да попитам нещо", "bransh-hoteli"],
  ["моят счетоводител пита за фактурата", "bransh-schetovodstvo"],
  ["искам кредит", "bransh-krediti"],
  ["къде да търся клиенти", "podhodyashti-firmi"],
  ["кои фирми сте правили", "podhodyashti-firmi"],
  ["ще ми дадете ли списък с фирми", "podhodyashti-firmi"],
  ["продавам апартамент", "bransh-imoti"],
  ["купя кола", "bransh-avtoservizi"],
  ["сервиз за климатици", "bransh-avtoservizi"],
  ["магазин за хранителни стоки", "bransh-magazini"],
  ["как да се представя", "bransh-drug"],
  ["ресторант", "bransh-hoteli"],
  ["демо за ресторант", "bransh-restoranti"],
  ["камери за магазин", "bransh-magazini"],
  ["имате ли камери за магазин", "bransh-magazin-kasa"],
  ["книжарница", "bransh-magazini"],
  ["автошкола", "bransh-detski"],
  ["автокъща", "bransh-zemedelie"],
  ["аптека", "bransh-lekari"],
];

const pitai = (tekst: string, k = GOST) => pomoshtnik.otgovori({ tekst }, NACHALO, k);
const REDOVE = Object.entries(POZNAVA).flatMap(([kluch, l]) => l.map((x) => [x, kluch] as const));
const tekstNa = (b: Blok[]) => b.flatMap((x) => (x.vid === "tekst" ? [x.tekst] : x.vid === "spisak" ? x.redove : [])).join("\n");

describe("браншовете се познават", () => {
  it.each(REDOVE)("„%s“ → %s", (x, kluch) => {
    expect(pitai(x).tema).toBe(kluch);
    expect(pitai(x, VLYAZAL).tema).toBe(kluch);
  });
  it.each(BRANSHOVE.map((x) => [x.etiket, x.kluch] as const))("етикетът „%s“ води до %s", (x, kluch) => expect(pitai(x).tema).toBe(kluch));
  it.each(NE_E)("„%s“ не е %s", (x, kluch) => expect(pitai(x).tema).not.toBe(kluch));
  it("всеки бранш от сайта има думи, тема и поне 6 изречения", () => {
    expect(Object.keys(BRANSH_DUMI).sort()).toEqual(KLIENTI_BRANSHOVE.map((b) => b.id).sort());
    for (const b of KLIENTI_BRANSHOVE) expect(pomoshtnik.temaPoKluch(`bransh-${b.id}`)?.bransh).toBe(b.id);
    for (const x of BRANSHOVE) expect(POZNAVA[x.kluch]?.length ?? 0, x.kluch).toBeGreaterThanOrEqual(6);
  });
  it("нов бранш без демо забравя предишния", () => {
    const sled = (redove: string[]) => {
      let s = NACHALO;
      let r = pitai(redove[0]);
      for (const x of redove) {
        r = pomoshtnik.otgovori({ tekst: x }, s, GOST);
        s = r.sastoyanie;
      }
      return JSON.stringify([r.blokove, r.butoni]);
    };
    expect(sled(["за автосервиз", "за пералня", "какво да го питам"])).not.toContain("под колата");
    expect(sled(["за хотел", "за ресторант", "съобщение за познат"])).not.toContain("Хотели");
    const kasa = sled(["за автосервиз", "магазин с каса", "съобщение за познат"]);
    expect(kasa).not.toContain("под колата");
    expect(kasa).not.toContain("Онлайн магазини");
  });
  it("„от къщи“ не е строителство", () => {
    for (const x of ["може ли да работя от къщи", "работи се от вкъщи нали"]) expect(pitai(x).tema, x).not.toBe("bransh-stroitelstvo");
  });
  it("„с какво може да му помогне“ след бранш говори за бранша", () => {
    const s = pitai("за зъболекар").sastoyanie;
    for (const x of ["с какво може да им помогне", "какво мога да им предложа", "какво ще му свърши"]) {
      const r = pomoshtnik.otgovori({ tekst: x }, s, GOST);
      expect(tekstNa(r.blokove), `${x} → ${r.tema}`).toContain("предложи това");
      expect(tekstNa(pitai(x).blokove), x).not.toContain("предложи това");
    }
  });
  it("за партия решава Ивайло, без да обещаваме", () => {
    const r = pitai("политическа партия");
    expect(tekstNa(r.blokove)).toContain("За партия в условията на програмата не пише нищо");
    expect(r.butoni.some((b) => b.deistvie?.vid === "ivailo")).toBe(true);
  });
  it("браншът се помни за следващия въпрос", () => {
    const r = pitai("имам познат със сервиз");
    expect(r.sastoyanie.bransh).toBe("avtoservizi");
    expect(pomoshtnik.otgovori({ tekst: "какво да го питам" }, r.sastoyanie, GOST).sastoyanie.bransh).toBe("avtoservizi");
    expect(pitai("колко струва за хотел").sastoyanie.bransh).toBe("hoteli");
  });
});

describe("отговорите", () => {
  const vsichki = BRANSHOVE.flatMap((x) => [GOST, BEZ_CHISLA, VLYAZAL].map((k) => ({ x, otg: x.otgovor(k, NACHALO, "") })));
  it("блок, бутони, етикети, език", () => {
    for (const { x, otg } of vsichki) {
      expect(x.etiket.length, x.etiket).toBeLessThanOrEqual(30);
      expect(otg.blokove.some((b) => b.vid === "tekst"), x.kluch).toBe(true);
      expect(otg.butoni.length, x.kluch).toBeLessThanOrEqual(6);
      expect(otg.butoni.filter((b) => b.glaven).length, x.kluch).toBeLessThanOrEqual(1);
      for (const b of otg.butoni) {
        expect(b.tekst.length, b.tekst).toBeLessThanOrEqual(30);
        if (b.kam) expect(pomoshtnik.temaPoKluch(b.kam), `${x.kluch} → ${b.kam}`).toBeDefined();
      }
      expect(tekstNa(otg.blokove), x.kluch).not.toMatch(/[—–]|Petev\.ai|гарант|undefined|null/i);
    }
  });
  it("личен линк има само към позволените демота", () => {
    const pozvoleni = new Set(DEMOTA.map((c) => c.path));
    const demo = vsichki.flatMap(({ otg }) => otg.blokove).flatMap((b) => (b.vid === "vzemi-link" ? [b.cel] : []));
    expect(new Set(demo).size).toBe(KLIENTI_BRANSHOVE.filter((b) => b.demo).length);
    for (const cel of demo) expect(pozvoleni.has(cel), cel).toBe(true);
  });
  it("при бранш с видео от клиент бутонът води до видеата, а не пак до демото", () => {
    for (const b of KLIENTI_BRANSHOVE) {
      const kam = pomoshtnik.temaPoKluch(`bransh-${b.id}`)!.otgovor(GOST, NACHALO, "").butoni.map((x) => x.kam);
      expect(kam.includes("videa-otzivi"), b.id).toBe(!b.demo || ["b2b", "lichna-marka"].includes(b.id));
    }
  });
  it("рециклиране получава точното демо пред общото", () => {
    const celi = (x: string) => pitai(x).blokove.flatMap((b) => (b.vid === "vzemi-link" ? [b.cel] : []));
    expect(celi("рециклиране")).toEqual(["/demo/reciklirane", "/demo/proizvodstvo"]);
    expect(celi("ekologiq i reciklirane")[0]).toBe("/demo/reciklirane");
    expect(celi("фабрика")).toEqual(["/demo/proizvodstvo"]);
    expect(DEMOTA.map((c) => c.path)).toContain("/demo/reciklirane");
  });
  it("за бранш без клиент не твърдим, че имаме", () => {
    for (const b of KLIENTI_BRANSHOVE.filter((x) => x.nie === "podhodyasht"))
      expect(tekstNa(pomoshtnik.temaPoKluch(`bransh-${b.id}`)!.otgovor(GOST, NACHALO, "").blokove)).toContain("още нямаме");
  });
});
