// @vitest-environment node
import { describe, expect, it } from "vitest";
import { chat } from "../index";
import { stariTablici } from "../stari-tablici";
import { KLUCH_KONTAKT, KLUCH_NERAZBRAN, NACHALO, type Rezultat, type Sastoyanie, type Vhod } from "../tipove";
import { sastoyanieSchema } from "../zapis";
import { umen as istinski } from "./index";
import { zaYadroto } from "./sastoyanie";
import { prazniZnaniya } from "./test-znaniya";
import { napraviUmen } from "./umen";

/** Обвивката без данни. С истинските знания pokazano законно се различава (umen.test.ts, П15б). */
const umen = napraviUmen(chat, prazniZnaniya());

const SASTOYANIYA: Sastoyanie[] = [NACHALO, { posledno: "ceni", bransh: "salon", nerazbrani: 0 }, { posledno: KLUCH_NERAZBRAN, bransh: null, nerazbrani: 1 }];
const vsichki = stariTablici().ochakvano.map(([t]) => t);
const krachka = Math.floor(vsichki.length / 280);
const IZRECHENIYA = [
  ...vsichki.filter((_, i) => i % krachka === 0).slice(0, 280),
  "0888 123 456", "ivan@firma.bg", "Иван съм, звъннете ми утре след 14 на 0888 123 456", "не ми звънете на 0888 123 456", "търся работа, тел. 0888 123 456",
  "имам записан час, 0888 123 456", "спрете да ми пишете", "изтрийте ми данните", "не искам имейли, 0888 123 456", "не, звъннете ми", "не, благодаря", "да", "ок", "хайде",
  "искам", "добре", "не", "Иван Петров", "", "???",
];
const DVOIKI = IZRECHENIYA.flatMap((tekst) => SASTOYANIYA.map((s): [string, Sastoyanie] => [tekst, s]));
/** Без полетата за дневника и без паметта на обвивката (otp, drugi): те не са отговорът. */
const bezDnevnik = ({ pat: _p, kand: _k, zaFormata: _z, sastoyanie, ...r }: Rezultat) => ({ ...r, sastoyanie: zaYadroto(sastoyanie) });

describe("razbor", () => {
  it("е върху поне 300 изречения", () => expect(IZRECHENIYA.length).toBeGreaterThanOrEqual(300));

  it("rezultat е точно отговорът на otgovori", () => {
    for (const [tekst, s] of DVOIKI) expect(chat.razbor({ tekst }, s).rezultat, tekst).toEqual(chat.otgovori({ tekst }, s));
    for (const kam of [...chat.kluchove, "nyama"]) expect(chat.razbor({ kam }).rezultat, kam).toEqual(chat.otgovori({ kam }));
  }, 60_000);

  it("kak казва по кой път е дошъл отговорът", () => {
    const kak = (tekst: string, s?: Sastoyanie) => chat.razbor({ tekst }, s).kak;
    expect(chat.razbor({ kam: "ceni" })).toMatchObject({ kak: "buton", red: [], tekst: "", kontakt: null, predi: false, chisto: false });
    expect(chat.razbor({ kam: "nyama" }).kak).toBe("nerazbran");
    expect(kak("баница")).toBe("nerazbran");
    expect(kak("колко струва")).toBe("namerenie");
    expect(kak("0888 123 456")).toBe("kontakt");
    expect(kak("да", { ...NACHALO, posledno: "ceni" })).toBe("saglasie");
    expect(kak("да")).toBe("namerenie");
    expect(chat.razbor({ tekst: "не ми звънете на 0888 123 456" })).toMatchObject({ kak: "namerenie", predi: true, kontakt: { telefon: "0888123456" } });
  });

  it("при контакт дава и класирането на останалото, без номера в текста", () => {
    const r = chat.razbor({ tekst: "колко струва чатбот, 0888 123 456" });
    expect(r.kak).toBe("kontakt");
    expect(r.red[0].p.n.kluch).toBe("ceni");
    expect(r.tekst).not.toMatch(/888/);
  });

  it("chisto: цялото съобщение е съгласие", () => {
    expect(chat.razbor({ tekst: "ок" }).chisto).toBe(true);
    expect(chat.razbor({ tekst: "ок, после" }).chisto).toBe(false);
  });

  it("predishni: „да“ гледа подадените бутони вместо тези на последния ключ", () => {
    const s: Sastoyanie = { ...NACHALO, posledno: "glasov-agent:cena" };
    expect(chat.razbor({ tekst: "да" }, s).kak).toBe("namerenie");
    const r = chat.razbor({ tekst: "да" }, s, { predishni: [{ tekst: "Остави телефон", deistvie: { vid: "forma" }, glaven: true }] });
    expect(r).toMatchObject({ kak: "saglasie", rezultat: { deistvie: { vid: "forma" } } });
  });
});

