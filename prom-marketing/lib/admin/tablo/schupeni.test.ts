// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { narediModel, type TabloModel } from "./model";
import { smetniPari } from "./pari";
import { PRIMERNO_SEGA as SEGA, primerniDanni } from "./primer.fixture";
import { smetniReklama } from "./reklama";
import type { MetaRed, VhodTablo } from "./tipove";

/** Нарочно счупени данни: една част пада, всичко друго трябва да се сметне както преди. */
const CHASTI = ["reka", "purvo", "dnes", "pari", "prodazhbi", "dostavka", "zadalzheniya", "povtaryashto", "poDni", "reklama", "ekip", "eli", "ritam"] as const satisfies readonly (keyof TabloModel)[];
const padnali = (m: TabloModel) => CHASTI.filter((k) => m[k] === null);
const otrova = [null] as never;

describe("по една нарочно счупена част", () => {
  let log: ReturnType<typeof vi.spyOn>;
  beforeEach(() => void (log = vi.spyOn(console, "error").mockImplementation(() => {})));
  afterEach(() => void vi.restoreAllMocks());

  const sluchai: [string, Partial<VhodTablo>, (typeof CHASTI)[number][]][] = [
    ["проекти с празен ред", { proekti: otrova }, ["dostavka"]],
    ["фактури с празен ред", { fakturi: otrova }, ["pari"]],
    ["разходи с празен ред", { razhodi: otrova }, ["pari"]],
    ["GPS с празен ред", { gps: otrova }, ["povtaryashto"]],
    ["абонаменти с празен ред", { abonamenti: otrova }, ["povtaryashto"]],
    ["екип с липсващи полета", { ekip: {} as never }, ["ekip"]],
    ["кредити с липсващи полета", { pari: {} as never }, ["zadalzheniya"]],
  ];
  it.each(sluchai)("%s", (_, x, ochakvano) => {
    const zdrav = narediModel(primerniDanni("obichaen"));
    const m = narediModel({ ...primerniDanni("obichaen"), ...x });
    expect(padnali(m)).toEqual(ochakvano);
    expect(log).toHaveBeenCalledTimes(1);
    expect(m.zaglavie.vid).toBe("tesnina");
    for (const k of CHASTI) if (!ochakvano.includes(k) && k !== "purvo" && k !== "reka") expect(m[k]).toEqual(zdrav[k]);
    expect(m.reka?.broi).toEqual(zdrav.reka?.broi);
  });
  it("отчет от Meta с празен ред гаси рекламата и парите (там е разходът ѝ), не продажбите", () => {
    expect(padnali(narediModel({ ...primerniDanni("obichaen"), meta: otrova }))).toEqual(["pari", "reklama"]);
  });
  it("„Първо направи“ казва какво не се е заредило, вместо да мълчи", () => {
    expect(narediModel(primerniDanni("obichaen")).purvoBez).toEqual([]);
    const m = narediModel({ ...primerniDanni("obichaen"), greshki: ["contacts", "invoices", "manual_review"] });
    expect(m.purvoBez).toEqual(["обажданията", "фактурите", "ръчната проверка", "офертите"]);
    expect(m.purvo!.map((r) => r.kluch)).not.toContain("chuvane");
    const bez = narediModel({ ...primerniDanni("obichaen"), moiNovi: null, pari: null });
    expect(bez.purvoBez).toEqual(["новите лийдове", "падежите"]);
    expect(bez.purvo!.map((r) => r.kluch)).not.toContain("novi");
  });
});

describe("един ред и нула", () => {
  const v = primerniDanni("prazno");
  const edin = { ...primerniDanni("obichaen").kontakti[0], created_at: SEGA.toISOString(), stage: "lead" as const };
  it("един контакт: реката има една точка, без тесен участък и без NaN", () => {
    const m = narediModel({ ...v, kontakti: [edin] });
    expect(m.reka!.broi).toEqual([1, 0, 0, 0, 0]);
    expect(m.reka!.tesnina).toBeNull();
    expect([m.prodazhbi!.aktivni, m.poDni!.obshto]).toEqual([1, 1]);
    expect(JSON.stringify(m)).not.toMatch(/NaN|Infinity/);
  });
  it("едно плащане от нула евро не е движение и маржът е нула", () => {
    const p = smetniPari({ sega: SEGA, fakturi: [], razhodi: [], meta: [], plashtaniya: [{ invoice_id: null, amount: 0, paid_at: "2026-12-10", created_at: "2026-12-10", match_status: "matched" }] });
    expect([p.imaDvizhenie, p.marzhPct, p.polucheni]).toEqual([false, 0, 0]);
  });
});

describe("около Нова година", () => {
  const m = (report_date: string): MetaRed => ({ report_date, spend: 10, leads: 2, cpl: null, currency: "EUR" });
  it("рекламата не показва седмици преди 1 януари: заявката не ги носи", () => {
    const r = smetniReklama([m("2027-01-03"), m("2027-01-09")], new Date("2027-01-10T10:00:00Z"));
    expect(r.period).toBe("от 1 януари");
    expect(r.sedmici.map((s) => [s.kratko.replaceAll("\u00a0", " "), s.razhod])).toEqual([["1 яну", 10], ["4 яну", 10]]);
    expect(r.razhod).toBe(20);
    expect(smetniReklama([m("2027-01-28")], new Date("2027-01-28T10:00:00Z")).period).toBe("последните 28 дни");
    expect(smetniReklama([], SEGA).sedmici).toHaveLength(4);
  });
  it("плащането в полунощ на 31 декември остава в декември и колоните дават сбора", () => {
    const pl = (paid_at: string) => ({ invoice_id: null, amount: 100, paid_at, created_at: paid_at, match_status: "matched" });
    const kraj = new Date(2026, 11, 31, 23, 50);
    const p = smetniPari({ sega: kraj, fakturi: [], razhodi: [], meta: [], plashtaniya: [pl(kraj.toISOString()), pl("2026-12-31T21:59:00Z")] });
    expect(p.meseci.reduce((s, x) => s + x.polucheni, 0)).toBe(p.polucheni);
    expect(p.meseci[0].polucheni).toBe(0);
  });
});
