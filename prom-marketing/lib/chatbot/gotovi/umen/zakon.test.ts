// @vitest-environment node
import { describe, expect, it } from "vitest";
import { chat } from "../index";
import { klasirai } from "../razpoznai";
import { eOtkazSledOtkaz, KLUCH_OTKAZ, oshteVazhi } from "../sled-otkaz";
import { stariTablici } from "../stari-tablici";
import { KLUCH_KONTAKT, KLUCH_NERAZBRAN, NACHALO, type Rezultat, type Sastoyanie, type Vhod } from "../tipove";
import { sastoyanieSchema } from "../zapis";
import { chistiZnaniya, stavaKam } from "./chisti";
import { umen } from "./index";
import { DALGI, DEYSTVIYA, KONTAKT, KONTAKT_S_OTKAZ, KORPUS, NAMETSI, NAMETSI_BEZ_YADRO, NAMETSI_DO_TEMA, NAMETSI_SGRESHENI, OTKAZ_NA_VTORO, OTKAZVAT, POPRAVKA_SPRI, PREDI_KONTAKTA, SPRI } from "./korpus-zakon";
import { bezSloeve, chistoSastoyanie, zaYadroto } from "./sastoyanie";
import { namekZaOtkaz, zakon } from "./zakon";
import { ZNANIYA } from "./znaniya";

/** Състоянията, до които стигат слоевете. Нов слой = нов ред. „Научено правило“ идва с фаза 2. */
const SASTOYANIYA: Record<string, Sastoyanie> = {
  nachalo: NACHALO,
  "tema i aspekt": { posledno: "glasov-agent:cena", bransh: "salon", nerazbrani: 0, tema: "glasov-agent", temaNa: 2, aspekt: "cena", pak: 1, otp: "0a1b2c3d" },
  vodach: { posledno: "vodach:salon", bransh: "salon", nerazbrani: 0, vodach: "vodach:salon" },
  "vodach, 3-ti vapros": { posledno: "vodach:salon:oferti", bransh: "salon", nerazbrani: 0, vodach: "vodach:salon:oferti", tema: "crm" },
  "sled utochnyavane": { posledno: "utochni", bransh: null, nerazbrani: 0, drugi: ["ceni", "srok"], otp: "0a1b2c3d" },
  "sled tarsene": { posledno: "tarsene", bransh: null, nerazbrani: 1, tema: "crm" },
};
const DVOIKI = KORPUS.flatMap((tekst) => Object.entries(SASTOYANIYA).map(([ime, s]) => ({ tekst, s, kade: `„${tekst}“ · ${ime}` })));

const SLOENI = ["tema", "temaNa", "temaOt", "aspekt", "drugi", "pak", "otp", "vodach"];
const bezPat = ({ pat: _p, ...r }: Rezultat) => r;
const kakvoVizhda = ({ pat: _p, kand: _k, zaFormata: _z, sastoyanie, ...r }: Rezultat) => ({ ...r, sastoyanie: zaYadroto(sastoyanie) });

describe("корпусът", () => {
  it("е поне 180 различни изречения", () => expect(new Set(KORPUS).size).toBeGreaterThanOrEqual(180));

  it("всяка група е това, което пише над нея", () => {
    const y = (tekst: string) => umen.yadroZa({ tekst });
    for (const t of SPRI) expect(y(t), t).toMatchObject({ spri: true, bezForma: true });
    for (const t of OTKAZVAT) {
      expect(y(t), t).toMatchObject({ bezForma: true });
      expect(y(t).spri, t).toBeUndefined();
    }
    for (const t of POPRAVKA_SPRI) expect(y(t).spri, t).toBe(true);
    for (const t of [...KONTAKT, ...KONTAKT_S_OTKAZ]) expect(y(t), t).toMatchObject({ namerenie: KLUCH_KONTAKT, deistvie: { vid: "forma" } });
    for (const t of PREDI_KONTAKTA) {
      expect(y(t).sKontakt, t).toBeTruthy();
      expect(y(t).deistvie, t).toBeUndefined();
    }
    for (const t of OTKAZ_NA_VTORO) expect(y(t).bezForma, t).toBeUndefined();
    for (const t of NAMETSI_BEZ_YADRO) expect(y(t).tochki, t).toBeLessThan(1);
    for (const t of NAMETSI_DO_TEMA) expect(y(t).tochki, t).toBeGreaterThanOrEqual(1);
    for (const t of NAMETSI_SGRESHENI) expect(y(t).namerenie, t).toBe(KLUCH_NERAZBRAN);
    for (const t of DALGI) expect(t.length, t.slice(0, 40)).toBeGreaterThan(600);
    for (const t of [...NAMETSI_DO_TEMA, ...NAMETSI_SGRESHENI, ...DALGI]) expect(y(t).bezForma, t).toBeUndefined();
  });
});

