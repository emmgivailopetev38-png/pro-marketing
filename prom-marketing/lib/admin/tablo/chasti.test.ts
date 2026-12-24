// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { izvodZaDenya, kogaSofia, narediPurvo, posledenLiid, smetniDnes } from "./dnes";
import { izvodBezSrok, podSrok, smetniDostavka } from "./dostavka";
import { bezEmodzhita } from "./ekip";
import { narediModel } from "./model";
import { smetniPari, smetniZadalzheniya } from "./pari";
import { PRIMERNO_SEGA as SEGA, primerniDanni } from "./primer.fixture";
import { smetniPoDni } from "./prodazhbi";
import { smetniReklama } from "./reklama";
import { smetniRitam } from "./ritam";
import type { FakturaRed, KontaktRed, MetaRed } from "./tipove";

const f = (x: Partial<FakturaRed>): FakturaRed => ({ id: "1", status: "sent", amount_gross: 100, due_date: null, issue_date: "2026-12-01", contact_id: null, invoice_type: "invoice", service_type: null, currency: "EUR", ...x });
const praznoPari = { sega: SEGA, fakturi: [], plashtaniya: [], razhodi: [], meta: [] };

describe("парите", () => {
  it("проформата не е приход, кредитното известие е с минус, неплатеното е остатъкът", () => {
    const p = smetniPari({
      ...praznoPari,
      fakturi: [f({ id: "a", amount_gross: 960, due_date: "2026-12-30" }), f({ id: "b", invoice_type: "proforma", amount_gross: 960 }), f({ id: "c", invoice_type: "credit_note", amount_gross: 60 })],
      plashtaniya: [{ invoice_id: "a", amount: 300, paid_at: "2026-12-10", created_at: "2026-12-10", match_status: "matched" }],
    });
    expect([p.prihod, p.neplateni, p.neplateniBroi, p.polucheni]).toEqual([900, 660, 1, 300]);
  });
  it("кофите са по закъснение спрямо падежа", () => {
    const p = smetniPari({ ...praznoPari, fakturi: ["2026-12-24", "2026-12-23", "2026-11-24", "2026-11-23", "2026-10-25", "2026-10-24", null].map((due_date, i) => f({ id: String(i), due_date })) });
    expect(p.kofi.map((k) => k.broi)).toEqual([2, 2, 2, 1]);
    expect(p.kofi[0].bezPadezh).toBe(1);
  });
  it("плащането около полунощ отива в месеца по София", () => {
    const pl = (paid_at: string) => ({ invoice_id: null, amount: 100, paid_at, created_at: paid_at, match_status: "matched" });
    const p = smetniPari({ ...praznoPari, plashtaniya: [pl("2026-11-30T22:30:00Z"), pl("2026-11-30T21:30:00Z"), pl("2026-12-28T10:00:00Z")] });
    expect([p.meseci[10].polucheni, p.meseci[11].polucheni]).toEqual([100, 100]);
    expect(p.minal).toEqual({ mesec: "ноември", polucheni: 100 });
  });
  it("през януари миналият месец е декември от предната година", () => {
    const p = smetniPari({ ...praznoPari, sega: new Date("2027-01-10T10:00:00Z"), plashtaniya: [{ invoice_id: null, amount: 50, paid_at: "2026-12-10", created_at: "2026-12-10", match_status: "matched" }] });
    expect(p.meseci).toHaveLength(1);
    expect([p.polucheni, p.minal?.polucheni, p.minal?.mesec]).toEqual([0, 50, "декември"]);
  });
});

describe("новогодишната нощ", () => {
  it("декември не се сравнява със самия себе си, когато в София вече е януари, а сървърът е в UTC", () => {
    vi.stubEnv("TZ", "UTC");
    const pl = (paid_at: string, amount: number) => ({ invoice_id: null, amount, paid_at, created_at: paid_at, match_status: "matched" });
    const p = smetniPari({ ...praznoPari, sega: new Date("2026-12-31T22:30:00Z"), plashtaniya: [pl("2026-12-10", 500), pl("2026-11-10", 300)] });
    vi.unstubAllEnvs();
    expect([p.tozi.mesec, p.tozi.polucheni, p.minal]).toEqual(["декември", 500, { mesec: "ноември", polucheni: 300 }]);
  });
});

