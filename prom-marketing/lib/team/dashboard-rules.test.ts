import { describe, expect, it } from "vitest";
import { buildDashboard, dashPeriod, parseDashPeriod, parseGrupirane, proizhodOtIzvor, type DashSreshtaVhod, type DashVhod } from "./dashboard-rules";
import type { NapredakActivity } from "./napredak-rules";
import type { Buker } from "./sreshti-filtar-rules";
import type { DashChovek } from "./dashboard-types";

// Четвъртък 10.12.2026, 14:00 София (зима, UTC+2).
const NOW = new Date("2026-12-10T12:00:00Z");

describe("parseDashPeriod", () => {
  it("познатите ключове минават, непознатото → 7d, „izbor“ не идва от ?p=", () => {
    expect(parseDashPeriod("30d")).toBe("30d");
    expect(parseDashPeriod(["mesec", "x"])).toBe("mesec");
    expect(parseDashPeriod("izbor")).toBe("7d");
    expect(parseDashPeriod("боклук")).toBe("7d");
    expect(parseDashPeriod(null)).toBe("7d");
  });
});

describe("dashPeriod", () => {
  it("dnes: от полунощ до сега; преди — вчера до същия час", () => {
    const p = dashPeriod({ p: "dnes", now: NOW });
    expect(p.key).toBe("dnes");
    expect(p.sega).toEqual({ from: "2026-12-09T22:00:00.000Z", to: NOW.toISOString(), toEnd: "2026-12-10T21:59:59.999Z", otDen: "2026-12-10", doDen: "2026-12-10", dni: 1 });
    expect(p.predi.otDen).toBe("2026-12-09");
    expect(p.predi.to).toBe("2026-12-09T12:00:00.000Z");
    expect(p.predi.toEnd).toBe("2026-12-09T21:59:59.999Z");
    expect(p.opisanie).toBe("чт 10 дек");
    expect(p.opisaniePredi).toBe("ср 9 дек · до 14:00");
  });

  it("vchera: цял вчерашен ден срещу онзиден", () => {
    const p = dashPeriod({ p: "vchera", now: NOW });
    expect(p.sega.otDen).toBe("2026-12-09");
    expect(p.sega.to).toBe(p.sega.toEnd);
    expect(p.predi.otDen).toBe("2026-12-08");
    expect(p.predi.dni).toBe(1);
  });

  it("7d / 30d / 90d: последните N дни с днес; преди — N дни до същия час", () => {
    const p7 = dashPeriod({ p: "7d", now: NOW });
    expect([p7.sega.otDen, p7.sega.doDen, p7.sega.dni]).toEqual(["2026-12-04", "2026-12-10", 7]);
    expect(p7.sega.from).toBe("2026-12-03T22:00:00.000Z");
    expect(p7.sega.to).toBe(NOW.toISOString());
    expect([p7.predi.otDen, p7.predi.doDen, p7.predi.dni]).toEqual(["2026-11-27", "2026-12-03", 7]);
    // Днес е недовършен → и 3.12 се реже на същия час (14:00 по София).
    expect(p7.predi.to).toBe("2026-12-03T12:00:00.000Z");
    expect(p7.opisanie).toBe("4 – 10 дек");
    expect(p7.opisaniePredi).toBe("27 ное – 3 дек · до 14:00");

    const p30 = dashPeriod({ p: "30d", now: NOW });
    expect([p30.sega.otDen, p30.predi.otDen, p30.predi.doDen, p30.predi.dni]).toEqual(["2026-11-11", "2026-10-12", "2026-11-10", 30]);
    // 12.10 е още лятно време (UTC+3).
    expect(p30.predi.from).toBe("2026-10-11T21:00:00.000Z");

    const p90 = dashPeriod({ p: "90d", now: NOW });
    expect([p90.sega.otDen, p90.sega.dni, p90.predi.otDen, p90.predi.doDen]).toEqual(["2026-09-12", 90, "2026-06-14", "2026-09-11"]);
  });

  it("mesec: от 1-во до сега срещу миналия месец до същия ден и час", () => {
    const p = dashPeriod({ p: "mesec", now: NOW });
    expect([p.sega.otDen, p.sega.doDen, p.sega.dni]).toEqual(["2026-12-01", "2026-12-10", 10]);
    expect([p.predi.otDen, p.predi.doDen]).toEqual(["2026-11-01", "2026-11-10"]);
    expect(p.predi.to).toBe("2026-11-10T12:00:00.000Z");
    expect(p.opisanie).toBe("1 – 10 дек");
    expect(p.opisaniePredi).toBe("1 – 10 ное · до 14:00");
  });

  it("mesec на 31-ви: по-краткият минал месец е целият", () => {
    const p = dashPeriod({ p: "mesec", now: new Date("2027-03-31T10:00:00Z") });
    expect([p.predi.otDen, p.predi.doDen, p.predi.dni]).toEqual(["2027-02-01", "2027-02-28", 28]);
    expect(p.predi.to).toBe(p.predi.toEnd);
    expect(p.opisaniePredi).toBe("февруари");
  });

  it("minal: целият минал месец срещу по-миналия", () => {
    const p = dashPeriod({ p: "minal", now: NOW });
    expect([p.sega.otDen, p.sega.doDen, p.sega.dni]).toEqual(["2026-11-01", "2026-11-30", 30]);
    expect(p.sega.from).toBe("2026-10-31T22:00:00.000Z");
    expect(p.sega.to).toBe("2026-11-30T21:59:59.999Z");
    expect([p.predi.otDen, p.predi.doDen, p.predi.dni]).toEqual(["2026-10-01", "2026-10-31", 31]);
    expect(p.predi.from).toBe("2026-09-30T21:00:00.000Z");
    // 31.10: зимно време — краят е 22:00 UTC − 1 ms.
    expect(p.predi.toEnd).toBe("2026-10-31T21:59:59.999Z");
    expect(p.opisanie).toBe("ноември");
    expect(p.opisaniePredi).toBe("октомври");
  });

  it("izbor: ?ot=&do= печели над ?p=; преди — същият брой дни", () => {
    const p = dashPeriod({ p: "dnes", ot: "2026-11-20", do: "2026-11-26", now: NOW });
    expect(p.key).toBe("izbor");
    expect(p.label).toBe("Свой период");
    expect([p.sega.otDen, p.sega.doDen, p.sega.dni]).toEqual(["2026-11-20", "2026-11-26", 7]);
    expect(p.sega.to).toBe(p.sega.toEnd);
    expect([p.predi.otDen, p.predi.doDen]).toEqual(["2026-11-13", "2026-11-19"]);
  });

  it("izbor: бъдещият край се реже до днес (до сега); обърнатите дати → ?p=", () => {
    const p = dashPeriod({ ot: "2026-12-08", do: "2026-12-20", now: NOW });
    expect([p.key, p.sega.doDen, p.sega.dni, p.sega.to]).toEqual(["izbor", "2026-12-10", 3, NOW.toISOString()]);
    expect(dashPeriod({ p: "30d", ot: "2026-12-08", do: "2026-12-01", now: NOW }).key).toBe("30d");
    expect(dashPeriod({ p: "30d", ot: "2026-02-31", do: "2026-03-01", now: NOW }).key).toBe("30d");
    // Без таван (15.12.2026): дългият период стига до началото на бизнеса, но не по-назад от него.
    const dalag = dashPeriod({ ot: "2024-01-01", do: "2026-12-01", nachalo: "2025-01-10", now: NOW });
    expect([dalag.sega.otDen, dalag.sega.doDen, dalag.sega.dni]).toEqual(["2025-01-10", "2026-12-01", 691]);
  });

  it("izbor: долната граница е началото на бизнеса (?ot=1900-01-01 не прави 46 000 дни)", () => {
    const p = dashPeriod({ ot: "1900-01-01", do: "2026-12-15", now: NOW });
    expect([p.sega.otDen, p.sega.doDen]).toEqual(["2026-05-23", "2026-12-10"]);
    expect(dashPeriod({ ot: "1900-01-01", do: "2026-12-15", nachalo: "2026-06-01", now: NOW }).sega.otDen).toBe("2026-06-01");
    // целият период преди началото → един ден: началото
    const predi = dashPeriod({ ot: "1900-01-01", do: "1950-01-01", now: NOW });
    expect([predi.sega.otDen, predi.sega.doDen, predi.sega.dni]).toEqual(["2026-05-23", "2026-05-23", 1]);
    // в рамките на бизнеса — непокътнат
    expect(dashPeriod({ ot: "2026-06-01", do: "2026-06-30", now: NOW }).sega.otDen).toBe("2026-06-01");
  });

  it("vsichko: от първия запис до сега; преди — същият брой дни преди него", () => {
    const p = dashPeriod({ p: "vsichko", nachalo: "2026-05-23", now: NOW });
    expect(p.key).toBe("vsichko");
    expect(p.label).toBe("От началото");
    expect([p.sega.otDen, p.sega.doDen, p.sega.dni, p.sega.to]).toEqual(["2026-05-23", "2026-12-10", 202, NOW.toISOString()]);
    expect([p.predi.doDen, p.predi.dni]).toEqual(["2026-05-22", 202]);
    // без подадено начало — подразбирането; бъдещото начало → днес
    expect(dashPeriod({ p: "vsichko", now: NOW }).sega.otDen).toBe("2026-05-23");
    expect(dashPeriod({ p: "vsichko", nachalo: "2027-01-01", now: NOW }).sega.otDen).toBe("2026-12-10");
    expect(parseDashPeriod("vsichko")).toBe("vsichko");
  });

  it("смяната на часа (25.10.2026): денят е 25 часа, ключовете и броят дни са верни", () => {
    const v = dashPeriod({ p: "vchera", now: new Date("2026-10-26T10:00:00Z") });
    expect(v.sega.otDen).toBe("2026-10-25");
    expect(v.sega.from).toBe("2026-10-24T21:00:00.000Z");
    expect(v.sega.toEnd).toBe("2026-10-25T21:59:59.999Z");
    const w = dashPeriod({ p: "7d", now: new Date("2026-10-27T10:00:00Z") });
    expect([w.sega.otDen, w.sega.doDen, w.sega.dni]).toEqual(["2026-10-21", "2026-10-27", 7]);
    expect(w.sega.from).toBe("2026-10-20T21:00:00.000Z");
    expect([w.predi.otDen, w.predi.doDen, w.predi.dni]).toEqual(["2026-10-14", "2026-10-20", 7]);
    // и пролетта: 28.03.2027 започва в 22:00 UTC предния ден
    const m = dashPeriod({ p: "vchera", now: new Date("2027-03-29T10:00:00Z") });
    expect(m.sega.from).toBe("2027-03-27T22:00:00.000Z");
    expect(m.sega.toEnd).toBe("2027-03-28T20:59:59.999Z");
  });
});

