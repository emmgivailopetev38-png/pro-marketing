import { describe, expect, it } from "vitest";
import { heshNaObrazec, sha256Tekst } from "./hesh";
import { OBRAZCI, obrazciZa } from "./obrazci";
import { PRIMEREN_KONTEKST, primerDanni } from "./obrazci/primer";
import { ceniZaBazata, podgotvi } from "./podgotovka-rules";
import { akademiaPrograma, AKADEMIA_PROGRAMI } from "./stoinosti";
import { DOWNSELL, LEVELS, MAIN_OFFER } from "@/components/admin/skript/pricing-data";
import type { Danni, DogovorVid, KlientVid } from "./tipove";

const p = (vid: DogovorVid, klient: KlientVid, d: Danni = {}) => podgotvi(OBRAZCI[vid], primerDanni(OBRAZCI[vid], klient, d), PRIMEREN_KONTEKST);
const s = (x: unknown) => JSON.parse(JSON.stringify(x).replace(/\u00a0/g, " "));

describe("ДДС режимът идва от клиента", () => {
  it("българска фирма, проверена и непроверена от ЕС, извън ЕС", () => {
    const a = p("sistema", "targovec");
    expect(s([a.tekstove.cena_neto, a.tekstove.dds_suma, a.tekstove.cena_kraina, a.tekstove.dds_procent])).toEqual(["2 500,00 €", "500,00 €", "3 000,00 €", "20 %"]);
    expect(a.danni.dds_rezhim).toBe("bg");
    const es = p("sistema", "firma_es");
    expect(s([es.danni.dds_rezhim, es.tekstove.cena_kraina, es.spisaci!.vnoski![0]])).toEqual(["obratno", "2 500,00 €", ["1", "Аванс, при подписване на договора", "1 250,00 €", "–", "1 250,00 €"]]);
    expect(p("sistema", "firma_es", { vies_proveren: false }).danni.dds_rezhim).toBe("bg");
    expect(p("sistema", "firma_es", { klient_dds_nomer: null }).danni.dds_rezhim).toBe("bg");
    expect(p("sistema", "firma_izvan_es").danni.dds_rezhim).toBe("izvan");
  });
});

describe("вноски и месечни", () => {
  it("три вноски носят името на средния етап", () => {
    const v = s(p("sistema", "targovec", { shema_plashtane: "tri_vnoski", cena_neto: 1000 }).spisaci!.vnoski);
    expect(v.map((r: string[]) => r[2])).toEqual(["333,33 €", "333,33 €", "333,34 €"]);
    expect(v[1][1]).toBe("След средния етап: предаване на работна версия");
  });
  it("месечната цена е сбор от избраните услуги", () => {
    const m = p("mesechni", "targovec", { cena_poddrazhka: "300", cena_marketing: 500, cena_agent: 999, usluga_agent: false });
    expect(s(m.spisaci!.mesechni)).toEqual([["1", "Поддръжка и киберсигурност", "300,00 €"], ["2", "Маркетинг, реклама и съдържание", "500,00 €"]]);
    expect(s([m.tekstove.cena_mesechno, m.tekstove.cena_mesechno_kraina, m.tekstove.minimalen_srok])).toEqual(["800,00 €", "960,00 €", "3 месеца"]);
    expect(m.danni.poddrazhka_kiber).toBe(true);
    expect(m.tekstove.cena_agent).toBeUndefined();
  });
  it("скрито поле с останала стойност не влиза", () => {
    const x = p("sistema", "targovec", { poddrazhka: false, cena_poddrazhka: "300" });
    expect(x.tekstove.cena_poddrazhka).toBeUndefined();
    expect(x.danni.poddrazhka_kiber).toBe(false);
  });
});