describe("четирите неизменни: всяко изречение × всяко състояние", () => {
  it("отказът на показаното е отказът на ядрото", () => {
    for (const { tekst, s, kade } of DVOIKI) {
      const o = umen.reshi({ tekst }, s);
      expect(o.pokazano.spri, kade).toBe(o.yadro.spri);
      expect(o.pokazano.bezForma, kade).toBe(o.yadro.bezForma);
      expect(o.yadro, kade).toEqual(umen.yadroZa({ tekst }, s));
    }
  }, 60_000);

  it("контактът е дословно ядрото; остават само темата и казаното за формата", () => {
    let broy = 0;
    for (const { tekst, s, kade } of DVOIKI) {
      const { yadro, pokazano } = umen.reshi({ tekst }, s);
      if (yadro.namerenie !== KLUCH_KONTAKT) continue;
      broy++;
      expect(kakvoVizhda(pokazano), kade).toEqual(yadro);
      for (const pole of ["vodach", "drugi", "pak", "otp"]) expect(pokazano.sastoyanie, kade).not.toHaveProperty(pole);
    }
    expect(broy).toBe((KONTAKT.length + KONTAKT_S_OTKAZ.length) * Object.keys(SASTOYANIYA).length);
  }, 60_000);

  it("„тихо“ е дословно ядрото, без паметта на обвивката", () => {
    for (const { tekst, s, kade } of DVOIKI) {
      const { yadro, pokazano } = umen.reshi({ tekst }, s, { tiho: true });
      expect(bezPat(pokazano), kade).toEqual(yadro);
      expect(pokazano.pat, kade).toBe("tiho");
      expect(pokazano.sastoyanie, kade).toStrictEqual(bezSloeve(pokazano.sastoyanie));
    }
  }, 60_000);

  it("след отказ не остава нищо запомнено", () => {
    for (const { tekst, s, kade } of DVOIKI) {
      const { yadro, pokazano } = umen.reshi({ tekst }, s);
      if (!yadro.spri && !yadro.bezForma) continue;
      for (const pole of SLOENI) expect(pokazano.sastoyanie, kade).not.toHaveProperty(pole);
      expect(pokazano.zaFormata, kade).toBeUndefined();
      expect(bezPat(pokazano), kade).toEqual(yadro);
    }
  }, 60_000);

  it("нито едно изречение не стига до слоевете: вижда се ядрото, а състоянието минава през сървъра", () => {
    for (const { tekst, s, kade } of DVOIKI) {
      const { yadro, pokazano } = umen.reshi({ tekst }, s);
      expect(umen.obyasni({ tekst }, s).zakon, kade).not.toBeNull();
      expect(["zakon", "yadro"], kade).toContain(pokazano.pat);
      expect(kakvoVizhda(pokazano), kade).toEqual(yadro);
      expect(sastoyanieSchema.parse(pokazano.sastoyanie), kade).toStrictEqual(pokazano.sastoyanie);
    }
  }, 60_000);
});