describe("parseGrupirane", () => {
  it("изричното печели, иначе по броя дни", () => {
    expect(parseGrupirane("mesec", 7)).toBe("mesec");
    expect(parseGrupirane(["sedmica"], 7)).toBe("sedmica");
    expect(parseGrupirane("боклук", 7)).toBe("den");
    expect(parseGrupirane(null, 31)).toBe("den");
    expect(parseGrupirane(null, 32)).toBe("sedmica");
    expect(parseGrupirane(undefined, 120)).toBe("sedmica");
    expect(parseGrupirane(null, 121)).toBe("mesec");
  });
});

describe("proizhodOtIzvor", () => {
  it.each([
    ["meta_lead", "reklama"],
    [" META_LEAD ", "reklama"],
    ["uebinar", "uebinar"],
    ["uebinar_0312", "uebinar"],
    ["tombola_uebinar", "uebinar"],
    ["razgovor", "uebinar"],
    ["voice_agent", "eli"],
    ["voice", "eli"],
    ["website_form", "sait"],
    ["booking_site", "sait"],
    ["cal_booking", "sait"],
    ["konsultacia", "sait"],
    ["programa", "sait"],
    ["akademia", "sait"],
    ["site_chatbot", "sait"],
    ["sait_landing", "sait"],
    ["ekip_ruchno", "ruchno"],
    ["hermes", "drugo"],
    ["", "drugo"],
    [null, "drugo"],
  ] as const)("%s → %s", (src, want) => {
    expect(proizhodOtIzvor(src)).toBe(want);
  });
});

