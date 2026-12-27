// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FIRMA_DANNI } from "@/lib/firma/danni";
import { BAZA } from "./baza";
import { sasDopalneniya } from "./baza-dop";
import { DOP_PRAKTICHNI, PROVERKA_PRAKTICHNI } from "./baza-praktichni";
import { napraviDvigatel } from "./dvigatel";
import { SIGURNO } from "./razpoznai";
import { stariTablici, zaetoOt } from "./stari-tablici";
import { proveriButon, proveriEtiket, proveriTekst } from "./umen/zakoni";

const NOVI = [...(DOP_PRAKTICHNI.vaprosi ?? []), ...(DOP_PRAKTICHNI.branshove ?? []), ...(DOP_PRAKTICHNI.temi ?? [])];
// базата, както е без този файл: П14 внесе новите и в нея
const STARI = BAZA.namereniya.filter((n) => !NOVI.includes(n));
const VSICHKI = sasDopalneniya(STARI, DOP_PRAKTICHNI);
const KLUCHOVE = new Set(VSICHKI.map((n) => n.kluch));
const chat = napraviDvigatel({ ...BAZA, namereniya: VSICHKI });
const star = napraviDvigatel({ ...BAZA, namereniya: STARI });
const T = stariTablici();
const otg = (tekst: string) => chat.otgovori({ tekst }).namerenie;

describe("строеж", () => {
  it("ключовете са точно тези и не повтарят стар", () => {
    expect(NOVI.map((n) => n.kluch)).toEqual(["dds-faktura", "koi-raboti", "kakvo-e-nuzhno", "kod-prava", "ai-act", "kak-raboti", "odit", "kalkulator", "koe-e-za-men"]);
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
    expect(n.tezhest).toBe(2);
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
    const zaeti = zaetoOt(PROVERKA_PRAKTICHNI.po.map(([t]) => t), star.podgotveni);
    // свободно: без сигурен победител и без друг собственик в старите таблици
    expect(zaeti.filter((z) => z.tochki >= SIGURNO || z.vTablica !== null)).toEqual([]);
    for (const n of NOVI) expect(PROVERKA_PRAKTICHNI.po.filter(([, k]) => k === n.kluch).length, n.kluch).toBeGreaterThanOrEqual(3);
  });

  it.each(PROVERKA_PRAKTICHNI.po)("„%s“ → %s", (tekst, k) => expect(otg(tekst)).toBe(k));
  it.each(PROVERKA_PRAKTICHNI.proverka)("„%s“ → %s", (tekst, k) => expect([k].flat()).toContain(otg(tekst)));
  it.each(PROVERKA_PRAKTICHNI.neE)("„%s“ не е %s", (tekst, k) => expect(otg(tekst)).not.toBe(k));
});

describe("старите изречения", () => {
  it("всички си остават при собственика", () => {
    expect(T.ochakvano.filter(([t, k]) => !k.includes(otg(t))).map(([t, k]) => `${t}: ${k} → ${otg(t)}`)).toEqual([]);
    expect(T.neE.filter(([t, k]) => otg(t) === k)).toEqual([]);
    expect(T.vsePak.filter(([t, k]) => otg(t) !== k)).toEqual([]);
  }, 60_000);

  it("процентът в отговора за калкулатора е този от самия калкулатор", () => {
    const kod = readFileSync(path.join(process.cwd(), "components/landing/v2/RoiCalculatorV2.tsx"), "utf8");
    const dyal = Number(/AUTOMATION_RATE = ([\d.]+)/.exec(kod)?.[1]);
    expect(NOVI.find((n) => n.kluch === "kalkulator")?.otgovor).toContain(`${Math.round(dyal * 100)} %`);
  });

  it("номерът по ДДС е този от фирмените данни", () => {
    expect(NOVI.find((n) => n.kluch === "dds-faktura")?.otgovor).toContain(FIRMA_DANNI.dds);
  });
});
