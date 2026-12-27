// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BAZA } from "../baza";
import { DEMO_BRANSHOVE } from "@/lib/site/priziv";
import type { Aspekt } from "../tipove";
import { ASPEKTI_BRANSHOVE } from "./aspekti-branshove";
import { ASPEKTI_STAPKI } from "./aspekti-stapki";
import { BOLKI } from "./bolki";
import type { Kletka } from "./kontekst";
import { aspektKluch, bolkaKluch, eKluch2 } from "./kluchove";
import { ASPEKTI_SPISAK } from "./temi";
import { proveriButon, proveriTekst } from "./zakoni";

/* Тук са и общите проверки за клетките на браншовете, стъпките и болките. */

const KOREN = process.cwd();
const KLUCHOVE = new Set(BAZA.namereniya.map((n) => n.kluch));

/** Как трябва да е назована темата в първото изречение. */
const IME: Record<string, RegExp> = {
  salon: /салон/iu, klinika: /клиник/iu, serviz: /сервиз/iu, hotel: /хотел/iu, imoti: /имот/iu, magazin: /магазин/iu,
  advokati: /адвокат/iu, schetovodstvo: /счетоводн/iu, stroitelstvo: /строител/iu, transport: /транспорт/iu, proizvodstvo: /производств/iu,
  zastrahovane: /застраховател/iu,
  demo: /демо/iu, konsultaciya: /консултаци/iu, "testov-period": /тестови/iu, poddrazhka: /поддръжка/iu, obucheniya: /обучение/iu,
  seo: /Google/u, "demo-3d": /3D/u, vaucher: /ваучер/iu,
};

interface Red { kluch: string; tema: string; aspekt?: Aspekt; k: Kletka }
const otAspekti = (a: typeof ASPEKTI_BRANSHOVE): Red[] =>
  Object.entries(a).flatMap(([tema, kletki]) =>
    (Object.entries(kletki) as [Aspekt, Kletka][]).map(([aspekt, k]) => ({ kluch: aspektKluch(tema, aspekt), tema, aspekt, k })));

const BRANSHOVE = otAspekti(ASPEKTI_BRANSHOVE);
const STAPKI = otAspekti(ASPEKTI_STAPKI);
const BOLKITE: Red[] = (Object.keys(BOLKI) as (keyof typeof DEMO_BRANSHOVE)[]).flatMap((b) =>
  Object.entries(BOLKI[b] ?? {}).map(([usluga, k]) => ({ kluch: bolkaKluch(b, usluga), tema: b, k })));
const VSICHKI = [...BRANSHOVE, ...STAPKI, ...BOLKITE];

const parvo = (t: string) => t.split(/[.!?](?:\s|$)/)[0];