// ── Сценарият: седмица 4–10 декември ────────────────────────────────────────

const SEZER = "Сезер Дурмуш";
const GEORGI = "Георги Мандаджиев";

const HORA: DashChovek[] = [
  { key: "ivailo", name: "Ивайло", role: "owner", memberId: null, active: true },
  { key: "sezer", name: SEZER, role: "setter", memberId: "m1", active: true },
  { key: "georgi", name: GEORGI, role: "sales", memberId: "m2", active: true },
  { key: "dimitar", name: "Димитър", role: "setter", memberId: "m3", active: false },
  { key: "teo", name: "Тео", role: "sales", memberId: "m4", active: false },
];

const B: Record<string, Buker> = {
  sezer: { vid: "chovek", param: "sezer", ime: SEZER, memberId: "m1" },
  ivailo: { vid: "ivailo", param: "ivailo", ime: "Ивайло", memberId: null },
  sam: { vid: "sam", param: "sam", ime: "Сам", memberId: null },
  eli: { vid: "eli", param: "eli", ime: "Ели", memberId: null },
};

function call(contact: string, at: string, outcome: string | null, by = SEZER): NapredakActivity {
  return { contact_id: contact, activity_type: "call", occurred_at: at, created_at: at, created_by: by, metadata: outcome ? { team: true, outcome } : { team: true } };
}