describe("umen.reshi с празни знания е ядрото", () => {
  const ednakvo = (vhod: Vhod, s: Sastoyanie) => {
    const y = chat.otgovori(vhod, s);
    for (const sreda of [undefined, { tiho: true }]) {
      const o = umen.reshi(vhod, s, sreda);
      expect(o.yadro).toEqual(y);
      expect(bezDnevnik(o.pokazano)).toEqual(y);
      expect(sastoyanieSchema.parse(o.pokazano.sastoyanie)).toStrictEqual(o.pokazano.sastoyanie);
    }
  };

  it("за текст", () => DVOIKI.forEach(([tekst, s]) => ednakvo({ tekst }, s)), 60_000);
  it("за бутон", () => [...chat.kluchove, "nyama"].forEach((kam) => ednakvo({ kam }, NACHALO)));

  it("паметта на обвивката не стига до ядрото", () => {
    const s: Sastoyanie = { ...NACHALO, tema: "crm", temaNa: 2, drugi: ["ceni"], vodach: "vodach:salon" };
    for (const tekst of ["спрете да ми пишете", "0888 123 456", "баница"]) {
      expect(umen.yadroZa({ tekst }, s)).toEqual(chat.otgovori({ tekst }, NACHALO));
      expect(umen.reshi({ tekst }, s).yadro.sastoyanie).not.toHaveProperty("tema");
    }
  });
});

describe("останалото от договора", () => {
  it("otgovori е показаното; пътят и кандидатите са за дневника", () => {
    const o = istinski.reshi({ tekst: "спрете да ми пишете" });
    expect(istinski.otgovori({ tekst: "спрете да ми пишете" })).toEqual(o.pokazano);
    expect(o.yadro.spri).toBe(true);
    expect(umen.reshi({ tekst: "колко струва" }).pokazano).toMatchObject({ pat: "yadro", kand: [{ kluch: "ceni" }] });
    expect(umen.reshi({ tekst: "колко струва" }, NACHALO, { tiho: true }).pokazano).toMatchObject({ pat: "tiho" });
  });

  it("obyasni показва класирането", () => {
    const o = umen.obyasni({ tekst: "колко струва гласовият агент" });
    expect(o.kandidati[0]).toMatchObject({ kluch: "ceni", tezhest: 2, siguren: true });
    expect(o.kandidati.map((k) => k.kluch)).toContain("glasov-agent");
    expect(umen.obyasni({ tekst: "0888 123 456" }).yadro.namerenie).toBe(KLUCH_KONTAKT);
  });

  it("поздравът и бутоните са на ядрото", () => {
    expect(umen.pozdravZa(null)).toEqual({ ...chat.pozdrav, sastoyanie: NACHALO });
    expect(umen.pozdravZa("/ai-crm")).toEqual(umen.pozdravZa(null));
    expect(umen.butoniNa("ceni", NACHALO)).toEqual(chat.poKluch.get("ceni")?.n.butoni);
    expect(umen.butoniNa("nyama", NACHALO)).toEqual([]);
    expect(umen.kluchove).toEqual(chat.kluchove);
  });
});
