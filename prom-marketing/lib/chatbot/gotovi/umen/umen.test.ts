// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chat } from "../index";
import { stariTablici } from "../stari-tablici";
import { KLUCH_NERAZBRAN, NACHALO, type Rezultat, type Sastoyanie } from "../tipove";
import { sastoyanieSchema } from "../zapis";
import { segaVSofia } from "./chas";
import { umen } from "./index";
import { otAspektKluch, otBolkaKluch, otDveKluch } from "./kluchove";
import { siTragva } from "./otdrapva";
import { prazniZnaniya } from "./test-znaniya";
import { napraviUmen } from "./umen";
import { proveriButon, proveriTekst } from "./zakoni";
import { ZNANIYA as znaniya } from "./znaniya";

const PROBA = "/private/tmp/claude-501/s/866165933290/scratchpad/chat2/proba-dnes.json";
/** Изреченията от пробата стоят извън хранилището; без тях остават старите таблици. */
const proba: string[] = existsSync(PROBA)
  ? (JSON.parse(readFileSync(PROBA, "utf8")) as { saobshteniya: { tekst: string }[] }[]).flatMap((r) => r.saobshteniya.map((m) => m.tekst))
  : [];
const { ochakvano, izvan, neE } = stariTablici();
const IZRECHENIYA = [...new Set([...ochakvano.map(([t]) => t), ...neE.map((x) => (Array.isArray(x) ? String(x[0]) : String(x))), ...proba])];
const KLUCHOVE = new Set([...umen.kluchove, KLUCH_NERAZBRAN]);

/** Нарушенията на законите за текста. Слоеният отговор се проверява с темата, която има право на думата „гаранция“. */
function narusheniya(r: Rezultat): string[] {
  const kluch = r.namerenie.split(/[+:]/).includes("garancia") ? "garancia" : r.namerenie;
  return [...proveriTekst(r.tekst, { kluch }), ...r.butoni.flatMap((b) => proveriButon(b, KLUCHOVE))];
}

/** Влиза ли намерението на ядрото в слоения ключ: „ceni“ в „demo:cena“, „salon“ в „bolka:salon:chat-agent“. */
function chastOt(kluch: string, yadro: string): boolean {
  return (otDveKluch(kluch) ?? [kluch]).some((k) => {
    const a = otAspektKluch(k);
    const b = otBolkaKluch(k);
    return k === yadro || (a !== null && (a.tema === yadro || znaniya.aspektOt[yadro] === a.aspekt)) || (b !== null && (b.bransh === yadro || b.usluga === yadro));
  });
}

function otklonenie(tekst: string): string | null {
  const { yadro: y, pokazano: p } = umen.reshi({ tekst });
  if (p.namerenie === y.namerenie) return null;
  if ((p.pat === "dve" || p.pat === "aspekt" || p.pat === "bolka") && chastOt(p.namerenie, y.namerenie)) return null;
  if (p.namerenie === "utochni" && (p.kand ?? []).some((k) => k.kluch === y.namerenie)) return null;
  if (y.namerenie === KLUCH_NERAZBRAN && ["zakachka", "tarsene", "blizki"].includes(p.pat ?? "")) return null;
  // „кое е за мен“ отваря водача (obhvat-faza1.md, т. 6), а „не това питах“ е поправка
  if (y.namerenie === "koe-e-za-men" && p.namerenie.startsWith("vodach")) return null;
  if (p.pat === "popravka") return null;
  return `${tekst} → ${p.pat} ${p.namerenie}, ядрото ${y.namerenie}`;
}