function sr(p: Partial<DashSreshtaVhod> & Pick<DashSreshtaVhod, "id" | "createdAt" | "scheduledAt" | "buker">): DashSreshtaVhod {
  return { moved: false, status: "", izhod: null, closerKey: "georgi", produkt: "programa", proizhod: "reklama", ...p };
}

const AKT: NapredakActivity[] = [
  // преди
  call("c7", "2026-12-01T09:00:00Z", "talked", "Ивайло"),
  call("c10", "2026-11-28T09:00:00Z", "no_answer"),
  call("c10", "2026-11-29T09:00:00Z", "talked"),
  // сега — Сезер
  call("c1", "2026-12-08T08:00:00Z", "no_answer"),
  call("c1", "2026-12-08T10:00:00Z", "talked"), // follow-up
  call("c2", "2026-12-08T09:00:00Z", "not_interested"),
  call("c3", "2026-12-09T09:00:00Z", "dq"),
  call("c4", "2026-12-09T10:00:00Z", null),
  // „Записах среща“: стои с датата на срещата, работата е от 09.12
  { contact_id: "c5", activity_type: "meeting", occurred_at: "2026-12-12T09:00:00Z", created_at: "2026-12-09T11:00:00Z", created_by: SEZER, metadata: { team: true, outcome: "meeting" } },
  call("c6", "2026-12-10T08:00:00Z", "sent_to_webinar"),
  call("c7", "2026-12-10T09:00:00Z", "no_answer"), // follow-up — Ивайло го е търсил на 01.12
  // сега — Ивайло; автоматиката не се брои
  call("c8", "2026-12-05T09:00:00Z", "no_answer", "Ивайло"),
  call("c9", "2026-12-06T09:00:00Z", "talked", "hermes"),
];

const SRESHTI: DashSreshtaVhod[] = [
  sr({ id: "b1", createdAt: "2026-12-04T10:00:00Z", scheduledAt: "2026-12-05T10:00:00Z", buker: B.sezer, izhod: "zatvorena" }),
  sr({ id: "b2", createdAt: "2026-12-05T10:00:00Z", scheduledAt: "2026-12-06T10:00:00Z", buker: B.sezer, izhod: "no_show" }),
  sr({ id: "b3", createdAt: "2026-12-06T10:00:00Z", scheduledAt: "2026-12-08T10:00:00Z", buker: B.sam, izhod: "oferta", closerKey: null, produkt: "ai_avtomatizacii", proizhod: "sait" }),
  sr({ id: "b4", createdAt: "2026-12-07T10:00:00Z", scheduledAt: "2026-12-09T10:00:00Z", buker: B.eli, produkt: null, proizhod: "eli" }),
  sr({ id: "b5", createdAt: "2026-12-09T11:00:00Z", scheduledAt: "2026-12-10T15:00:00Z", buker: B.sezer, proizhod: "uebinar" }),
  sr({ id: "b6", createdAt: "2026-12-08T10:00:00Z", scheduledAt: "2026-12-09T12:00:00Z", buker: B.sezer, izhod: "otmenena" }),
  sr({ id: "b7", createdAt: "2026-12-04T11:00:00Z", scheduledAt: "2026-12-07T10:00:00Z", buker: B.sezer, moved: true }),
  sr({ id: "b8", createdAt: "2026-11-30T10:00:00Z", scheduledAt: "2026-12-02T10:00:00Z", buker: B.sezer, izhod: "provedena" }),
  sr({ id: "b9", createdAt: "2026-11-29T10:00:00Z", scheduledAt: "2026-12-01T10:00:00Z", buker: B.ivailo, izhod: "no_show", closerKey: null, proizhod: "drugo" }),
  sr({ id: "b10", createdAt: "2026-12-10T09:00:00Z", scheduledAt: "2026-12-20T10:00:00Z", buker: B.ivailo, closerKey: null }),
];

