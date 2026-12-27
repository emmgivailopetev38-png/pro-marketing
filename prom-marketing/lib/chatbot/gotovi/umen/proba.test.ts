// @vitest-environment node
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { KLUCH_KONTAKT, KLUCH_NERAZBRAN, NACHALO, type Rezultat, type Sastoyanie } from "../tipove";
import { sastoyanieSchema } from "../zapis";
import { umen } from "./index";
import razgovori from "./proba-razgovori.json";
import { bezSloeve, zaYadroto } from "./sastoyanie";
import { proveriButon, proveriTekst } from "./zakoni";

/* Пробата с истински разговори: 90 от одита на стария чат (266 съобщения) и 40 нови. Пази само твърдото;
   дали отговорът е добър, е прочетено на ръка. Със CHAT_PROBA=<папка> записва отговорите за четене. */

interface Razgovor {
  no: number;
  grupa: number;
  redove: string[];
}
interface Hod {
  tekst: string;
  predi: Sastoyanie;
  yadro: Rezultat;
  pokazano: Rezultat;
}

const KLUCHOVE = new Set([...umen.kluchove, KLUCH_NERAZBRAN]);
const SLOENI = ["tema", "temaNa", "temaOt", "aspekt", "drugi", "pak", "otp", "vodach"];

/** Минава разговора както прозорецът: състоянието пътува през JSON. */
function govori({ redove }: Razgovor): Hod[] {
  let s: Sastoyanie = NACHALO;
  return redove.map((tekst) => {
    const predi = s;
    const o = umen.reshi({ tekst }, predi);
    s = JSON.parse(JSON.stringify(o.pokazano.sastoyanie)) as Sastoyanie;
    return { tekst, predi, ...o };
  });
}

const minati = [...razgovori.dnes, ...razgovori.novi].map((r) => ({ ...r, hodove: govori(r) }));
const vsichki = minati.flatMap((r) => r.hodove.map((h, i) => ({ ...h, kade: `${r.no}.${i + 1} „${h.tekst.slice(0, 60)}“` })));
const nerazbrani = (ot: number, doo: number): number =>
  minati.filter((r) => r.no >= ot && r.no <= doo).flatMap((r) => r.hodove).filter((h) => h.pokazano.namerenie === KLUCH_NERAZBRAN).length;

/** Каквото вижда човекът, без добавките за дневника. */
const vizhda = ({ pat: _p, kand: _k, zaFormata: _z, sastoyanie, ...r }: Rezultat) => ({ ...r, sastoyanie: zaYadroto(sastoyanie) });

describe("пробата с истински разговори", () => {
  it("е цялата: 90 разговора с 266 съобщения и 40 нови", () => {
    expect(razgovori.dnes).toHaveLength(90);
    expect(razgovori.dnes.flatMap((r) => r.redove)).toHaveLength(266);
    expect(razgovori.novi).toHaveLength(40);
  });

  it("нито един отговор и бутон не нарушава законите за текста", () => {
    for (const { pokazano: p, kade } of vsichki) {
      const kluch = p.namerenie.split(/[+:]/).includes("garancia") ? "garancia" : p.namerenie;
      expect([...proveriTekst(p.tekst, { kluch }), ...p.butoni.flatMap((b) => proveriButon(b, KLUCHOVE))], kade).toEqual([]);
    }
  });

  it("всяко състояние минава през сървъра без загуба", () => {
    for (const { pokazano, kade } of vsichki) expect(sastoyanieSchema.parse(pokazano.sastoyanie), kade).toStrictEqual(pokazano.sastoyanie);
  });

  it("законът: отказът, контактът и „тихо“ са дословно ядрото, след отказ нищо не се помни", () => {
    for (const { tekst, predi, yadro, pokazano, kade } of vsichki) {
      expect(yadro, kade).toEqual(umen.yadroZa({ tekst }, predi));
      expect([pokazano.spri, pokazano.bezForma], kade).toEqual([yadro.spri, yadro.bezForma]);
      if (yadro.namerenie === KLUCH_KONTAKT || yadro.spri || yadro.bezForma) expect(vizhda(pokazano), kade).toEqual(yadro);
      if (yadro.spri || yadro.bezForma) {
        for (const pole of SLOENI) expect(pokazano.sastoyanie, kade).not.toHaveProperty(pole);
        expect(pokazano.zaFormata, kade).toBeUndefined();
      }
      const tiho = umen.reshi({ tekst }, predi, { tiho: true }).pokazano;
      expect(tiho.pat, kade).toBe("tiho");
      expect(vizhda(tiho), kade).toEqual(yadro);
      expect(tiho.sastoyanie, kade).toStrictEqual(bezSloeve(tiho.sastoyanie));
    }
  });

  it("„не разбрах“ е под 25 от 266 (в стария чат бяха 89)", () => {
    expect(nerazbrani(1, 90)).toBeLessThan(25);
  });
});

const papka = process.env.CHAT_PROBA;
it.runIf(papka && existsSync(papka))("записва отговорите за четене", () => {
  const redove = minati.map(({ no, grupa, hodove }) => ({
    no,
    grupa,
    saobshteniya: hodove.map(({ tekst, yadro, pokazano: p }) => ({
      tekst,
      pat: p.pat,
      kluch: p.namerenie,
      yadro: yadro.namerenie,
      tochki: p.tochki,
      kand: p.kand,
      otgovor: p.tekst,
      butoni: p.butoni.map((b) => (b.deistvie?.vid === "vrazka" ? `${b.tekst} (${b.deistvie.adres})` : b.tekst)),
      deistvie: p.deistvie,
      zaFormata: p.zaFormata,
      sastoyanie: p.sastoyanie,
    })),
  }));
  writeFileSync(path.join(papka!, "proba-sled.json"), `${JSON.stringify(redove, null, 1)}\n`);
});
