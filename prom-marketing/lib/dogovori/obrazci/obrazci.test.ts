// @vitest-environment node
import { describe, expect, it } from "vitest";
import { proveriGranici } from "../granici-rules";
import { heshNaObrazec } from "../hesh";
import { SGLOBI_VERSIA, sglobiDogovor } from "../podgotovka-rules";
import { NYAMA_ZA_FL, chuzhdZnak, pochisti } from "../schema";
import { kanonichenTekst } from "../sglobi-rules";
import { type Danni, type KlientVid, KLIENTI_BIZNES, type Obrazec } from "../tipove";
import { OBRAZCI } from "./index";
import { PRIMEREN_KONTEKST, primerDanni } from "./primer";

const VSICHKI = Object.values(OBRAZCI);
const NE_FL = VSICHKI.filter((o) => o.vid !== "akademia_fl");

/** Съчетанията, които екипът наистина ще прави; единичните смени ги върти pechat.test.ts. */
const VARIANTI: Record<Obrazec["vid"], Danni[]> = {
  ai_instalacia: [{}, { poddrazhka: true }, { plateno_predi: 200 }, { dop_ugovorki: "Примерна уговорка" }],
  sistema: [
    {},
    { modul_crm: true, modul_sait: true, modul_magazin: true, integracii: true, migracia: true },
    { hosting: "nash", poddrazhka: true },
    { modul_glasov: true, modul_chat: true, zapis: true },
    { modul_glasov: true, zapis: false, hosting: "klient", poddrazhka: true },
  ],
  mesechni: [
    { usluga_poddrazhka: true, usluga_agent: true, usluga_marketing: true, cena_vnedryavane: 2500 },
    { usluga_poddrazhka: false, usluga_agent: true, usluga_marketing: false },
    { usluga_poddrazhka: false, usluga_agent: false, usluga_marketing: true },
    { usluga_poddrazhka: true, usluga_agent: false, usluga_marketing: false, nash_hosting: true },
  ],
  akademia_fl: [{}, { nachin_plashtane: "vnoski" }, { nachin_plashtane: "vnoski", depozit: 200 }, { nachin_plashtane: "kredit" }, { nachin_plashtane: "kredit", depozit: 200 }, { programa: "samoobuchenie" }],
  obuchenie_firma: [{}, { zapis_sreshti: false }],
};
const tekst = (o: Obrazec, k: KlientVid, v: Danni = {}) => {
  const { danni, greshki } = pochisti(o, primerDanni(o, k, v));
  expect(greshki, `${o.vid}/${k} ${JSON.stringify(v)}`).toEqual({});
  return kanonichenTekst(sglobiDogovor(o, danni, PRIMEREN_KONTEKST));
};
const blanka = (o: Obrazec, k: KlientVid) => kanonichenTekst(sglobiDogovor(o, { poleta: { klient_vid: k }, spisaci: {} }, { blanka: true }));