const VHOD: DashVhod = {
  hora: HORA,
  aktivnosti: AKT,
  teamNames: [SEZER, GEORGI, "Димитър", "Тео"],
  sreshti: SRESHTI,
  liidove: [
    { id: "L1", createdAt: "2026-12-04T09:00:00Z", produkt: "ai_avtomatizacii", proizhod: "sait" },
    { id: "L2", createdAt: "2026-12-08T09:00:00Z", produkt: "programa", proizhod: "reklama" },
    { id: "L3", createdAt: "2026-12-10T08:00:00Z", produkt: null, proizhod: "drugo" },
    { id: "L4", createdAt: "2026-11-28T09:00:00Z", produkt: "programa", proizhod: "reklama" },
  ],
  sdelki: [
    { at: "2026-12-08T12:00:00Z", contactId: "c20", personKey: "georgi", amount: 1500 },
    { at: "2026-12-09T12:00:00Z", contactId: "c21", personKey: "georgi", amount: null },
    { at: "2026-11-30T12:00:00Z", contactId: "c24", personKey: "georgi", amount: 900 },
  ],
  oferti: [
    { at: "2026-12-07T12:00:00Z", contactId: "c22", personKey: "georgi" },
    { at: "2026-12-09T12:00:00Z", contactId: "c23", personKey: "ivailo" },
  ],
};

const PERIOD = dashPeriod({ p: "7d", now: NOW });
const D = buildDashboard(VHOD, { period: PERIOD, now: NOW, vizhdaPari: () => true });
const kpiOf = (d: typeof D, k: string) => d.kpi.find((x) => x.key === k)!;

describe("buildDashboard · горният ред", () => {
  it("числата, сравнението и поясненията", () => {
    expect(D.kpi.map((k) => k.key)).toEqual(["liidove", "nabirania", "vdignali", "zapisani", "showup", "sdelki"]);
    expect(kpiOf(D, "liidove")).toMatchObject({ value: 3, predi: 1, delta: 200, vid: "broi", poyasnenie: "🏢 1 · 🎓 1", label: "Нови лийдове" });
    // 8 на Сезер + 1 на Ивайло; hermes не се брои
    expect(kpiOf(D, "nabirania")).toMatchObject({ value: 9, predi: 3, delta: 200 });
    // вдигнали 5 от 8 с изход = 63 %; преди 2 от 3 = 67 % → −4 пункта
    expect(kpiOf(D, "vdignali")).toMatchObject({ vid: "procent", value: 63, predi: 67, delta: -4, poyasnenie: "5 от 8 набирания" });
    expect(kpiOf(D, "zapisani")).toMatchObject({ value: 7, predi: 2, delta: 250, poyasnenie: "от екипа 5 · сами 1 · Ели 1" });
    expect(kpiOf(D, "showup")).toMatchObject({ value: 67, predi: 50, delta: 17, poyasnenie: "2 дошли от 3 с ясен изход" });
    expect(kpiOf(D, "sdelki")).toMatchObject({ value: 2, predi: 1, delta: 100 });
    expect(D.kpi.every((k) => k.nagoreEDobre)).toBe(true);
    expect(D.smetnatoV).toBe(NOW.toISOString());
  });

  it("delta е null при нула преди", () => {
    const d = buildDashboard({ ...VHOD, liidove: VHOD.liidove.filter((l) => l.id !== "L4") }, { period: PERIOD, now: NOW, vizhdaPari: () => true });
    expect(kpiOf(d, "liidove")).toMatchObject({ value: 3, predi: 0, delta: null });
  });

  it("ръчните („➕ Нов лийд“) влизат в „Нови лийдове“ и се казват отделно — „ръчно N“", () => {
    const d = buildDashboard(
      { ...VHOD, liidove: [...VHOD.liidove, { id: "R1", createdAt: "2026-12-09T12:00:00Z", produkt: "ai_avtomatizacii", proizhod: "ruchno" }] },
      { period: PERIOD, now: NOW, vizhdaPari: () => true }
    );
    expect(kpiOf(d, "liidove")).toMatchObject({ value: 4, predi: 1, poyasnenie: "🏢 2 · 🎓 1 · ръчно 1" });
    // без ръчни — пояснението е както досега
    expect(kpiOf(D, "liidove").poyasnenie).not.toContain("ръчно");
  });
});