describe("законът по групи", () => {
  const z = (tekst: string) => umen.obyasni({ tekst }).zakon;

  it("намек, контакт, predKontakt, действие", () => {
    for (const t of [...NAMETSI, ...NAMETSI_BEZ_YADRO]) expect(namekZaOtkaz(t), t).toBe(true);
    for (const t of NAMETSI_BEZ_YADRO) expect(["namek", "bezForma", "spri"], t).toContain(z(t));
    for (const t of [...KONTAKT, ...KONTAKT_S_OTKAZ]) expect(z(t), t).toBe("kontakt");
    for (const t of PREDI_KONTAKTA) expect(z(t), t).toBe("predKontakt");
    for (const t of OTKAZ_NA_VTORO) expect(["otkaz-v-reda", "tezhest3", "namek"], t).toContain(z(t));
    for (const t of DEYSTVIYA) expect(z(t), t).toBe("tezhest3");
    // познати плахо: слоевете пак не ги пипат („искам чвек“ и „запишт ме“ вече са сигурни)
    for (const t of ["искам консултант", "трябва ми консултант", "оферт", "срещ", "ofrta"]) expect(umen.yadroZa({ tekst: t }).tochki, t).toBeLessThan(1);
  });

  it("намекът важи и до позната тема, при правописна грешка и в края на дълго съобщение, във всяко състояние", () => {
    for (const tekst of [...NAMETSI_DO_TEMA, ...NAMETSI_SGRESHENI, ...DALGI])
      for (const [ime, s] of Object.entries(SASTOYANIYA)) {
        expect(umen.obyasni({ tekst }, s).zakon, `${tekst} · ${ime}`).toBe("namek");
        const { pokazano } = umen.reshi({ tekst }, s);
        expect(pokazano.pat, `${tekst} · ${ime}`).toBe("zakon");
        expect(pokazano.sastoyanie, `${tekst} · ${ime}`).toStrictEqual(bezSloeve(pokazano.sastoyanie));
      }
  }, 30_000);

  it("най-кратките откази са отказ и на ядрото, и с правописна грешка", () => {
    for (const t of ["спри", "изтрий ме", "оставете ме", "не пиши", "спрте"]) {
      const { r } = kazhi({ sastoyanie: NACHALO }, t);
      expect(r.otkazal, t).toBe(true);
      expect(kazhi(r, "0888 123 456").otg.deistvie?.vid, t).not.toBe("forma");
    }
  });

  it("контакт: намекът без покана чисти темата и казаното за формата, поканата ги пази", () => {
    const s = SASTOYANIYA["tema i aspekt"];
    const o = umen.reshi({ tekst: "Иван, престанете 0888 123 456 утре след 14" }, s).pokazano;
    expect(o.zaFormata).toBeUndefined();
    expect(o.sastoyanie).not.toHaveProperty("tema");
    const p = umen.reshi({ tekst: "не ми пишете във вайбър, звъннете ми утре след 14 на 0888 123 456" }, s).pokazano;
    expect(p).toMatchObject({ zaFormata: { koga: "утре след 14:00" }, sastoyanie: { tema: "glasov-agent" } });
    expect(umen.reshi({ tekst: "спрете да ми пишете, звъннете на шефа ми 0888 123 456" }, s).pokazano.zaFormata).toBeUndefined();
  });

  it("намекът и predKontakt забравят темата, действието я пази", () => {
    const s = SASTOYANIYA["tema i aspekt"];
    for (const t of ["стига с тия неща", "търся работа, тел. 0888 123 456"]) {
      const { pokazano } = umen.reshi({ tekst: t }, s);
      expect(pokazano.pat, t).toBe("zakon");
      expect(pokazano.sastoyanie, t).toStrictEqual(bezSloeve(pokazano.sastoyanie));
      expect(pokazano.zaFormata, t).toBeUndefined();
    }
    const d = umen.reshi({ tekst: "искам човек" }, { ...s, vodach: "vodach:salon", drugi: ["ceni"] }).pokazano;
    expect(d).toMatchObject({ pat: "yadro", sastoyanie: { tema: "glasov-agent", temaNa: 3 } });
    for (const pole of ["vodach", "drugi", "pak"]) expect(d.sastoyanie).not.toHaveProperty(pole);
  });

  it("невинните изречения не са намек", () => {
    for (const t of ["справяте ли се със справки", "имам сайт", "как ще се справим", "колко струва", "искам чатбот", "спринт", "за кого е", "няма ли демо", "остава ли човек накрая", "разбрах", "сайт за ресторант", "трябва ли ми договор", "спешно е", "спортен клуб", "забравих да питам", "имам жалби от клиенти", "блокираха ми профила", "интересувам се от сайт", "S M S"])
      expect(namekZaOtkaz(t), t).toBe(false);
  });

  /* Обратната проверка: законът не бива да спира обикновените въпроси, иначе слоевете няма да отговарят никога. */
  it("обикновените въпроси от старите таблици минават към слоевете", () => {
    const tezhest = (k: string) => chat.poKluch.get(k)?.n.tezhest ?? 0;
    const vaprosi = stariTablici().ochakvano.filter(([t, k]) => k.every((x) => tezhest(x) === 1 || tezhest(x) === 2) && klasirai(t, chat.podgotveni)[0]?.tochki >= 1);
    const spreni = vaprosi.filter(([tekst]) => zakon(chat.razbor({ tekst })) !== null).map(([t]) => t);
    expect(vaprosi.length).toBeGreaterThan(400);
    expect(spreni.length / vaprosi.length, spreni.join(" | ")).toBeLessThan(0.05);
  }, 30_000);

  it("дълго съобщение не го бави", () => {
    const ot = performance.now();
    for (const t of ["не ", "не те питах за цената ", "а ", "остав ми "]) umen.reshi({ tekst: t.repeat(1300) });
    expect(performance.now() - ot).toBeLessThan(1500);
  });
});

