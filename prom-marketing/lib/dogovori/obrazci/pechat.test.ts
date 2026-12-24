// @vitest-environment node
/**
 * Проверява всеки образец с всеки допустим клиент и печата текста във файл за четене:
 *   OBRAZEC=sistema npx vitest run lib/dogovori/obrazci/pechat.test.ts
 * Без OBRAZEC — всичките. Папката се сменя с DOGOVOR_TEKST_DIR.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { sglobiDogovor } from "../podgotovka-rules";
import { proveriObrazec } from "../proverka-rules";
import { chuzhdZnak, pochisti } from "../schema";
import { kanonichenTekst } from "../sglobi-rules";
import type { Danni, GotovDogovor, Obrazec } from "../tipove";
import { OBRAZCI } from "./index";
import { PRIMEREN_KONTEKST, primerDanni } from "./primer";

const RABOTNA = "/private/tmp/claude-501/s/927991633793/scratchpad";
const PAPKA = process.env.DOGOVOR_TEKST_DIR || path.join(existsSync(RABOTNA) ? RABOTNA : tmpdir(), "dogovori-tekst");
const samo = process.env.OBRAZEC;
if (samo && !Object.hasOwn(OBRAZCI, samo)) throw new Error(`Няма образец „${samo}“. Има: ${Object.keys(OBRAZCI).join(", ")}`);

/** Всеки избор и всяко „да/не“, сменени едно по едно: така се хваща препратка към отпаднал член. */
function varianti(o: Obrazec, klient: string): Danni[] {
  const r: Danni[] = [{}];
  for (const p of o.poleta) {
    if (p.klyuch === "klient_vid") continue;
    // извън ЕС се плаща само предварително: другите схеми формата ги спира
    const samoPredi = klient === "firma_izvan_es" && p.klyuch === "shema_plashtane";
    if (p.tip === "izbor") for (const x of p.izbor ?? []) if (!samoPredi || x.v === "predvaritelno") r.push({ [p.klyuch]: x.v });
    if (p.tip === "da_ne") r.push({ [p.klyuch]: true }, { [p.klyuch]: false });
    if (!p.zadalzhitelno && p.tip === "pari") r.push({ [p.klyuch]: p.min ?? 1 });
    if (!p.zadalzhitelno && (p.tip === "tekst" || p.tip === "dalag_tekst")) r.push({ [p.klyuch]: "Примерен текст" });
  }
  return r;
}
/** Съчетания, които се четат отделно. */
const OSHTE: Partial<Record<Obrazec["vid"], Record<string, Danni>>> = {
  akademia_fl: {
    vnoski: { nachin_plashtane: "vnoski", broi_vnoski: 3 },
    "vnoski-depozit": { nachin_plashtane: "vnoski", broi_vnoski: 3, depozit: 200 },
    "kredit-depozit": { nachin_plashtane: "kredit", depozit: 200 },
  },
  sistema: { "hosting-poddrazhka": { hosting: "nash", poddrazhka: true, modul_crm: true } },
  mesechni: { agent: { usluga_agent: true, usluga_marketing: false, usluga_poddrazhka: false } },
};
/** Нормален ли е сглобеният текст: няма остатъци от шаблона, нито знак, който PDF-ът не може да покаже. */
function proveriTekst(g: GotovDogovor): string {
  const t = kanonichenTekst(g);
  expect(t).not.toMatch(/\{\{|\}\}|undefined|\bnull\b|NaN|\[object/);
  expect(chuzhdZnak(t)).toBeNull();
  return t;
}

for (const o of Object.values(OBRAZCI).filter((x) => !samo || x.vid === samo)) {
  describe(`образец ${o.vid}`, () => {
    it("ключовете, условията и таблиците са познати", () => {
      expect(proveriObrazec(o)).toEqual([]);
    });

    for (const klient of o.klienti) {
      it(`сглобява се за ${klient}`, () => {
        for (const v of varianti(o, klient)) {
          const d = primerDanni(o, klient, v);
          const { danni, greshki } = pochisti(o, d);
          expect(greshki, JSON.stringify(v)).toEqual({});
          const g = sglobiDogovor(o, danni, PRIMEREN_KONTEKST);
          const t = proveriTekst(g);
          expect(t).not.toContain("………");
          expect(proveriTekst(JSON.parse(JSON.stringify(g)))).toBe(t);
          proveriTekst(sglobiDogovor(o, danni, { ...PRIMEREN_KONTEKST, targovec: null }));
          if (Object.keys(v).length === 0) {
            mkdirSync(PAPKA, { recursive: true });
            writeFileSync(path.join(PAPKA, `${o.vid}-${klient}.txt`), t);
          }
        }
      });
    }

    for (const [ime, v] of Object.entries(OSHTE[o.vid] ?? {}))
      it(`разпечатка: ${ime}`, () => {
        const { danni, greshki } = pochisti(o, primerDanni(o, o.klienti[0], v));
        expect(greshki).toEqual({});
        mkdirSync(PAPKA, { recursive: true });
        writeFileSync(path.join(PAPKA, `${o.vid}-${ime}.txt`), proveriTekst(sglobiDogovor(o, danni, PRIMEREN_KONTEKST)));
      });

    it("излиза и като празна бланка", () => {
      for (const klient of o.klienti) {
        const t = proveriTekst(sglobiDogovor(o, { poleta: { klient_vid: klient }, spisaci: {} }, { blanka: true }));
        expect(t).toContain("………");
        if (klient === o.klienti[0]) {
          mkdirSync(PAPKA, { recursive: true });
          writeFileSync(path.join(PAPKA, `${o.vid}-blanka.txt`), t);
          console.info(`Текстовете за четене: ${PAPKA}/${o.vid}-*.txt`);
        }
      }
    });
  });
}