describe("buildDashboard · фунията и срещите", () => {
  it("фунията с % от предишната стъпка", () => {
    expect(D.funia.map((s) => [s.key, s.value, s.otPredishnata])).toEqual([
      ["nabirania", 9, null],
      ["vdignali", 5, 56],
      ["razgovori", 3, 60],
      ["zapisani", 7, null],
      ["provedeni", 2, 29],
      ["oferti", 2, 100],
      ["sdelki", 2, 100],
    ]);
  });

  it("преместената — само в „премествания“; отменената — извън графика; миналата без изход и бъдещата", () => {
    expect(D.sreshti).toEqual({ poGrafik: 5, provedeni: 2, neDoshli: 1, otmeneni: 1, premesteni: 1, bezIzhod: 1, predstoyat: 1, showRate: 67, showRatePredi: 50 });
  });

  it("идват ли — по произход, по записал, по продукт", () => {
    expect(D.poProizhod.map((r) => [r.key, r.sreshti, r.provedeni, r.neDoshli, r.bezIzhod, r.predstoyat, r.showRate])).toEqual([
      ["reklama", 2, 1, 1, 0, 0, 50],
      ["uebinar", 1, 0, 0, 0, 1, null],
      ["sait", 1, 1, 0, 0, 0, 100],
      ["eli", 1, 0, 0, 1, 0, null],
    ]);
    expect(D.poProizhod[0].label).toBe("Реклама · Meta форма");
    expect(D.poZapisvane.map((r) => [r.key, r.label, r.sreshti])).toEqual([
      ["sezer", SEZER, 3],
      ["eli", "Ели · гласов агент", 1],
      ["sam", "Сам · от сайта или линк", 1],
    ]);
    expect(D.poProdukt.map((r) => [r.key, r.label, r.sreshti])).toEqual([
      ["ai_avtomatizacii", "🏢 AI автоматизации", 1],
      ["programa", "🎓 Програма", 3],
      ["drugo", "Не личи", 1],
    ]);
  });
});

describe("buildDashboard · по дни", () => {
  it("7 дни по ден, най-новият първи, сборът", () => {
    expect(D.grupirane).toBe("den");
    expect(D.dni.map((r) => r.key)).toEqual(["2026-12-10", "2026-12-09", "2026-12-08", "2026-12-07", "2026-12-06", "2026-12-05", "2026-12-04"]);
    expect(D.dni[0].label).toBe("чт 10.12");
    const d8 = D.dni.find((r) => r.key === "2026-12-08")!;
    expect(d8).toMatchObject({ liidove: 1, liidovePrograma: 1, nabirania: 3, vdignali: 2, razgovori: 1, zapisani: 1, poGrafik: 1, provedeni: 1, sdelki: 1 });
    expect(D.dniObshto).toEqual({
      liidove: 3,
      liidoveB2b: 1,
      liidovePrograma: 1,
      liidoveDrugi: 1,
      nabirania: 9,
      vdignali: 5,
      razgovori: 3,
      zapisani: 7,
      poGrafik: 5,
      provedeni: 2,
      neDoshli: 1,
      sdelki: 2,
    });
  });

  it("по седмица: ключът е понеделникът, етикетът — покритите дни", () => {
    const d = buildDashboard(VHOD, { period: PERIOD, now: NOW, grupirane: "sedmica", vizhdaPari: () => true });
    expect(d.dni.map((r) => [r.key, r.label, r.nabirania])).toEqual([
      ["2026-12-07", "7 – 10 дек", 8],
      ["2026-11-30", "4 – 6 дек", 1],
    ]);
  });

  it("над 366 дни — винаги по месец, дори при ?gr=den", () => {
    const dalag = dashPeriod({ ot: "2025-01-01", do: "2026-12-10", nachalo: "2025-01-01", now: NOW });
    expect(dalag.sega.dni).toBeGreaterThan(366);
    const d = buildDashboard(VHOD, { period: dalag, now: NOW, grupirane: "den", vizhdaPari: () => true });
    expect(d.grupirane).toBe("mesec");
    expect(d.dni.length).toBe(24);
    // до година ?gr= печели
    const godina = dashPeriod({ ot: "2026-01-01", do: "2026-12-10", nachalo: "2025-01-01", now: NOW });
    expect(buildDashboard(VHOD, { period: godina, now: NOW, grupirane: "den", vizhdaPari: () => true }).grupirane).toBe("den");
  });

  it("по месец", () => {
    const d = buildDashboard(VHOD, { period: PERIOD, now: NOW, grupirane: "mesec", vizhdaPari: () => true });
    expect(d.dni.map((r) => [r.key, r.label])).toEqual([["2026-12", "декември"]]);
  });

  it("кратък период → 14 дни назад", () => {
    const d = buildDashboard(VHOD, { period: dashPeriod({ p: "dnes", now: NOW }), now: NOW, vizhdaPari: () => true });
    expect(d.dni).toHaveLength(14);
    expect(d.dni[13].key).toBe("2026-11-27");
    expect(d.kpi[1].value).toBe(2); // днес: две обаждания на Сезер
  });

  it("смяната на часа: обаждане в 00:30 на 25.10 е на 25.10", () => {
    const now = new Date("2026-10-27T10:00:00Z");
    const d = buildDashboard(
      { ...VHOD, aktivnosti: [call("x", "2026-10-24T21:30:00Z", "talked")], sreshti: [], liidove: [], sdelki: [], oferti: [] },
      { period: dashPeriod({ p: "7d", now }), now, vizhdaPari: () => true }
    );
    expect(d.dni.map((r) => r.key)).toEqual(["2026-10-27", "2026-10-26", "2026-10-25", "2026-10-24", "2026-10-23", "2026-10-22", "2026-10-21"]);
    expect(d.dni.find((r) => r.key === "2026-10-25")!.nabirania).toBe(1);
  });
});

