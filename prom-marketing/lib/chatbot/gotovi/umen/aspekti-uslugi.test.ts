import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CRM, KAZUSI, ORGANICHNI, REKLAMI, bgChislo } from "@/lib/site/rezultati";
import type { Aspekt } from "../tipove";
import { BAZA } from "../baza";
import { ASPEKTI_USLUGI } from "./aspekti-uslugi";
import { aspektKluch, eKluch2, otAspektKluch } from "./kluchove";
import { ASPEKTI_SPISAK } from "./temi";
import { proveriButon, proveriTekst } from "./zakoni";

const KOREN = path.resolve(__dirname, "../../../..");
/** Услугата, назована в първото изречение. */
const IMENA: Record<string, RegExp> = {
  "glasov-agent": /гласови(я|ят) агент|гласов агент/iu,
  "chat-agent": /чатбот/iu,
  "ai-agenti": /AI агент/u,
  crm: /CRM/u,
  reklami: /реклам/iu,
  sadarzhanie: /видеа/iu,
  avtomatizacii: /автоматизаци/iu,
  kibersigurnost: /киберсигурност/iu,
  sait: /сайт/iu,
  kameri: /камери|касата/iu,
  softuer: /софтуер/iu,
};
const KLETKI = Object.entries(ASPEKTI_USLUGI).flatMap(([tema, red]) =>
  Object.entries(red).map(([a, k]) => ({ tema, a: a as Aspekt, kluch: aspektKluch(tema, a as Aspekt), k })),
);
const KLUCHOVE = new Set(BAZA.namereniya.map((n) => n.kluch));
const tekst = (kluch: string) => KLETKI.find((x) => x.kluch === kluch)?.k.otgovor ?? "";
const parvo = (t: string) => t.split(/(?<=[.!?])\s/)[0];

describe("клетките за услугите", () => {
  it("11 услуги от базата, поне 40 клетки, само познати аспекти", () => {
    expect(Object.keys(ASPEKTI_USLUGI).sort()).toEqual(Object.keys(IMENA).sort());
    for (const t of Object.keys(ASPEKTI_USLUGI)) expect(KLUCHOVE.has(t), t).toBe(true);
    expect(KLETKI.length).toBeGreaterThanOrEqual(40);
    for (const { a, kluch } of KLETKI) {
      expect(ASPEKTI_SPISAK).toContain(a);
      expect(eKluch2(kluch), kluch).toBe(true);
    }
  });

  it("всеки текст минава законите", () => {
    expect(KLETKI.flatMap(({ kluch, k }) => proveriTekst(k.otgovor, { kluch }).map((g) => `${kluch}: ${g}`))).toEqual([]);
  });

  it("първото изречение назовава услугата", () => {
    expect(KLETKI.filter(({ tema, k }) => !IMENA[tema].test(parvo(k.otgovor))).map((x) => x.kluch)).toEqual([]);
  });

  it("няма два еднакви текста и никоя клетка не повтаря общия отговор на темата", () => {
    expect(new Set(KLETKI.map((x) => x.k.otgovor)).size).toBe(KLETKI.length);
    const obshti = new Set(BAZA.namereniya.map((n) => n.otgovor));
    expect(KLETKI.filter((x) => obshti.has(x.k.otgovor))).toEqual([]);
  });

  it("бутоните: 2 до 4, един главен, живи ключове, адреси и клетки, никой към себе си", () => {
    for (const { kluch, k } of KLETKI) {
      const b = k.butoni ?? [];
      expect(b.length, kluch).toBeGreaterThanOrEqual(2);
      expect(b.length, kluch).toBeLessThanOrEqual(4);
      expect(b.filter((x) => x.glaven).length, kluch).toBe(1);
      expect(new Set(b.map((x) => x.tekst)).size, kluch).toBe(b.length);
      expect(b.flatMap((x) => proveriButon(x, KLUCHOVE)), kluch).toEqual([]);
      for (const x of b) {
        expect(x.kam, kluch).not.toBe(kluch);
        const kletka = x.kam ? otAspektKluch(x.kam) : null;
        if (kletka) expect(ASPEKTI_USLUGI[kletka.tema]?.[kletka.aspekt], `${kluch} → ${x.kam}`).toBeDefined();
        if (x.deistvie?.vid !== "vrazka") continue;
        const put = x.deistvie.adres.split("#")[0].split("/").filter(Boolean);
        const ima =
          existsSync(path.join(KOREN, "app", ...put, "page.tsx")) ||
          (put[0] === "rakovodstva" && existsSync(path.join(KOREN, "lib/seo/rakovodstva", `${put[1]}.ts`))) ||
          (put[0] === "video" && readFileSync(path.join(KOREN, "lib/seo/filmi.ts"), "utf8").includes(`"${put[1]}"`));
        expect(ima, `${kluch} → ${x.deistvie.adres}`).toBe(true);
      }
    }
  });

  it("всяка клетка има източник и редът съществува", () => {
    const redove = readFileSync(path.join(__dirname, "aspekti-uslugi.ts"), "utf8").split("\n");
    const kletki = redove.flatMap((r, i) => (/^ {2}("[a-z-]+"|[a-z]+): kl\(/.test(r) ? [i] : []));
    expect(kletki.length).toBe(KLETKI.length);
    for (const i of kletki) {
      const m = /^ {2}\/\/ източник: (.+)$/.exec(redove[i - 1]);
      expect(m, redove[i].slice(0, 60)).not.toBeNull();
      let fayl = "";
      for (const chast of (m?.[1] ?? "").split(", ")) {
        const [f, red] = [chast.slice(0, chast.lastIndexOf(":")), Number(chast.slice(chast.lastIndexOf(":") + 1))];
        fayl = f || fayl;
        const vsichki = readFileSync(path.join(KOREN, fayl), "utf8").split("\n");
        expect(vsichki[red - 1]?.trim(), chast).toBeTruthy();
      }
    }
  });

  it("сроковете са тези от сайта", () => {
    expect(tekst("crm:srok")).toContain("6 до 10 седмици");
    expect(tekst("glasov-agent:srok")).toContain("2 до 4 седмици");
    expect(tekst("chat-agent:srok")).toContain("7 до 10 дни");
    expect(tekst("chat-agent:srok")).toContain("3 до 5 седмици");
    expect(tekst("avtomatizacii:srok")).toContain("2 до 4 седмици");
    // за тях на сайта няма срок: клетката не измисля число
    for (const t of ["reklami", "sait", "kameri", "kibersigurnost"]) expect(proveriTekst(tekst(`${t}:srok`)), t).toEqual([]);
  });

  it("числата идват от rezultati.ts, а казаното от клиент е казано като негово", () => {
    expect(tekst("glasov-agent:primer")).toContain(String(CRM.avtoObazhdania));
    expect(tekst("reklami:primer")).toContain(bgChislo(REKLAMI.zapitvania));
    expect(tekst("sadarzhanie:primer")).toContain(bgChislo(ORGANICHNI.obshto));
    const ot = (id: string) => KAZUSI.find((k) => k.id === id)?.rezultati[0];
    expect(ot("stroitel")).toMatchObject({ chislo: "50–60", tekst: "запитвания на месец (беше 3–4)", ot: "klient" });
    expect(tekst("reklami:primer")).toMatch(/по негови думи.*от 3 или 4 запитвания на месец на 50 до 60/u);
    expect(ot("krediten")).toMatchObject({ chislo: "< 2 мин", ot: "klient" });
    expect(tekst("crm:primer")).toMatch(/По негови думи.*под 2 минути/u);
  });
});