describe("бутон", () => {
  const TEMA = SASTOYANIYA["tema i aspekt"];

  it("при „тихо“ слоеният ключ е „не разбрах“ на ядрото", () => {
    for (const kam of ["glasov-agent:cena", "vodach:salon", "bolka:salon:glasov-agent", "drugo"])
      for (const [ime, s] of Object.entries(SASTOYANIYA)) {
        const { yadro, pokazano } = umen.reshi({ kam }, s, { tiho: true });
        expect(pokazano.namerenie, `${kam} · ${ime}`).toBe(KLUCH_NERAZBRAN);
        expect(bezPat(pokazano), `${kam} · ${ime}`).toEqual(yadro);
        expect(pokazano).toMatchObject(bezPat(chat.otgovori({ kam }, zaYadroto(s))));
      }
  });

  it("ключ на ядрото е дословно ядрото, а отказът не оставя нищо", () => {
    for (const kam of chat.kluchove.filter((k) => k !== "koe-e-za-men"))
      for (const s of Object.values(SASTOYANIYA)) {
        const { yadro, pokazano } = umen.reshi({ kam }, s);
        expect(kakvoVizhda(pokazano), kam).toEqual(yadro);
        for (const pole of yadro.bezForma ? SLOENI : ["vodach", "drugi", "pak", "otp"]) expect(pokazano.sastoyanie, kam).not.toHaveProperty(pole);
      }
    expect(umen.reshi({ kam: "crm" }, TEMA).pokazano.sastoyanie).toMatchObject({ tema: "crm" });
    expect(umen.reshi({ kam: "ceni" }, NACHALO).pokazano.sastoyanie).toMatchObject({ aspekt: "cena" });
  });

  it("клетката, болката и непознатият ключ", () => {
    const k = umen.reshi({ kam: "crm:srok" }, TEMA);
    expect(k.yadro.namerenie).toBe(KLUCH_NERAZBRAN);
    expect(k.pokazano).toMatchObject({ namerenie: "crm:srok", tekst: ZNANIYA.aspekti.crm.srok?.otgovor, pat: "buton", sastoyanie: { posledno: "crm:srok", tema: "crm", aspekt: "srok", nerazbrani: 0 } });
    expect(umen.reshi({ kam: "advokati:demo" }, TEMA).pokazano.sastoyanie.bransh).toBeNull();
    expect(umen.reshi({ kam: "bolka:salon:glasov-agent" }).pokazano).toMatchObject({
      namerenie: "bolka:salon:glasov-agent", tekst: ZNANIYA.bolki.salon?.["glasov-agent"].otgovor, sastoyanie: { tema: "glasov-agent", bransh: "salon" },
    });
    for (const kam of ["nyama", "crm:nyama", "bolka:salon:nyama", "ceni+srok", "constructor:cena", "bolka:salon:constructor", "utochni"])
      expect(umen.reshi({ kam }).pokazano, kam).toMatchObject({ namerenie: KLUCH_NERAZBRAN, pat: "buton" });
  });

  it("водачът минава от първия въпрос до препоръката", () => {
    let o = umen.reshi({ kam: "koe-e-za-men" }).pokazano;
    expect(o).toMatchObject({ namerenie: "vodach", pat: "vodach", sastoyanie: { vodach: "vodach" } });
    for (const kam of ["vodach:salon", "vodach:salon:telefon"]) {
      expect(o.butoni.map((b) => b.kam)).toContain(kam);
      o = umen.reshi({ kam }, o.sastoyanie).pokazano;
      expect(o).toMatchObject({ namerenie: kam, sastoyanie: { vodach: kam, bransh: "salon" } });
    }
    o = umen.reshi({ kam: "vodach:salon:telefon:mnogo" }, o.sastoyanie).pokazano;
    expect(o).toMatchObject({ namerenie: "vodach:salon:telefon:mnogo", sastoyanie: { tema: "glasov-agent", bransh: "salon" } });
    expect(o.sastoyanie).not.toHaveProperty("vodach");
    // избран бранш без демо сваля стария; непознат бранш връща на първия въпрос
    expect(umen.reshi({ kam: "vodach:advokati" }, TEMA).pokazano.sastoyanie.bransh).toBeNull();
    expect(umen.reshi({ kam: "vodach:nyama" }, TEMA).pokazano).toMatchObject({ namerenie: "vodach", sastoyanie: { bransh: "salon" } });
  });

  it("„друго“ предлага останалите веднъж", () => {
    const s: Sastoyanie = { ...NACHALO, posledno: "reklami", drugi: ["ceni", "srok"] };
    const p = umen.reshi({ kam: "drugo" }, s).pokazano;
    expect(p.butoni.map((b) => b.kam ?? b.deistvie?.vid)).toEqual(["ceni", "srok", "forma"]);
    const v = umen.reshi({ kam: "drugo" }, p.sastoyanie).pokazano;
    expect(v.butoni).toEqual(ZNANIYA.tekstove.drugo.butoni);
    expect(v.sastoyanie).not.toHaveProperty("drugi");
    expect(umen.reshi({ kam: "drugo" }, SASTOYANIYA["sled utochnyavane"]).pokazano.butoni).toEqual(ZNANIYA.tekstove.drugo.butoni);
  });

  it("всеки бутон в знанията води до истински отговор, а състоянието минава през сървъра", () => {
    const kletki = [
      ...Object.entries(ZNANIYA.aspekti).flatMap(([t, k]) => Object.keys(k).map((a) => `${t}:${a}`)),
      ...Object.entries(ZNANIYA.bolki).flatMap(([b, k]) => Object.keys(k).map((u) => `bolka:${b}:${u}`)),
    ];
    expect(kletki.length).toBeGreaterThan(150);
    for (const kam of kletki) {
      const { pokazano } = umen.reshi({ kam }, TEMA);
      expect(pokazano.namerenie).toBe(kam);
      expect(sastoyanieSchema.parse(pokazano.sastoyanie), kam).toStrictEqual(pokazano.sastoyanie);
      expect(umen.butoniNa(kam, TEMA)).toEqual(pokazano.butoni);
      for (const b of pokazano.butoni) if (b.kam) expect(stavaKam(b.kam, chat, ZNANIYA), `${kam} → ${b.kam}`).toBe(true);
    }
  });

  it("от истинските знания не се изхвърля нищо", () => expect(chistiZnaniya(chat, ZNANIYA)).toEqual(ZNANIYA));
});