describe("buildDashboard · отчетите (EOD)", () => {
  it("сетърите: follow-up, проценти, сборът", () => {
    expect(D.setteri.map((r) => r.chovek.key)).toEqual(["sezer", "ivailo"]);
    expect(D.setteri[0]).toMatchObject({
      nabirania: 8,
      vdignali: 5,
      razgovori: 3,
      followUp: 2,
      zapisani: 4,
      dq: 1,
      naUebinar: 1,
      vdignaliPct: 71,
      zapisvanePct: 80,
      showRate: 50,
      prediNabirania: 2,
      prediZapisani: 1,
    });
    expect(D.setteri[1]).toMatchObject({ nabirania: 1, vdignali: 0, zapisani: 1, vdignaliPct: 0, zapisvanePct: null, showRate: null, prediNabirania: 1, prediZapisani: 1 });
    expect(D.setteriObshto).toMatchObject({ nabirania: 9, vdignali: 5, followUp: 2, zapisani: 5, vdignaliPct: 63, zapisvanePct: 100, showRate: 50 });
  });

  it("неактивният сетър без работа не излиза; активният — винаги", () => {
    const d = buildDashboard({ ...VHOD, hora: HORA.map((h) => (h.key === "dimitar" ? { ...h, active: true } : h)) }, { period: PERIOD, now: NOW, vizhdaPari: () => true });
    expect(d.setteri.find((r) => r.chovek.key === "dimitar")).toMatchObject({ nabirania: 0, vdignaliPct: null });
    expect(D.setteri.find((r) => r.chovek.key === "dimitar")).toBeUndefined();
  });

  it("напусналият с работа само в предишния период не е ред; активният с такава работа — е", () => {
    // 30.11 е в предишния прозорец на 7d (27.11 – 3.12).
    const stari = [...AKT, call("c-star", "2026-11-30T09:00:00Z", "no_answer", "Димитър")];
    const d = buildDashboard({ ...VHOD, aktivnosti: stari }, { period: PERIOD, now: NOW, vizhdaPari: () => true });
    expect(d.setteri.find((r) => r.chovek.key === "dimitar")).toBeUndefined();
    const aktiven = buildDashboard(
      { ...VHOD, aktivnosti: stari, hora: HORA.map((h) => (h.key === "dimitar" ? { ...h, active: true, role: "sales" as const } : h)) },
      { period: PERIOD, now: NOW, vizhdaPari: () => true }
    );
    expect(aktiven.setteri.find((r) => r.chovek.key === "dimitar")).toMatchObject({ nabirania: 0, prediNabirania: 1 });
  });

  it("клоузърите: по кой води, оферти и сделки по датата им, сборът", () => {
    expect(D.closeri.map((r) => r.chovek.key)).toEqual(["georgi", "ivailo"]);
    expect(D.closeri[0]).toMatchObject({ poGrafik: 4, provedeni: 1, neDoshli: 1, otmeneni: 1, bezIzhod: 1, predstoyat: 1, dq: 0, oferti: 1, sdelki: 2, showRate: 50, closeRate: null, stoinost: 1500 });
    expect(D.closeri[1]).toMatchObject({ poGrafik: 1, provedeni: 1, oferti: 1, sdelki: 0, showRate: 100, closeRate: 0, stoinost: 0 });
    expect(D.closeriObshto).toMatchObject({ poGrafik: 5, provedeni: 2, neDoshli: 1, otmeneni: 1, oferti: 2, sdelki: 2, showRate: 67, closeRate: 100, stoinost: 1500 });
    expect(D.imaPari).toBe(true);
  });

  it("парите: който не ги вижда, получава null", () => {
    const d = buildDashboard(VHOD, { period: PERIOD, now: NOW, vizhdaPari: () => false });
    expect(d.closeri.every((r) => r.stoinost === null)).toBe(true);
    expect(d.closeriObshto?.stoinost).toBeNull();
    expect(d.imaPari).toBe(false);
    const samoGeorgi = buildDashboard(VHOD, { period: PERIOD, now: NOW, vizhdaPari: (c) => c.key === "georgi" });
    expect(samoGeorgi.closeri.map((r) => r.stoinost)).toEqual([1500, null]);
    // Частичен сбор под „Общо“ лъже → сбор има само когато се виждат парите на всички редове.
    expect(samoGeorgi.closeriObshto?.stoinost).toBeNull();
  });

  it("падащият списък: собственикът първи, после по име", () => {
    expect(D.hora.map((h) => h.key)).toEqual(["ivailo", "georgi", "sezer"]);
    expect(D.kto).toBeNull();
  });
});