describe.each(VSICHKI.map((o) => [o.vid, o] as const))("%s", (_vid, o) => {
  it("всеки клиент × всеки вариант се сглобява чисто, с договор и с бланка", () => {
    for (const k of o.klienti) {
      for (const t of [...VARIANTI[o.vid].map((v) => tekst(o, k, v)), blanka(o, k)]) {
        expect(t).not.toMatch(/\{\{|\}\}|undefined|\bnull\b|NaN|\[object/);
        expect(chuzhdZnak(t)).toBeNull();
        expect(t, "двойна точка след дата").not.toMatch(/г\.\./);
      }
    }
  });
  it("номерацията на членовете е без дупки", () => {
    const nomera = [...tekst(o, o.klienti[0]).matchAll(/^Чл\. (\d+)\./gm)].map((m) => Number(m[1]));
    expect(nomera.length).toBeGreaterThan(5);
    expect(nomera).toEqual(nomera.map((_, i) => i + 1));
  });
});

describe("потребителят", () => {
  // „ЗЗП“ не става за белег: договорът за онлайн магазин говори за клиентите на Възложителя
  const ZA_POTREBITEL = /Участникът|формуляр за отказ|Право на отказ от договора/i;
  it("има своите членове, а бизнес договорите ги нямат", () => {
    expect(OBRAZCI.akademia_fl.klienti).toEqual(["fizichesko_lice"]);
    expect(tekst(OBRAZCI.akademia_fl, "fizichesko_lice")).toMatch(ZA_POTREBITEL);
    for (const o of NE_FL) for (const k of o.klienti) for (const v of VARIANTI[o.vid]) expect(tekst(o, k, v), `${o.vid}/${k}`).not.toMatch(ZA_POTREBITEL);
  });
  it("няма неустойка и подсъдност като към търговец", () => {
    expect(tekst(OBRAZCI.akademia_fl, "fizichesko_lice")).not.toMatch(/неустойка от \d|0,1 %/);
  });
  it("физическо лице не влиза в бизнес образец, нито като чернова", () => {
    for (const o of NE_FL) {
      expect(o.klienti).not.toContain("fizichesko_lice");
      const d = primerDanni(o, o.klienti[0]);
      d.poleta.klient_vid = "fizichesko_lice";
      for (const chernova of [false, true]) expect(pochisti(o, d, { chernova }).greshki.klient_vid, o.vid).toBe(NYAMA_ZA_FL);
    }
  });
  it("и фирма не влиза в потребителския", () => {
    for (const k of KLIENTI_BIZNES) {
      const d = primerDanni(OBRAZCI.akademia_fl, "fizichesko_lice");
      d.poleta.klient_vid = k;
      expect(pochisti(OBRAZCI.akademia_fl, d).greshki.klient_vid).toBeTruthy();
    }
  });
});

it("бюджетна организация минава само през собственика", () => {
  for (const o of NE_FL.filter((x) => (x.klienti as readonly string[]).includes("byudzhetna"))) {
    const { danni } = pochisti(o, primerDanni(o, "byudzhetna"));
    expect(proveriGranici(o.vid, danni.poleta, false)).toContain("Ивайло");
    expect(proveriGranici(o.vid, danni.poleta, true)).toBeNull();
  }
});

it("извън ЕС се плаща само предварително", () => {
  for (const o of NE_FL.filter((x) => (x.klienti as readonly string[]).includes("firma_izvan_es") && x.poleta.some((p) => p.klyuch === "shema_plashtane")))
    expect(pochisti(o, primerDanni(o, "firma_izvan_es", { shema_plashtane: "avans_50_50" })).greshki.shema_plashtane).toContain("предварително");
});

it("обратното начисляване носи датата на проверката във VIES", () => {
  expect(tekst(OBRAZCI.sistema, "firma_es")).toContain("проверен в системата VIES на 23.12.2026 г.");
  const bez = primerDanni(OBRAZCI.sistema, "firma_es");
  delete bez.poleta.vies_data;
  expect(pochisti(OBRAZCI.sistema, bez).greshki.vies_data).toBeTruthy();
});

/**
 * Падне ли този тест, текст или стойност са сменени при същата версия. Вдигни „versia“ на образеца
 * (или SGLOBI_VERSIA) и чак тогава обнови записа с „npx vitest run -u“. Новата версия чака ново одобрение.
 */
it("записаният хеш на всяка версия", () => {
  expect(Object.fromEntries(VSICHKI.map((o) => [`${o.vid} ${o.versia} / ${SGLOBI_VERSIA}`, heshNaObrazec(o)]))).toMatchSnapshot();
});

describe("поправките от прегледа на 24.12.2026", () => {
  const m = (v: Danni) => tekst(OBRAZCI.mesechni, "targovec", v);
  it("гаранцията и поддръжката в членовете не са изключени от спецификацията", () => {
    for (const vid of ["ai_instalacia", "sistema", "mesechni", "obuchenie_firma"] as const) {
      const t = tekst(OBRAZCI[vid], "targovec");
      expect(t, vid).toContain("както и изрично уговореното в членовете на договора, дори то да е посочено само на едното от двете места");
      expect(t, vid).toMatch(/не е посочено нито в [^.]+, нито в членовете на договора\./);
      expect(t, vid).not.toContain("Изпълнителят дължи само това");
      expect(t, vid).not.toContain("описано всичко, което Изпълнителят дължи");
    }
  });
  it("месечни: паузата е една и таксата не тече през нея", () => {
    const t = m({});
    expect(t).toMatch(/Освен в случая по чл\. \d+, ал\. \d+/);
    expect(t).toContain("За времето на паузата такса за тази услуга не се дължи, а предплатеното за него се приспада от следващата ѝ такса. Минималният срок се удължава със същото време само за тази услуга.");
    expect(t.match(/Ако забавата продължи повече от/g)).toHaveLength(1);
  });
  it("месечни: внедряването се плаща преди настройката и се урежда при прекратяване, само ако го има", () => {
    const kraj = "преди приемането на внедряването ѝ";
    const blanka = "Прилага се, ако е попълнена цена за еднократно внедряване.";
    const t = m({ cena_vnedryavane: 2500 });
    expect(t).toContain("преди започването на настройката");
    expect(t).toMatch(/Сумата е дължима при подписването на договора и се плаща в срока по чл\. \d+/);
    expect(t).toContain("Настройката започва, след като постъпи цената за внедряването, а ако такава не е уговорена, първата месечна такса");
    expect(t).toContain(kraj);
    expect(t).toContain("може да възрази писмено до");
    expect(t).toContain("недостигът се доплаща");
    expect(t).not.toContain(blanka);
    // в празната бланка двете алинеи стоят, с ред кога важат
    const b = JSON.stringify(sglobiDogovor(OBRAZCI.mesechni, { poleta: { klient_vid: "targovec" }, spisaci: {} }, { blanka: true }));
    expect(b.split(blanka)).toHaveLength(3);
    expect(b.split(kraj)).toHaveLength(2);
    // недовършена чернова с цена се показва като бланка: без второ копие на алинеята
    const ch = JSON.stringify(sglobiDogovor(OBRAZCI.mesechni, { poleta: { klient_vid: "targovec", cena_vnedryavane: 2500 }, spisaci: {} }, { blanka: true }));
    expect(ch.split(kraj)).toHaveLength(2);
    expect(ch).not.toContain(blanka);
    expect(b).toContain("За еднократното внедряване Възложителят заплаща");
    expect(m({ usluga_agent: false, usluga_marketing: false, usluga_poddrazhka: true, cena_vnedryavane: null })).not.toContain(kraj);
  });
});