/** Адресът съществува в app/ (ръководствата са данни). */
function imaStranica(adres: string): boolean {
  const put = adres.split(/[?#]/)[0];
  if (put === "/") return true;
  const slug = /^\/rakovodstva\/([a-z0-9-]+)$/.exec(put)?.[1];
  if (slug) return existsSync(path.join(KOREN, "lib/seo/rakovodstva", `${slug}.ts`));
  if (/^\/demo\/[a-z]+$/.test(put)) return existsSync(path.join(KOREN, "public", put)) || existsSync(path.join(KOREN, "app", put, "page.tsx"));
  return existsSync(path.join(KOREN, "app", put, "page.tsx"));
}

describe.each(VSICHKI.map((r) => [r.kluch, r] as const))("%s", (kluch, r) => {
  it("текстът минава законите", () => expect(proveriTekst(r.k.otgovor, { kluch })).toEqual([]));
  it("ключът е редовен и темата я има в базата", () => {
    expect(eKluch2(kluch)).toBe(true);
    expect(KLUCHOVE.has(r.tema)).toBe(true);
  });
  it("първото изречение назовава темата", () => expect(parvo(r.k.otgovor)).toMatch(IME[r.tema]));
  it("бутоните водят някъде", () => {
    for (const b of r.k.butoni ?? []) {
      expect(proveriButon(b, KLUCHOVE)).toEqual([]);
      if (b.deistvie?.vid === "vrazka") expect(imaStranica(b.deistvie.adres), b.deistvie.adres).toBe(true);
    }
    const nadpisi = (r.k.butoni ?? []).map((b) => b.tekst);
    expect(new Set(nadpisi).size).toBe(nadpisi.length);
    expect(nadpisi.length).toBeLessThanOrEqual(4);
  });
});

describe("клетките заедно", () => {
  it("няма два еднакви текста", () => expect(new Set(VSICHKI.map((r) => r.k.otgovor)).size).toBe(VSICHKI.length));

  it("темите на браншовете и на стъпките не се застъпват", () =>
    expect(Object.keys(ASPEKTI_BRANSHOVE).filter((t) => t in ASPEKTI_STAPKI)).toEqual([]));

  it("аспектите са от затворения списък", () => {
    for (const r of [...BRANSHOVE, ...STAPKI]) expect(ASPEKTI_SPISAK).toContain(r.aspekt);
  });

  it.each(["aspekti-branshove.ts", "aspekti-stapki.ts", "bolki.ts"])("%s: всяка клетка има източник, който съществува", (f) => {
    const redove = readFileSync(path.join(KOREN, "lib/chatbot/gotovi/umen", f), "utf8").split("\n");
    expect(redove.length).toBeLessThanOrEqual(350);
    const kletki = redove.map((x, i) => ({ x, i })).filter(({ x }) => /^\s{4}\S+: \{/.test(x));
    expect(kletki.length).toBeGreaterThan(15);
    for (const { x, i } of kletki) expect(redove[i - 1], x).toMatch(/^\s+\/\/ източник: \S+:\d+/);
    for (const m of redove.join("\n").matchAll(/((?:lib|app|components)\/[\w./()-]+\.tsx?):(\d+)/g)) {
      const fail = readFileSync(path.join(KOREN, m[1]), "utf8").split("\n");
      expect(fail[Number(m[2]) - 1]?.trim(), m[0]).toBeTruthy();
    }
  });
});

describe("браншовете", () => {
  it("са дванайсетте, с поне 30 клетки", () => {
    expect(Object.keys(ASPEKTI_BRANSHOVE).sort()).toEqual([
      "advokati", "hotel", "imoti", "klinika", "magazin", "proizvodstvo", "salon", "schetovodstvo", "serviz", "stroitelstvo", "transport", "zastrahovane",
    ]);
    expect(BRANSHOVE.length).toBeGreaterThanOrEqual(30);
  });

  // границата по fakti.md §Б: къде не става
  it.each([
    ["salon", /пълен седмици напред/], ["klinika", /насочва към лекар/], ["serviz", /капацитета/], ["hotel", /Посрещането/], ["imoti", /няма да помогне/],
    ["magazin", /няколко поръчки/], ["advokati", /Правен съвет AI не дава/], ["schetovodstvo", /не ти трябва друго/], ["stroitelstvo", /само с препоръки/],
    ["transport", /Под три камиона/], ["proizvodstvo", /планирането остава за човек/], ["zastrahovane", /остава за човек с лиценз/],
  ])("%s: „за кого е“ казва и къде не става", (tema, granica) =>
    expect(ASPEKTI_BRANSHOVE[tema]["za-kogo"]?.otgovor).toMatch(granica));

  it("число има само в срока и където сайтът има резултат", () => {
    // 112 е телефонът за спешни случаи, 3D е името на демото
    const sChislo = BRANSHOVE.filter((r) => r.aspekt !== "srok" && /\d/.test(r.k.otgovor.replace(/3D|\b112\b/g, ""))).map((r) => r.kluch);
    expect(sChislo).toEqual(["stroitelstvo:primer"]);
    expect(ASPEKTI_BRANSHOVE.stroitelstvo.primer?.otgovor).toContain("по неговите думи");
  });

  it("името на производствената фирма не се казва", () => expect(JSON.stringify(ASPEKTI_BRANSHOVE)).not.toMatch(/Екологика/iu));
});