describe("buildDashboard · ?kto=", () => {
  it("сетър: неговите обаждания и срещи; лийдовете не се пипат; таблиците остават целите", () => {
    const d = buildDashboard(VHOD, { period: PERIOD, now: NOW, kto: "sezer", vizhdaPari: () => true });
    expect(d.kto?.key).toBe("sezer");
    expect(kpiOf(d, "liidove").value).toBe(3);
    expect(kpiOf(d, "nabirania").value).toBe(8);
    expect(kpiOf(d, "vdignali").value).toBe(71);
    expect(kpiOf(d, "zapisani").value).toBe(4);
    expect(kpiOf(d, "sdelki").value).toBe(0);
    expect(d.sreshti).toMatchObject({ poGrafik: 3, provedeni: 1, neDoshli: 1, otmeneni: 1, predstoyat: 1, premesteni: 1, showRate: 50 });
    expect(d.dniObshto.liidove).toBe(3);
    expect(d.dniObshto.nabirania).toBe(8);
    expect(d.setteri).toHaveLength(2);
    expect(d.closeri).toHaveLength(2);
  });

  it("клоузър: срещите, които води; Ивайло — и тези без клоузър", () => {
    const g = buildDashboard(VHOD, { period: PERIOD, now: NOW, kto: "georgi", vizhdaPari: () => true });
    expect(kpiOf(g, "nabirania").value).toBe(0);
    expect(kpiOf(g, "zapisani").value).toBe(0);
    expect(g.sreshti.poGrafik).toBe(4);
    expect(kpiOf(g, "sdelki").value).toBe(2);
    const iv = buildDashboard(VHOD, { period: PERIOD, now: NOW, kto: "ivailo", vizhdaPari: () => true });
    expect(iv.sreshti.poGrafik).toBe(1); // b3 — без клоузър
    expect(kpiOf(iv, "zapisani").value).toBe(1); // b10
  });

  it("непознат човек → целият екип", () => {
    const d = buildDashboard(VHOD, { period: PERIOD, now: NOW, kto: "nikoi", vizhdaPari: () => true });
    expect(d.kto).toBeNull();
    expect(kpiOf(d, "nabirania").value).toBe(9);
  });
});

describe("buildDashboard · 🤝 в преговори (16.12.2026)", () => {
  it("брои се в проведените (show rate), не в DQ", () => {
    const s = [...SRESHTI, sr({ id: "b11", createdAt: "2026-12-06T10:00:00Z", scheduledAt: "2026-12-09T08:00:00Z", buker: B.sezer, izhod: "pregovori" })];
    const d = buildDashboard({ ...VHOD, sreshti: s }, { period: PERIOD, now: NOW, vizhdaPari: () => true });
    const g0 = D.closeri.find((r) => r.chovek.key === "georgi")!;
    const g = d.closeri.find((r) => r.chovek.key === "georgi")!;
    expect(g.provedeni).toBe(g0.provedeni + 1);
    expect(g.dq).toBe(g0.dq);
    expect(g.oferti).toBe(g0.oferti);
    expect(g.sdelki).toBe(g0.sdelki);
  });
});

it("„Кой е записал“: срещата от партньор е на името му", () => {
  const af: Buker = { vid: "afiliat", param: "afiliat-af1", ime: "Афилиейт Мария", memberId: null };
  const d = buildDashboard({ ...VHOD, sreshti: [...VHOD.sreshti, sr({ id: "af", createdAt: "2026-12-08T09:00:00Z", scheduledAt: "2026-12-09T09:00:00Z", izhod: "provedena", buker: af })] }, { period: PERIOD, now: NOW, vizhdaPari: () => true });
  expect(d.poZapisvane.find((r) => r.key === "afiliat-af1")).toMatchObject({ label: "Афилиейт Мария" });
  expect(kpiOf(d, "zapisani").poyasnenie).toContain("от афилиейти 1");
});
