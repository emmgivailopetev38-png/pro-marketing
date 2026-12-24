import { describe, expect, it } from "vitest";
import { nachalniDanni } from "@/lib/dogovori/podgotovka-rules";
import { obrazec } from "@/lib/dogovori/obrazci";
import { STOINOSTI_TEKST } from "@/lib/dogovori/stoinosti";
import { otKarton, sastoyanie, smeniKarton } from "./forma-rules";
import { RESHENIA } from "./reshenia-rules";

const s = (vid: Parameters<typeof obrazec>[0], poleta: Record<string, string | number | boolean>, shef = false) => {
  const o = obrazec(vid);
  const n = nachalniDanni(o);
  return sastoyanie(o, { ...n, poleta: { ...n.poleta, ...poleta } }, shef);
};
const chisto = (x: string | undefined) => x?.replace(/\s/g, " ");

describe("живата сметка", () => {
  it("проект: ДДС и две вноски, още преди клиентът да е попълнен", () => {
    const r = s("ai_instalacia", { cena_neto: "2500" });
    expect(r.smetka!.redove.map((x) => chisto(x.suma))).toEqual(["2500,00 €", "500,00 €", "3000,00 €"].map((x) => expect.stringMatching(new RegExp(x.replace(/^(\d)(\d{3})/, "$1\\s?$2")))));
    expect(r.smetka!.vnoski).toHaveLength(2);
    expect(r.granica).toBeNull();
  });
  it("без цена няма сметка и няма предупреждение", () => {
    const r = s("ai_instalacia", {});
    expect(r.smetka).toBeNull();
    expect(r.granica).toBeNull();
    expect(r.ostava.map((x) => x.klyuch)).toContain("cena_neto");
  });
  it("фирма от ЕС с проверен номер: без ДДС", () => {
    const r = s("ai_instalacia", { klient_vid: "firma_es", klient_dds_nomer: "DE123456789", vies_proveren: true, cena_neto: "2000" });
    expect(r.smetka!.redove.map((x) => x.etiket)).toContain("ДДС (начислява го клиентът)");
    expect(r.smetka!.redove.at(-1)!.suma).toBe(r.smetka!.redove[0].suma);
  });
  it("Академията: вноските излизат след началната дата", () => {
    expect(s("akademia_fl", { nachin_plashtane: "vnoski", broi_vnoski: "3" }).smetka!.vnoski).toHaveLength(0);
    expect(s("akademia_fl", { nachin_plashtane: "vnoski", broi_vnoski: "3", nachalo: "2027-01-11" }).smetka!.vnoski).toHaveLength(3);
  });
  it("месечните: редът на всяка услуга и общото", () => {
    const r = s("mesechni", { usluga_agent: true, cena_agent: "300", usluga_marketing: true, cena_marketing: "1800" });
    expect(r.granica).toContain("без еднократно внедряване");
    expect(r.smetka!.redove.at(-1)).toMatchObject({ etiket: "Общо на месец", glaven: true });
    expect(r.smetka!.redove).toHaveLength(4);
  });
});

describe("границите и условните полета", () => {
  it("извън цената и особените клиенти минават през Ивайло, но не и за него", () => {
    expect(s("ai_instalacia", { cena_neto: "900" }).granica).toMatch(/само Ивайло/);
    expect(s("ai_instalacia", { cena_neto: "900" }, true).granica).toBeNull();
    expect(s("ai_instalacia", { klient_vid: "byudzhetna" }).granica).toMatch(/минава през Ивайло/);
    expect(s("mesechni", {}).granica).toBeNull();
  });
  it("полетата следват вида клиент", () => {
    const k = (vid: string) => s("ai_instalacia", { klient_vid: vid }).vidimi.map((p) => p.klyuch);
    expect(k("targovec")).toContain("klient_eik");
    expect(k("firma_es")).not.toContain("klient_eik");
    expect(k("firma_es")).toContain("klient_darzhava");
  });
  it("грешна стойност се вижда, празната не е грешка за записа", () => {
    expect(s("ai_instalacia", { klient_imeil: "няма" }).greshni).toHaveProperty("klient_imeil");
    expect(s("ai_instalacia", {}).greshni).toEqual({});
  });
});

it("картонът попълва само празното", () => {
  const k = { ime: "Иван Примеров", firma: "„Пример“ ЕООД", imeil: "a@example.com", telefon: "0888 000 000" };
  expect(otKarton(k, { klient_vid: "targovec", klient_imeil: "b@example.com" })).toEqual({ klient_ime: "„Пример“ ЕООД", klient_predstavlyavasht: "Иван Примеров", klient_telefon: "0888 000 000" });
  expect(otKarton(k, { klient_vid: "fizichesko_lice" }).klient_ime).toBe("Иван Примеров");
});

it("„Решения по подразбиране“ показва всяко число, което влиза в договорите", () => {
  const vsichko = JSON.stringify(RESHENIA);
  for (const [k, v] of Object.entries(STOINOSTI_TEKST)) expect(vsichko, k).toContain(v);
});

it("друг картон: от стария клиент не остава нищо, и вписаното на ръка", () => {
  const a = { ime: "Иван Примеров", firma: "„Първа“ ЕООД", imeil: "a@example.com", telefon: "0888 000 000" };
  const b = { ime: "Мария Примерова", firma: "„Втора“ ООД", imeil: "", telefon: "0888 000 001" };
  const d = { klient_vid: "targovec", ...otKarton(a, { klient_vid: "targovec" }), klient_adres: "Русе", klient_eik: "000000001", klient_dds_nomer: "BG000000001", vies_proveren: true, vies_data: "2026-12-20", klient_dlazhnost: "изпълнителен директор", lice_kontakt: "Иван", cena_neto: 2500 };
  expect({ ...d, ...smeniKarton(a, b, d) }).toEqual({ klient_vid: "targovec", klient_ime: "„Втора“ ООД", klient_predstavlyavasht: "Мария Примерова", klient_imeil: "", klient_telefon: "0888 000 001", klient_adres: "", klient_eik: "", klient_dds_nomer: "", vies_proveren: false, vies_data: "", klient_dlazhnost: "управител", lice_kontakt: "", cena_neto: 2500 });
  expect({ ...d, ...smeniKarton(a, null, d) }).toMatchObject({ klient_ime: "", klient_imeil: "", klient_adres: "", klient_eik: "", cena_neto: 2500 });
  expect(smeniKarton(a, b, { ...d, klient_imeil: "na-raka@example.com" })).toMatchObject({ klient_imeil: "" });
  // само каквото има: непознато поле сървърът отхвърля
  expect(smeniKarton(a, null, { klient_vid: "targovec" })).toEqual({});
  // видът е сменен след закачането
  expect(smeniKarton(a, null, { ...d, klient_vid: "fizichesko_lice" })).toMatchObject({ klient_ime: "" });
  // първо закачане: вписаното преди това стои
  expect(smeniKarton(null, a, { klient_vid: "targovec", klient_eik: "000000001" })).toEqual(otKarton(a, { klient_vid: "targovec" }));
});