describe("задълженията", () => {
  const u = (name: string, daysLeft: number, amount: number, date: string) => ({ debt: { name }, daysLeft, amount, date });
  const pari = (upcoming: unknown[]) => ({ ...primerniDanni("obichaen").pari!, upcoming }) as never;
  const V = { dnes: null, moiNovi: null, rachnaProverka: null, neplateni: null, proekti: null, chakatOtgovor: null };
  it("минал падеж не е „плащане до 7 дни“", () => {
    const m = narediModel({ ...primerniDanni("prazno"), pari: pari([u("Карта", -9, 100, "2026-12-15"), u("Кредит", -4, 200, "2026-12-20"), u("Лизинг", 4, 50, "2026-12-28")]) });
    const redove = m.purvo!.filter((r) => r.kluch.includes("padezhi")).map((r) => [r.broi, r.ime, r.pod.replaceAll("\u00a0", " "), !!r.losho]);
    expect(redove).toEqual([[2, "плащания с минал падеж", "300 €, провери дали са платени", true], [1, "плащане до 7 дни", "50 €, първо Лизинг на 28 дек", false]]);
    expect(m.zadalzheniya!.padezhi.map((p) => p.losho)).toEqual([true, true, false]);
  });
  it("без минали редът им го няма, а сборът до 7 дни е както преди", () => {
    const z = smetniZadalzheniya(pari([u("Лизинг", 4, 50, "2026-12-28"), u("Наем", 20, 70, "2027-01-13")]));
    expect([z.minaliBroi, z.do7Broi, z.do7Suma, z.do7Parvi?.ime]).toEqual([0, 1, 50, "Лизинг"]);
    expect(narediPurvo({ ...V, padezhi: { broi: 1, suma: 50, parvi: null, minali: { broi: 0, suma: 0 } } }).map((r) => r.kluch)).toEqual(["padezhi"]);
  });
});

describe("рекламата", () => {
  const m = (report_date: string, x: Partial<MetaRed> = {}): MetaRed => ({ report_date, spend: 10, leads: 2, cpl: null, currency: "EUR", ...x });
  it("валутите не се събират, седмица без отчет е дупка, а без лийдове няма цена", () => {
    const r = smetniReklama([m("2026-12-24"), m("2026-12-23", { leads: 0 }), m("2026-12-03", { leads: 0 }), m("2026-12-24", { currency: "USD", spend: 3 }), m("2026-12-24", { currency: "MIXED", spend: 900 }), m("2026-12-24", { spend: 900, raw: { audit_status: "archived_duplicate" } }), m("2026-11-26", { spend: 900 })], SEGA);
    expect([r.valuta, r.razhod, r.liidove, r.tsena]).toEqual(["EUR", 30, 2, 15]);
    expect(r.sedmici.map((s) => s.razhod)).toEqual([10, null, null, 20]);
    expect(r.sedmici.map((s) => s.tsena)).toEqual([null, null, null, 10]);
    expect(r.drugi).toEqual([{ valuta: "USD", razhod: 3 }]);
  });
  it("без отчети не измисля нули", () => expect(smetniReklama([], SEGA).ima).toBe(false));
});

describe("ритъмът", () => {
  it("денят и часът са по София, бележките не се броят", () => {
    const a = (occurred_at: string, activity_type = "call") => ({ occurred_at, activity_type, contact_id: "1" });
    // 23.12.2026 е сряда; 14:10 UTC е 16 ч. в София, 22:30 UTC е 0 ч. на следващия ден
    const r = smetniRitam([a("2026-12-23T14:10:00Z"), a("2026-12-23T14:40:00Z"), a("2026-12-23T22:30:00Z"), a("2026-12-23T14:10:00Z", "note")], SEGA);
    expect([r.obshto, r.izvan, r.broi[2][8]]).toEqual([3, 1, 2]);
    expect(r.vrah?.tekst).toBe("в сряда около 16 часа");
    expect(r.sega).toEqual({ red: 3, kolona: 4 });
  });
});

describe("лийдовете по дни", () => {
  const k = (created_at: string) => ({ created_at, source: "meta_lead" }) as KontaktRed;
  it("брои сушата до вчера и не губи нито един човек", () => {
    const r = smetniPoDni([k("2026-12-20T09:00:00Z"), k("2026-12-19T23:00:00Z"), k("2026-11-24T11:00:00Z")], SEGA);
    expect(r.sushaDni).toBe(3);
    expect([r.dni[0].obshto, r.dni[26].obshto, r.obshto]).toEqual([1, 2, 3]);
  });
  it("личният и ръчно вписаният контакт не прекъсват сушата", () => {
    const sami = [k("2026-12-18T13:00:00Z")], lichni = (["hermes", "manual"] as const).map((source) => ({ ...k("2026-12-24T04:56:00Z"), source }) as KontaktRed);
    const r = smetniPoDni([...sami, ...lichni], SEGA);
    expect([r.sushaDni, r.dnes, r.obshto, r.lichni]).toEqual([5, 0, 1, 2]);
    expect(posledenLiid([...sami, ...lichni], SEGA)).toBe(6);
    expect(posledenLiid(lichni, SEGA)).toBeNull();
  });
});

