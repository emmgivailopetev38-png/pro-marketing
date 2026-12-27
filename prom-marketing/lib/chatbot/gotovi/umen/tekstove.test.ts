import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SAIT_TEL_DISPLAY } from "@/lib/site/kontakt";
import { BAZA } from "../baza";
import { K_KOE_E_ZA_MEN } from "./kluchove";
import { PO_CHAS, TEKSTOVE } from "./tekstove";
import { NAI_DALAG_ETIKET, proveriButon, proveriEtiket, proveriTekst } from "./zakoni";

const KLUCHOVE = new Set(BAZA.namereniya.map((n) => n.kluch));
const T = TEKSTOVE;

describe("текстовете на слоевете", () => {
  it.each([
    ["utochniNyakolko", T.utochniNyakolko],
    ["povtor", T.povtor],
    ["popravka", T.popravka],
    ["drugo", T.drugo.otgovor],
    ["tarsene", T.tarsene],
    ["kontakt в работно време", PO_CHAS.kontakt.v],
    ["kontakt извън него", PO_CHAS.kontakt.izvan],
  ])("%s минава законите", (_, tekst) => expect(proveriTekst(tekst)).toEqual([]));

  it("уточняването не е въпрос с отговор „да“ или „не“", () => {
    expect(T.utochniNyakolko).not.toMatch(/^(Да не|Това ли|Нали)|\sли[\s?]|нали\?/iu);
  });

  it("надписите и бутоните минават", () => {
    for (const x of [T.drugoButon, T.kamVaprosite, T.udobnoVreme, T.kanal]) expect(proveriEtiket(x)).toEqual([]);
    expect(T.drugoButon.length).toBeLessThanOrEqual(NAI_DALAG_ETIKET);
    for (const b of [T.vodachButon, ...T.drugo.butoni]) expect(proveriButon(b, KLUCHOVE)).toEqual([]);
    expect(T.drugo.butoni).toHaveLength(4);
    expect(T.vodachButon).toEqual({ tekst: "Кое е за мен?", kam: K_KOE_E_ZA_MEN });
  });

  it("водачът замества „Какво правите?“ в поздрава и „Колко струва?“ в „не разбрах“", () => {
    expect(BAZA.pozdrav.butoni[T.vodachVhod.pozdrav].kam).toBe("uslugi");
    expect(BAZA.nerazbran.butoni[T.vodachVhod.nerazbran].kam).toBe("ceni");
  });

  it("само „kontakt“ има варианти по час, с часовете и телефона от константата", () => {
    expect(Object.keys(PO_CHAS)).toEqual(["kontakt"]);
    for (const x of [PO_CHAS.kontakt.v, PO_CHAS.kontakt.izvan]) {
      expect(x).toContain("9:00 до 19:00");
      expect(x).toContain(SAIT_TEL_DISPLAY);
      expect(x).toContain("Пловдив");
    }
    expect(readFileSync(path.join(__dirname, "tekstove.ts"), "utf8")).not.toMatch(/0877|399 ?963/);
  });
});