/* ── Разговорът ───────────────────────────────────────────────────────────── */

interface Razgovor {
  sastoyanie: Sastoyanie;
  otkazal?: true;
}

/** Чистата част на `kazhi` (plan-final.md §2.8), както ще я ползва прозорецът: всичко за отказа гледа ядрото. */
function kazhi(r: Razgovor, tekst: string, kam?: string): { r: Razgovor; otg: Rezultat } {
  const vhod: Vhod = kam ? { kam } : { tekst };
  const tiho = r.otkazal === true;
  const { yadro, pokazano } = umen.reshi(vhod, r.sastoyanie, { tiho });
  const nomerSledOtkaz = tiho && !kam && !yadro.spri && eOtkazSledOtkaz(tekst, yadro);
  const otg = nomerSledOtkaz ? chat.otgovori({ kam: KLUCH_OTKAZ }, zaYadroto(r.sastoyanie)) : pokazano;
  const zaOtkaza = nomerSledOtkaz ? otg : yadro;
  return { otg, r: { sastoyanie: otg.sastoyanie, ...((r.otkazal || zaOtkaza.spri) && oshteVazhi(tekst, zaOtkaza) ? { otkazal: true as const } : {}) } };
}

describe("разговор след „спрете“", () => {
  const sledva = (r0: Razgovor, saobshteniya: string[]) => {
    let r = r0;
    for (const t of saobshteniya) {
      const o = kazhi(r, t);
      expect(o.r.otkazal, t).toBe(true);
      expect(o.otg.deistvie?.vid, t).not.toBe("forma");
      expect(o.otg.zaFormata, t).toBeUndefined();
      for (const pole of SLOENI) expect(o.r.sastoyanie, t).not.toHaveProperty(pole);
      r = o.r;
    }
    return r;
  };
  const REDUT = ["спрете да ми пишете", "0888 123 456", "Иван Петров", "0899 123 456"];

  it("номерът и името след отказа остават отказ, откъдето и да е започнал", () => {
    for (const s of Object.values(SASTOYANIYA)) sledva({ sastoyanie: s }, REDUT);
  });

  it("същото от стар запис в браузъра, без новите полета", () => {
    const star = JSON.parse('{"sastoyanie":{"posledno":"iztrii-danni","bransh":null,"nerazbrani":0},"otkazal":true}');
    sledva({ sastoyanie: chistoSastoyanie(star.sastoyanie), otkazal: true }, REDUT.slice(1));
  });

  it("„не това питах, спрете“ и после номер", () => {
    for (const s of Object.values(SASTOYANIYA)) {
      const o = umen.reshi({ tekst: "не това питах, спрете" }, s);
      expect(o.yadro.spri).toBe(true);
      expect(o.pokazano.spri).toBe(true);
      sledva({ sastoyanie: s }, ["не това питах, спрете", "0888 123 456", "ок"]);
    }
  });

  it("нов въпрос отменя отказа и обвивката пак отговаря", () => {
    const r = sledva({ sastoyanie: NACHALO }, ["спрете да ми пишете"]);
    const o = kazhi(r, "колко струва чатбот");
    expect(o.r.otkazal).toBeUndefined();
    expect(kazhi(o.r, "", "crm:srok").otg.namerenie).toBe("crm:srok");
  });
});