describe("днес", () => {
  it("срещата води към картона по имейл, иначе към „Срещи“", () => {
    const v = primerniDanni("obichaen");
    const d = smetniDnes(v);
    expect(d.dnes.map((s) => s.chas)).toEqual(["10:00", "14:00", "15:30", "17:00"]);
    expect(d.dnes[0].href).toBe("/admin/clients/k0");
    expect(smetniDnes({ ...v, kontakti: [] }).dnes[0].href).toBe("/admin/bookings");
    expect(izvodZaDenya(d)).toBe("Следва Калина Примерова в 14:00");
  });
  it("срещата, на която човекът не е дошъл, стои на оста, но не тече", () => {
    const sreshta = (status: string) => [{ id: "b", status, scheduled_at: "2026-12-24T10:10:00Z", attendee_name: "Иван", attendee_email: "x@primer.bg", business: "Фирма", meeting_url: null }];
    const d = (status: string) => smetniDnes({ sega: SEGA, kontakti: [], sreshti: sreshta(status) });
    expect(izvodZaDenya(d("confirmed"))).toBe("Сега си в среща: Иван");
    expect(izvodZaDenya(d("no_show"))).toBe("Човекът не дойде на срещата за днес");
    expect(d("no_show").dnes.map((s) => s.firma)).toEqual(["не се яви"]);
  });
  it("кога по София", () => {
    expect(["2026-12-24T12:00:00Z", "2026-12-24T22:30:00Z", "2026-12-23T08:00:00Z", "2026-12-15T08:00:00Z", "2026-12-28T09:00:00Z"].map((x) => kogaSofia(x, SEGA).replaceAll("\u00a0", " "))).toEqual(["днес 14:00", "утре 00:30", "вчера 10:00", "преди 9 дни", "28 дек 11:00"]);
  });
  it("„Първо направи“ показва само каквото има, до седем реда", () => {
    const v = { dnes: null, moiNovi: 0, rachnaProverka: 0, neplateni: { broi: 0, suma: 0 }, proekti: null, padezhi: null, chakatOtgovor: { oferti: 2, prezentacii: 0 } };
    expect(narediPurvo(v).map((r) => r.kluch)).toEqual(["oferti"]);
    expect(narediModel(primerniDanni("mnogo")).purvo).toHaveLength(7);
    expect(narediModel(primerniDanni("prazno")).purvo).toEqual([]);
  });
});

describe("предпазните блокове", () => {
  afterEach(() => void vi.restoreAllMocks());
  it("провалената заявка гаси само своята част", () => {
    const m = narediModel({ ...primerniDanni("obichaen"), greshki: ["payments"] });
    expect(m.pari).toBeNull();
    expect(m.reka?.broi[0]).toBe(220);
    expect(m.reka?.danni.pari).toBeNull();
    expect(m.zaglavie.vid).toBe("tesnina");
  });
  it("счупен ред не събаря таблото и оставя следа с име", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const m = narediModel({ ...primerniDanni("obichaen"), proekti: null as never });
    expect(m.dostavka).toBeNull();
    expect(m.prodazhbi).not.toBeNull();
    expect(log.mock.calls[0][0]).toContain("[tablo] доставката");
  });
  it("без контакти заглавието казва, че нещо липсва, а не „няма лийдове“", () => {
    expect(narediModel({ ...primerniDanni("obichaen"), kontakti: [], greshki: ["contacts"] }).zaglavie.vid).toBe("greshka");
  });
});

it("доставката: без записан срок не се твърди, че всичко е навреме", () => {
  const d = (...srokove: (string | null)[]) => smetniDostavka([], srokove.map((due_date) => ({ status: "in_progress", due_date, amount_gross: 100, title: "Сайт", started_at: "2026-12-01" })), SEGA);
  const dumi = (x: ReturnType<typeof d>) => [izvodBezSrok(x), podSrok(x)];
  expect(dumi(d(null, null, null)).map((x) => x?.replaceAll("\u00a0", " "))).toEqual(["3 проекта, нито един няма срок", "нито един няма срок"]);
  expect(dumi(d("2026-12-30", null)).map((x) => x?.replaceAll("\u00a0", " "))).toEqual(["2 проекта, 1 без срок", "1 е без срок"]);
  expect(dumi(d("2026-12-30"))).toEqual([null, "всичко е навреме"]);
  expect(dumi(d("2026-12-20", null))).toEqual([null, "минал или днес"]);
  expect(dumi(d())).toEqual([null, "няма активни проекти"]);
  expect(d(null).lenti[0]).toMatchObject({ ime: "Сайт", nachalo: "2026-12-01" });
});

it("екипът: поясненията са без емоджита, а смисълът им остава", () => {
  expect(["🏢 31 · 🎓 12 · ръчно 2", "5 от 8 набирания", "от екипа 5 · сами 1 · Ели 1", "📞 3 ✅", ""].map(bezEmodzhita)).toEqual(["за фирми 31, програма 12, ръчно 2", "5 от 8 набирания", "от екипа 5, сами 1, Ели 1", "3", ""]);
});

it("доставката: заглавието брои всички активни проекти, не само нарисуваните", () => {
  const d = narediModel(primerniDanni("mnogo")).dostavka!;
  expect(d.lenti).toHaveLength(d.aktivni);
});