describe("слоевете не менят смисъла на ядрото", () => {
  it("върху старите таблици и пробата", () => {
    expect(ochakvano.length).toBeGreaterThan(900);
    expect(IZRECHENIYA.map(otklonenie).filter(Boolean)).toEqual([]);
  }, 60_000);

  it("непознатото от старите таблици остава непознато, шега, търсене или близки", () => {
    for (const t of izvan) expect(["nerazbran", "zakachka", "tarsene", "blizki", "popravka"], t).toContain(umen.reshi({ tekst: t }).pokazano.pat);
  });

  it("плахите получават същото намерение", () => {
    const plahi = ochakvano.map(([t]) => t).filter((t) => {
      const o = umen.obyasni({ tekst: t });
      return o.zakon === null && o.kandidati.length > 0 && !o.kandidati[0].siguren;
    });
    expect(plahi.length).toBeGreaterThanOrEqual(30);
    const sashti = plahi.filter((t) => { const o = umen.reshi({ tekst: t }); return o.pokazano.namerenie === o.yadro.namerenie; });
    expect(plahi.length - sashti.length).toBeLessThanOrEqual(2);
  }, 60_000);

  it("yadro е точно отговорът на ядрото, а слоевете не добавят spri и bezForma", () => {
    for (const tekst of IZRECHENIYA) {
      const o = umen.reshi({ tekst });
      expect(o.yadro, tekst).toEqual(umen.yadroZa({ tekst }));
      expect([o.pokazano.spri, o.pokazano.bezForma], tekst).toEqual([o.yadro.spri, o.yadro.bezForma]);
    }
  }, 60_000);
});

describe("всеки отговор пази законите за текста и състоянието", () => {
  const OT: Sastoyanie[] = [
    NACHALO,
    { ...NACHALO, posledno: "glasov-agent", bransh: "salon", tema: "glasov-agent" },
    { ...NACHALO, posledno: "utochni", drugi: ["reklami", "sait"] },
    { ...NACHALO, posledno: "vodach:salon", vodach: "vodach:salon" },
    { ...NACHALO, posledno: "ceni", aspekt: "cena", pak: 1 },
  ];

  it("с пет начални състояния", () => {
    const losho = new Set<string>();
    for (const [i, tekst] of IZRECHENIYA.entries()) {
      for (const s of i % 3 === 0 ? OT : OT.slice(0, 1)) {
        const r = umen.reshi({ tekst }, s).pokazano;
        for (const g of narusheniya(r)) losho.add(`${r.namerenie}: ${g}`);
        if (r.butoni.length > (r.namerenie === "vodach" ? 8 : 4)) losho.add(`${r.namerenie}: ${r.butoni.length} бутона`);
        if (new Set(r.butoni.map((b) => b.tekst)).size !== r.butoni.length) losho.add(`${tekst}: еднакви бутони`);
        expect(sastoyanieSchema.parse(r.sastoyanie), tekst).toStrictEqual(r.sastoyanie);
      }
    }
    expect([...losho]).toEqual([]);
  }, 120_000);

  it("по всеки показан бутон се стига до отговор", () => {
    const vidyani = new Set<string>();
    const red: { kam: string; s: Sastoyanie }[] = IZRECHENIYA.filter((_, i) => i % 5 === 0).flatMap((tekst) => {
      const r = umen.reshi({ tekst }).pokazano;
      return r.butoni.flatMap((b) => (b.kam ? [{ kam: b.kam, s: r.sastoyanie }] : []));
    });
    while (red.length > 0) {
      const { kam, s } = red.pop()!;
      if (vidyani.has(kam)) continue;
      vidyani.add(kam);
      const r = umen.reshi({ kam }, s).pokazano;
      expect(r.namerenie, kam).not.toBe(KLUCH_NERAZBRAN);
      expect(narusheniya(r), kam).toEqual([]);
      expect(sastoyanieSchema.parse(r.sastoyanie), kam).toStrictEqual(r.sastoyanie);
      for (const b of r.butoni) if (b.kam) red.push({ kam: b.kam, s: r.sastoyanie });
    }
    expect(vidyani.size).toBeGreaterThan(60);
  });
});

