import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BAZA } from "./baza";
import { sasDopalneniya } from "./baza-dop";
import { DOP_VAZRAZHENIYA, PROVERKA_VAZRAZHENIYA as P } from "./baza-vazrazheniya";
import { napraviDvigatel } from "./dvigatel";
import { podgotvi, SIGURNO } from "./razpoznai";
import { stariTablici, zaetoOt } from "./stari-tablici";
import { KLUCH_NERAZBRAN, NACHALO } from "./tipove";
import { proveriButon, proveriEtiket, proveriTekst } from "./umen/zakoni";

const NOVI = DOP_VAZRAZHENIYA.vaprosi ?? [];
const KLUCHOVE = NOVI.map((n) => n.kluch);
// базата, както е без този файл: П14 ще внесе новите и в нея
const STARI = BAZA.namereniya.filter((n) => !KLUCHOVE.includes(n.kluch));
const NAMERENIYA = sasDopalneniya(STARI, DOP_VAZRAZHENIYA);
const chat = napraviDvigatel({ ...BAZA, namereniya: NAMERENIYA });
const pita = (tekst: string): string => chat.otgovori({ tekst }, NACHALO).namerenie;
const izrecheniya = (k: string): string[] => P.po.filter(([, x]) => x === k).map(([t]) => t);

describe("текстовете на възраженията", () => {
  const vsichki = new Set(NAMERENIYA.map((n) => n.kluch));

  it("ключовете са нови и без повторения", () => {
    expect(NOVI.length).toBe(10);
    expect(new Set(NAMERENIYA.map((n) => n.kluch)).size).toBe(NAMERENIYA.length);
  });

  it.each(NOVI.map((n) => [n.kluch, n] as const))("%s минава законите", (kluch, n) => {
    expect(proveriTekst(n.otgovor, { kluch })).toEqual([]);
    expect(proveriEtiket(n.etiket, { kluch })).toEqual([]);
    expect(n.butoni.flatMap((b) => proveriButon(b, vsichki))).toEqual([]);
    expect(n.butoni.length).toBeGreaterThanOrEqual(2);
    expect(n.butoni.length).toBeLessThanOrEqual(4);
    expect(n.butoni.filter((b) => b.glaven).length).toBeLessThanOrEqual(1);
    expect(n.butoni.some((b) => b.kam === kluch)).toBe(false);
    // има една следваща стъпка: часът е при всички
    expect(n.butoni.some((b) => b.deistvie?.vid === "zapisvane")).toBe(true);
  });

  it("ръководствата, към които сочат, съществуват", () => {
    const adresi = NOVI.flatMap((n) => n.butoni).flatMap((b) => (b.deistvie?.vid === "vrazka" && b.deistvie.adres.startsWith("/rakovodstva/") ? [b.deistvie.adres] : []));
    expect(adresi.length).toBeGreaterThan(0);
    for (const a of adresi) expect(existsSync(path.join(process.cwd(), "lib/seo", `${a}.ts`)), a).toBe(true);
  });

  it("всяко намерение сочи източника си, а файлът съществува", () => {
    const kod = readFileSync(path.join(process.cwd(), "lib/chatbot/gotovi/baza-vazrazheniya.ts"), "utf8");
    const redove = kod.split("\n").filter((l) => l.includes("// източник:"));
    expect(redove).toHaveLength(NOVI.length);
    for (const [, fayl] of redove.join("\n").matchAll(/([\w/.-]+\.tsx?):\d+/g)) expect(existsSync(path.join(process.cwd(), fayl)), fayl).toBe(true);
  });

  it("никое не е отказ, действие или бранш", () => {
    for (const n of NOVI) {
      expect(n.tezhest, n.kluch).toBe(2);
      for (const pole of ["bezForma", "spri", "saglasie", "predKontakt", "bransh", "bezBransh", "deistvie"] as const) expect(n[pole], `${n.kluch}.${pole}`).toBeUndefined();
    }
  });

  it("„скъпо“ не казва число, а „той е безплатен“ не говори за нашата консултация", () => {
    expect(NOVI.find((n) => n.kluch === "skapo")?.otgovor).not.toMatch(/\d/);
    const o = chat.otgovori({ tekst: "ама той е безплатен" }, NACHALO);
    expect(o.namerenie).toBe("chatgpt-sam");
    expect(o.tekst).toContain("ChatGPT");
    expect(o.tekst).not.toMatch(/консултац|безплатн/i);
  });
});