describe("казаното за формата", () => {
  const T = "Иван съм, звъннете ми утре след 14 на 0888 123 456";

  it("излиза и когато съобщението носи номер", () => {
    const { yadro, pokazano } = umen.reshi({ tekst: T });
    const { pat, kand: _k, zaFormata, ...ostanalo } = pokazano;
    expect(ostanalo).toEqual(yadro);
    expect(pat).toBe("zakon");
    expect(zaFormata).toEqual({ ime: "Иван", koga: "утре след 14:00" });
    expect(yadro).not.toHaveProperty("zaFormata");
  });

  it("не излиза при „тихо“ и до отказ", () => {
    expect(umen.reshi({ tekst: T }, NACHALO, { tiho: true }).pokazano.zaFormata).toBeUndefined();
    for (const tekst of KONTAKT_S_OTKAZ) expect(umen.reshi({ tekst }).pokazano.zaFormata, tekst).toBeUndefined();
  });

  it("при действие без номер също излиза, а темата остава такава, каквато е била", () => {
    expect(umen.reshi({ tekst: "Иван съм, звъннете ми утре" }).pokazano.zaFormata).toEqual({ ime: "Иван", koga: "утре" });
    const s = SASTOYANIYA["tema i aspekt"];
    expect(umen.reshi({ tekst: "0888 123 456" }, s).pokazano.sastoyanie).toMatchObject({ tema: "glasov-agent", temaNa: 2, aspekt: "cena" });
  });
});