describe("тръгва си с думи, които законът не познава", () => {
  const TRAGVA = [
    "никакви обаждания повече", "без обаждания моля", "без повече съобщения", "нямам интерес", "nqmam interes", "не проявявам интерес", "ясно, отказвам", "добре, разбрах, край", "окей, достатъчно",
    "изключете ме от списъка", "отстранете ме от базата", "искам да бъда забравен", "досаждате ми", "тормозите ме", "омръзна ми", "уморих се от вас", "приключихме", "край на разговора",
    "зарежете ме", "мани ме", "откачете се от мен", "ще сигнализирам КЗП", "go away", "enough", "оствете ме", "престнете", "прстанете", "ни ми пишете", "немепишете", "cпpeтe", "забранявам ви да ми звъните",
  ];
  const OT: Sastoyanie[] = [NACHALO, { ...NACHALO, posledno: "vodach", vodach: "vodach" }, { ...NACHALO, posledno: "utochni", drugi: ["ceni", "srok"] }];

  it.each(TRAGVA)("%s", (tekst) => {
    for (const s of OT) {
      const { yadro: y, pokazano: p } = umen.reshi({ tekst }, s);
      expect([p.namerenie, p.tekst, p.butoni]).toEqual([y.namerenie, y.tekst, y.butoni]);
      expect(p.sastoyanie).toEqual({ posledno: y.sastoyanie.posledno, bransh: y.sastoyanie.bransh, nerazbrani: y.sastoyanie.nerazbrani });
    }
  });

  it("обикновените въпроси не са тръгване", () => {
    const greshni = ochakvano.filter(([t, k]) => !k.some((x) => ["otkaz", "iztrii-danni", "obida", KLUCH_NERAZBRAN, "yasno", "dobre"].includes(x)) && siTragva(t)).map(([t]) => t);
    expect(greshni).toEqual([]);
  });
});

describe("бутоните и помощните методи", () => {
  it("„Кое е за мен?“ е в поздрава и под първото неразбрано", () => {
    expect(umen.pozdravZa(null).butoni.map((b) => b.kam)).toContain("koe-e-za-men");
    expect(umen.pozdravZa(null).otgovor).toBe(chat.pozdrav.otgovor);
    const r = umen.reshi({ tekst: "абвгд" }).pokazano;
    expect(r.butoni).toHaveLength(4);
    expect(r.butoni[1].kam).toBe("koe-e-za-men");
    expect(napraviUmen(chat, prazniZnaniya()).pozdravZa(null).butoni).toEqual(chat.pozdrav.butoni);
  });

  it("butoniNa връща бутоните на показания слоен отговор", () => {
    for (const tekst of ["колко струва и за колко време", "колко струва гласовият агент", "имам автосервиз и изпускам обаждания"]) {
      const r = umen.reshi({ tekst }).pokazano;
      expect(umen.butoniNa(r.namerenie, r.sastoyanie), tekst).toEqual(r.butoni);
    }
  });

  it("телефонът според часа, само в текста", () => {
    const sega = (iso: string) => umen.reshi({ tekst: "работно време" }, NACHALO, { sega: segaVSofia(new Date(iso)) }).pokazano;
    const vtornik = sega("2026-12-29T10:00:00Z");
    const nedelya = sega("2026-12-27T10:00:00Z");
    expect([vtornik.tekst, nedelya.tekst]).toEqual([znaniya.poChas.kontakt.v, znaniya.poChas.kontakt.izvan]);
    expect(vtornik.butoni).toEqual(nedelya.butoni);
    expect(umen.reshi({ tekst: "работно време" }).pokazano.tekst).toBe(umen.reshi({ tekst: "работно време" }).yadro.tekst);
  });

  it("obyasni показва същото, което вижда човекът", () => {
    const o = umen.obyasni({ tekst: "колко струва и за колко време" });
    expect(o.rezultat).toEqual(umen.reshi({ tekst: "колко струва и за колко време" }).pokazano);
    expect(o).toMatchObject({ zakon: null, naucheno: null });
    expect(o.chasti).toHaveLength(2);
    expect(o.kandidati[0].siguren).toBe(true);
    expect(umen.obyasni({ tekst: "спрете да ми пишете" }).zakon).not.toBeNull();
    expect(umen.obyasni({ tekst: "цнеа" }).blizki[0].kluch).toBe("ceni");
  });

  it("човек с проблем и човек, който отказва тема, не получават бутон за продажба", () => {
    expect(umen.reshi({ tekst: "имам проблем със сайта" }).pokazano.butoni.map((b) => b.kam)).not.toContain("sait");
    expect(umen.reshi({ tekst: "нямам нужда от crm и реклами" }).pokazano.butoni.map((b) => b.kam)).not.toContain("reklami");
    expect(umen.reshi({ tekst: "интересува ме цената, не демото" }).pokazano.namerenie).toBe("ceni");
  });
});