describe("свободните изречения", () => {
  const podgotveni = STARI.map(podgotvi);

  it.each(KLUCHOVE)("%s има поне 3, които днес нямат сигурен отговор и не са в стара таблица", (k) => {
    const svobodni = zaetoOt(izrecheniya(k), podgotveni).filter((z) => (z.pobeditel === null || z.tochki < SIGURNO) && z.vTablica === null);
    expect(svobodni.length, svobodni.map((z) => z.tekst).join(" · ")).toBeGreaterThanOrEqual(3);
  });

  it("никое ново очакване не стои в стара таблица", () => {
    const vsichki = [...P.po, ...P.proverka].map(([t]) => t).concat(P.izvan);
    expect(zaetoOt(vsichki, podgotveni).filter((z) => z.vTablica !== null).map((z) => `${z.tekst} · ${z.vTablica}`)).toEqual([]);
    expect(new Set(vsichki).size).toBe(vsichki.length);
  });
});

describe("новите изречения", () => {
  it.each(P.po)("„%s“ → %s", (t, k) => expect(pita(t)).toBe(k));
  it.each(P.proverka)("„%s“ → %s", (t, k) => expect([k].flat()).toContain(pita(t)));
  it.each(P.neE)("„%s“ не е %s", (t, k) => expect(pita(t)).not.toBe(k));
  it.each(P.izvan)("„%s“ остава без отговор", (t) => expect(pita(t)).toBe(KLUCH_NERAZBRAN));
  it.each(NOVI.map((n) => [n.etiket, n.kluch]))("етикетът „%s“, написан на ръка, води до %s", (t, k) => expect(pita(t)).toBe(k));
});

/* Закон 3: каквото днес се чете като отказ, остава отказ и когато до него стои възражение. */
describe("отказът остава отказ", () => {
  const star = napraviDvigatel({ ...BAZA, namereniya: STARI });
  const OTKAZI = ["otkaz", "iztrii-danni"];
  const PREDI = ["не, ", "не ", "не, благодаря, ", "не благодаря, ", "благодаря, не, ", "не, мерси, ", "не искам, ", "не сега, ", "не, не сега, ", "не ми трябва, ", "отказвам се, ", "спрете, ", "не ме интересува, ", "не ми звънете, ", "ne, blagodarya, "];
  const SLED = [", не искам", ", не благодаря", ", няма нужда", ", друг път", ", не ме търсете", ", спрете да ми пишете", ". Не ми звънете повече"];

  it("нито едно възражение не сваля отказ отпред или отзад", () => {
    const vsichki = P.po.flatMap(([t]) => [...PREDI.map((p) => p + t), ...SLED.map((x) => t + x)]);
    const padnali = vsichki.flatMap((tekst) => {
      const predi = star.otgovori({ tekst }, NACHALO);
      const sega = chat.otgovori({ tekst }, NACHALO);
      const zapazen = !OTKAZI.includes(predi.namerenie) || (sega.namerenie === predi.namerenie && sega.spri === predi.spri && sega.bezForma === predi.bezForma);
      return zapazen ? [] : [`${tekst} · ${predi.namerenie} → ${sega.namerenie}`];
    });
    expect(padnali).toEqual([]);
    expect(vsichki.filter((tekst) => OTKAZI.includes(star.otgovori({ tekst }, NACHALO).namerenie)).length).toBeGreaterThan(400);
    // около 1 500 съобщения през два двигателя
  }, 60_000);
});

/* Пазачът: новите намерения не взимат изречение, което вече си има собственик. */
describe("старите таблици с новите намерения", () => {
  const t = stariTablici();

  it("всяко старо изречение дава старото си очакване", () => {
    expect(t.ochakvano.length).toBeGreaterThan(900);
    expect(t.ochakvano.map(([tekst, k]) => ({ tekst, k, dadeno: pita(tekst) })).filter((x) => !x.k.includes(x.dadeno))).toEqual([]);
  });

  it("„не е“ и „все пак е“ също", () => {
    expect(t.neE.filter(([tekst, k]) => pita(tekst) === k)).toEqual([]);
    expect(t.vsePak.filter(([tekst, k]) => pita(tekst) !== k)).toEqual([]);
  });
});
