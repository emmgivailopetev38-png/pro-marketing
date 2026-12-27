// @vitest-environment node
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BAZA } from "./baza";
import { sasDopalneniya } from "./baza-dop";
import { DOP_BRANSHOVE2, PROVERKA_BRANSHOVE2 } from "./baza-branshove2";
import { napraviDvigatel } from "./dvigatel";
import { SIGURNO } from "./razpoznai";
import { stariTablici, zaetoOt } from "./stari-tablici";
import { proveriButon, proveriEtiket, proveriTekst } from "./umen/zakoni";

const NOVI = [...(DOP_BRANSHOVE2.vaprosi ?? []), ...(DOP_BRANSHOVE2.branshove ?? []), ...(DOP_BRANSHOVE2.temi ?? [])];
// базата, както е без този файл: П14 внесе новите и в нея
const STARI = BAZA.namereniya.filter((n) => !NOVI.includes(n));
const VSICHKI = sasDopalneniya(STARI, DOP_BRANSHOVE2);
const KLUCHOVE = new Set(VSICHKI.map((n) => n.kluch));
const chat = napraviDvigatel({ ...BAZA, namereniya: VSICHKI });
const star = napraviDvigatel({ ...BAZA, namereniya: STARI });
const T = stariTablici();
const otg = (tekst: string) => chat.otgovori({ tekst }).namerenie;

describe("строеж", () => {
  it("ключовете са точно тези и не повтарят стар", () => {
    expect(NOVI.map((n) => n.kluch)).toEqual(["b2b", "influencer", "reciklirane", "ohrana", "obshtina", "pozharoizvestyavane", "dokumenti", "obuchenie-az"]);
    expect(KLUCHOVE.size).toBe(VSICHKI.length);
  });

  it.each(NOVI.map((n) => [n.kluch, n] as const))("%s: текст, етикет и бутони по законите", (kluch, n) => {
    expect(proveriTekst(n.otgovor)).toEqual([]);
    expect(proveriEtiket(n.etiket)).toEqual([]);
    expect(n.butoni.flatMap((b) => proveriButon(b, KLUCHOVE))).toEqual([]);
    expect(n.butoni.length).toBeGreaterThanOrEqual(2);
    expect(n.butoni.length).toBeLessThanOrEqual(4);
    expect(n.butoni.filter((b) => b.glaven).length).toBeLessThanOrEqual(1);
    expect(n.butoni.map((b) => b.kam)).not.toContain(kluch);
    expect(n.bransh ?? n.spri ?? n.bezForma).toBeUndefined();
    expect(n.tezhest).toBe(1);
  });

  it("страниците под бутоните съществуват", () => {
    for (const b of NOVI.flatMap((n) => n.butoni)) {
      if (b.deistvie?.vid !== "vrazka") continue;
      const put = b.deistvie.adres.split("#")[0].slice(1);
      const slug = put.split("/")[1];
      const fayl = put.startsWith("rakovodstva/") ? `lib/seo/rakovodstva/${slug}.ts` : path.join("app", put, "page.tsx");
      expect(existsSync(path.join(process.cwd(), fayl)), b.deistvie.adres).toBe(true);
    }
  });
});

describe("разпознаване", () => {
  it("всяко намерение има поне 3 изречения, които бяха свободни", () => {
    const zaeti = zaetoOt(PROVERKA_BRANSHOVE2.po.map(([t]) => t), star.podgotveni);
    // свободно: без сигурен победител и без друг собственик в старите таблици
    expect(zaeti.filter((z) => z.tochki >= SIGURNO || z.vTablica !== null)).toEqual([]);
    for (const n of NOVI) expect(PROVERKA_BRANSHOVE2.po.filter(([, k]) => k === n.kluch).length, n.kluch).toBeGreaterThanOrEqual(3);
  });

  it.each(PROVERKA_BRANSHOVE2.po)("„%s“ → %s", (tekst, k) => expect(otg(tekst)).toBe(k));
  it.each(PROVERKA_BRANSHOVE2.proverka)("„%s“ → %s", (tekst, k) => expect([k].flat()).toContain(otg(tekst)));
  it.each(PROVERKA_BRANSHOVE2.neE)("„%s“ не е %s", (tekst, k) => expect(otg(tekst)).not.toBe(k));
});

describe("старите изречения", () => {
  it("всички си остават при собственика", () => {
    expect(T.ochakvano.filter(([t, k]) => !k.includes(otg(t))).map(([t, k]) => `${t}: ${k} → ${otg(t)}`)).toEqual([]);
    expect(T.neE.filter(([t, k]) => otg(t) === k)).toEqual([]);
    expect(T.vsePak.filter(([t, k]) => otg(t) !== k)).toEqual([]);
  }, 60_000);

  it("нито едно не пипа бранша за записването", () => {
    expect(NOVI.filter((n) => !n.bezBransh)).toEqual([]);
  });
});