describe("Академията", () => {
  it("крайна цена с ДДС от каталога, срок и дни", () => {
    const a = p("akademia_fl", "fizichesko_lice");
    expect(s([a.tekstove.cena_kraina, a.tekstove.dds_suma, a.tekstove.srok_meseci, a.tekstove.kray, a.tekstove.dni_obshto])).toEqual(["3 900,00 €", "650,00 €", "4 месеца", "10.05.2027 г.", "120 дни"]);
    expect(a.danni).toMatchObject({ potrebitel: true, organizacia: false, dds_rezhim: "vklyuchen" });
  });
  it("вноски с депозит: сборът е цената, последната е преди края", () => {
    const v = s(p("akademia_fl", "fizichesko_lice", { nachin_plashtane: "vnoski", broi_vnoski: 4, depozit: 200 }).spisaci!.vnoski_kraina);
    expect(v).toEqual([
      ["1", "Депозит, който се приспада от цената", "200,00 €"],
      ["2", "До 5 работни дни от подписването на договора", "925,00 €"],
      ["3", "До 11.02.2027 г.", "925,00 €"],
      ["4", "До 11.03.2027 г.", "925,00 €"],
      ["5", "До 11.04.2027 г.", "925,00 €"],
    ]);
  });
  it("повече вноски от месеците и депозит колкото цената спират", () => {
    expect(() => p("akademia_fl", "fizichesko_lice", { nachin_plashtane: "vnoski", broi_vnoski: 5 })).toThrow("от 2 до 4");
    expect(() => p("akademia_fl", "fizichesko_lice", { depozit: 3900 })).toThrow("Депозитът");
  });
  it("цените и срещите са тези от каталога", () => {
    const evro = (x: string) => Number(x.replace(/[^\d]/g, ""));
    const kat = { pari_s_ai: MAIN_OFFER, samoobuchenie: DOWNSELL, nivo_1: LEVELS[0], nivo_2: LEVELS[1], nivo_3: LEVELS[2] };
    for (const [k, v] of Object.entries(kat)) expect(akademiaPrograma(k)!.cena, k).toBe(evro(v.price));
    expect(MAIN_OFFER.includes.join()).toContain(`${AKADEMIA_PROGRAMI.pari_s_ai.grupovi} групови срещи`);
    expect(MAIN_OFFER.includes.join()).toContain(`${AKADEMIA_PROGRAMI.pari_s_ai.lichni} лични срещи`);
    expect(akademiaPrograma("constructor")).toBeNull();
  });
});

describe("страните", () => {
  it("чрез търговеца, а при собственика без „чрез“", () => {
    const o = OBRAZCI.sistema;
    expect(p("sistema", "targovec").tekstove.nie_strana).toContain("представлявано от управителя Ивайло Петров Петев, чрез Петър Примеров, упълномощен представител");
    const sam = podgotvi(o, primerDanni(o, "targovec"), { ...PRIMEREN_KONTEKST, targovec: null });
    expect(sam.tekstove.nie_strana).not.toContain("чрез");
    expect(sam.danni.prez_targovec).toBe(false);
  });
  it("всеки вид клиент има описание, потребителят е без представител", () => {
    for (const k of OBRAZCI.sistema.klienti) expect(p("sistema", k).tekstove.klient_strana).toContain("имейл klient@example.com");
    expect(p("akademia_fl", "fizichesko_lice").tekstove.klient_strana).not.toContain("представлявано");
  });
});

it("цените за базата са в евро", () => {
  const o = OBRAZCI;
  expect(ceniZaBazata(o.sistema, primerDanni(o.sistema, "targovec").poleta)).toEqual({ cena_neto: 2500, dds_procent: 20, cena_kraina: 3000, cena_mesechno: null });
  expect(ceniZaBazata(o.akademia_fl, primerDanni(o.akademia_fl, "fizichesko_lice").poleta)).toEqual({ cena_neto: 3250, dds_procent: 20, cena_kraina: 3900, cena_mesechno: null });
  expect(ceniZaBazata(o.mesechni, primerDanni(o.mesechni, "targovec").poleta)).toMatchObject({ cena_neto: null, cena_mesechno: 2000 });
});

it("физическо лице получава само договора за Академията", () => {
  expect(obrazciZa("fizichesko_lice").map((o) => o.vid)).toEqual(["akademia_fl"]);
  expect(obrazciZa("targovec").map((o) => o.vid)).not.toContain("akademia_fl");
});

it("хешът на образеца се мести при всяка промяна", () => {
  const o = OBRAZCI.sistema;
  expect(sha256Tekst("абв")).toMatch(/^[0-9a-f]{64}$/);
  expect(heshNaObrazec(o)).toBe(heshNaObrazec({ ...o }));
  expect(heshNaObrazec({ ...o, blokove: [...o.blokove, { vid: "abzac", tekst: "x" }] })).not.toBe(heshNaObrazec(o));
});
