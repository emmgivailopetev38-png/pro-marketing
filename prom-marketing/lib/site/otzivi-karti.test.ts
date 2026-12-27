import { describe, it, expect } from "vitest";
import {
  BRANSHOVE,
  ETAPI,
  IZTOCHNICI,
  MAX_TEKST,
  OTZIVI_KARTI,
  USLUGI,
  VAZRAZHENIA,
  VIDOVE,
  broyach,
  filtriraiKarti,
  tekstZaKopirane,
  topKarti,
  type OtzivKarta,
} from "./otzivi-karti";
import { SRESHTI_VSICHKI } from "./otzivi-sreshti";
import { ZAB } from "./otzivi-sreshti-zab";

const POLETA = ["id", "vid", "bransh", "usluga", "vazrazhenie", "etap", "koga", "zaglavie", "tekst", "kontekst", "sila", "video", "iztochnik", "mesec"];
/** без препинателни знаци: „50-60“ и „50–60“ са едно */
const dumiOt = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const LINK = /https?:|www\.|\b[a-z0-9-]+\.(pw|com|bg|net|eu)\b/i;

describe("цитат-картите · данните", () => {
  it("точно тези полета, нищо вътрешно; уникални id", () => {
    expect(OTZIVI_KARTI.length).toBeGreaterThan(0);
    expect(new Set(OTZIVI_KARTI.map((k) => k.id)).size).toBe(OTZIVI_KARTI.length);
    for (const k of OTZIVI_KARTI) {
      expect(Object.keys(k).sort(), k.id).toEqual([...POLETA].sort());
      for (const p of ["id", "koga", "zaglavie", "tekst", "kontekst"] as const) expect(k[p].trim().length, `${k.id}.${p}`).toBeGreaterThan(3);
    }
  });

  it("стойностите са от речника", () => {
    for (const k of OTZIVI_KARTI) {
      expect(k.id).toMatch(/^[a-z0-9-]+$/);
      expect(Object.keys(VIDOVE), k.id).toContain(k.vid);
      expect(Object.keys(USLUGI), k.id).toContain(k.usluga);
      expect(Object.keys(VAZRAZHENIA), k.id).toContain(k.vazrazhenie);
      expect(Object.keys(ETAPI), k.id).toContain(k.etap);
      expect(IZTOCHNICI, k.id).toContain(k.iztochnik);
      expect((BRANSHOVE as readonly string[]).includes(k.bransh) || /^друго: \S+( \S+)?$/.test(k.bransh), `${k.id}: ${k.bransh}`).toBe(true);
      expect(Number.isInteger(k.sila) && k.sila >= 1 && k.sila <= 10, k.id).toBe(true);
      expect(k.mesec, k.id).toMatch(/^20\d\d-(0[1-9]|1[0-2])$/);
    }
  });

  it("цитатът е до 280 знака; без дълго тире, линкове, имена и градове", () => {
    for (const k of OTZIVI_KARTI) {
      expect(k.tekst.length, k.id).toBeLessThanOrEqual(MAX_TEKST);
      for (const t of [k.tekst, k.kontekst, k.zaglavie, k.koga, k.bransh]) {
        expect(t, k.id).not.toContain("—");
        expect(t, k.id).not.toMatch(LINK);
        expect(t, k.id).not.toMatch(ZAB);
      }
    }
  });

  it("заглавието е 2–6 поредни думи от цитата; клипът съществува", () => {
    for (const k of OTZIVI_KARTI) {
      expect(dumiOt(k.tekst), k.id).toContain(dumiOt(k.zaglavie));
      const dumi = k.zaglavie.split(/\s+/).length;
      expect(dumi >= 2 && dumi <= 6, k.id).toBe(true);
      if (k.video !== null) expect(SRESHTI_VSICHKI.some((x) => x.id === k.video), k.id).toBe(true);
    }
  });
});

const karta = (id: string, p: Partial<OtzivKarta> = {}): OtzivKarta => ({ ...OTZIVI_KARTI[0], id, ...p });

describe("цитат-картите · логиката", () => {
  it("филтърът: възражение, услуга, вид и думи; най-силните отгоре", () => {
    const k = [
      karta("a", { vazrazhenie: "skapo", usluga: "crm", vid: "klient", sila: 7, tekst: "Пускам Поръчките за минута" }),
      karta("b", { vazrazhenie: "skapo", usluga: "video", vid: "reakcia", sila: 9, tekst: "Супер е" }),
      karta("c", { vazrazhenie: "nyama", usluga: "crm", vid: "akademia", sila: 8, tekst: "Научих го", bransh: "хотел" }),
    ];
    const id = (f: Parameters<typeof filtriraiKarti>[1]) => filtriraiKarti(k, f).map((x) => x.id);
    expect(id({})).toEqual(["b", "c", "a"]);
    expect(id({ vazrazhenie: "skapo" })).toEqual(["b", "a"]);
    expect(id({ usluga: "crm" })).toEqual(["c", "a"]);
    expect(id({ vid: "reakcii" })).toEqual(["b"]);
    expect(id({ vid: "klienti" })).toEqual(["c", "a"]);
    expect(id({ tarsi: "поръчки  МИНУТА" })).toEqual(["a"]);
    expect(id({ tarsi: "хотел" })).toEqual(["c"]);
    expect(id({ tarsi: "хотел минута" })).toEqual([]);
  });

  it("Топ 10: по сила, до 2 на един бранш и вид, най-много 10", () => {
    const ednakvi = [5, 9, 7].map((sila) => karta(`e${sila}`, { sila, bransh: "имоти" }));
    expect(topKarti(ednakvi).map((k) => k.id)).toEqual(["e9", "e7"]);
    const mnogo = BRANSHOVE.map((bransh, i) => karta(`m${i}`, { bransh }));
    expect(topKarti(mnogo)).toHaveLength(10);
  });

  it("броячът показва само това, за което има карта", () => {
    expect(broyach(VAZRAZHENIA, ["shte_pomislya", "skapo", "skapo"])).toEqual([
      { kluch: "skapo", ime: "Скъпо е", broi: 2 },
      { kluch: "shte_pomislya", ime: "Ще помисля", broi: 1 },
    ]);
  });

  it("за копиране: кой говори, цитатът, подписът; с клип и голият линк на отделен ред", () => {
    const bez = karta("x", { kontekst: "Клиент с магазин.", tekst: "Много по-бързо е.", video: null });
    expect(tekstZaKopirane(bez)).toBe("Клиент с магазин.\n„Много по-бързо е.“\n🌐 promarketing.pw");
    expect(tekstZaKopirane({ ...bez, video: "stroitel-00-otziv" })).toBe(
      "Клиент с магазин.\n„Много по-бързо е.“\n\nhttps://promarketing.pw/otzivi/sreshti/stroitel-00-otziv\n🌐 promarketing.pw",
    );
    // Въпрос към лийда няма: нито в реда „кой говори“, нито накрая. „?“ вътре в дословния цитат е на човека и остава.
    for (const k of OTZIVI_KARTI) {
      expect(k.kontekst).not.toMatch(/\?/);
      expect(tekstZaKopirane(k)).not.toMatch(/да се чуем/i);
      expect(tekstZaKopirane(k)).toMatch(/\n🌐 promarketing\.pw$/);
    }
  });
});
