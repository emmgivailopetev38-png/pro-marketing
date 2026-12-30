import { describe, expect, it } from "vitest";
import {
  bookedByZaZapis,
  bukerEtiket,
  bukerNaSreshta,
  chipove,
  filtrirai,
  izhodNaSreshta,
  parseSreshtiFiltar,
  podrediSreshti,
  posledenZvanSled,
  setterDqSreshti,
  sreshtiHref,
  vidimaZa,
  zvanZaSreshta,
  type Buker,
  type SreshtaZaFiltar,
} from "./sreshti-filtar-rules";

const SEZER = { id: "afaa6e3d-00e6-46c0-9a9f-4e2b9dab63c5", slug: "sezer-durmush", full_name: "Сезер Дурмуш" };
const TEO = { id: "434b6246-aec8-4c5b-9ac1-68d7b839fbfe", slug: "teodor", full_name: "Теодор" };
const DIMITAR = { id: "8bb55bdf-d4d4-473e-96da-89a9dde9f72b", slug: "dimitar", full_name: "Димитър" };
const MEMBERS = [SEZER, TEO, DIMITAR];

describe("bukerNaSreshta — кой е букнал срещата", () => {
  it("записаният от /ekip booked_by печели пред подписа в бележката", () => {
    const b = bukerNaSreshta({ source: "ekip", notes: "Записа: Теодор", booked_by: { id: SEZER.id, name: "Сезер Дурмуш" } }, null, MEMBERS);
    expect(b).toMatchObject({ vid: "chovek", param: "sezer-durmush", ime: "Сезер Дурмуш", memberId: SEZER.id });
  });

  it("booked_by „owner“ = Ивайло", () => {
    expect(bukerNaSreshta({ source: "ekip", booked_by: { id: "owner", name: "Ивайло" } }, null, MEMBERS)).toMatchObject({ vid: "ivailo", param: "ivailo" });
  });

  it("запазена от партньор → „Афилиейт <Име>“, не „Сам“; чипът филтрира точно неговите", () => {
    const raw = { source: "booking", notes: "Записа го афилиейт Мария Иванова (Русе) · води Теодор", booked_by: { id: "afiliat:0A1b-22", name: "Афилиейт Мария Иванова" } };
    const b = bukerNaSreshta(raw, "afiliat:2027-01-05T12:00:c1", MEMBERS);
    expect(b).toEqual({ vid: "afiliat", param: "afiliat-0a1b-22", ime: "Афилиейт Мария Иванова", memberId: null });
    expect(bukerEtiket(b)).toBe("🤝 Афилиейт Мария Иванова");
    expect(bukerNaSreshta({ source: "booking", booked_by: { id: "afiliat:x1" } }, null, MEMBERS).ime).toBe("Афилиейт");
    // Стойността минава през адреса на филтъра.
    expect(parseSreshtiFiltar({ bk: b.param }).bk).toBe(b.param);
  });

  it("подписът „Записа: <име>“ в бележката → човекът от екипа (и след 🌙 бележката)", () => {
    const b = bukerNaSreshta({ source: "ekip", notes: "🌙 Късен час, извън обичайния график — лийдът може само тогава. · Записа: Сезер Дурмуш" }, null, MEMBERS);
    expect(b).toMatchObject({ vid: "chovek", param: "sezer-durmush", memberId: SEZER.id });
  });

  it("подписът спира на скоба и не гледа малки/големи букви", () => {
    const b = bukerNaSreshta({ source: "ekip", notes: "Записа: димитър (върна обаждане след „Не вдигна“)" }, null, MEMBERS);
    expect(b).toMatchObject({ vid: "chovek", param: "dimitar", ime: "Димитър" });
  });

  it("„Записа: Ивайло“ → Ивайло", () => {
    expect(bukerNaSreshta({ source: "ekip", notes: "Записа: Ивайло" }, null, MEMBERS).vid).toBe("ivailo");
  });

  it("сам от /booking и /razgovor → 🙋 Сам", () => {
    expect(bukerNaSreshta({ source: "booking", notes: "Записа се сам от /razgovor · води Теодор" }, "manual:2026-12-11T16:00:liho45", MEMBERS)).toMatchObject({ vid: "sam", param: "sam" });
  });

  it("томболата, Cal.com от календара и суровият Cal запис → 🙋 Сам", () => {
    expect(bukerNaSreshta({ source: "tombola" }, "tombola:2026-12-07T13:00:x", MEMBERS).vid).toBe("sam");
    expect(bukerNaSreshta({ source: "hermes", notes: "🎟 Томбола" }, "tombola:2026-12-07T11:00:y", MEMBERS).vid).toBe("sam");
    expect(bukerNaSreshta({ source: "hermes", notes: "Cal.com: Безплатна консултация с Георги · записана 15.11" }, "manual:2026-11-17T15:00:x", MEMBERS).vid).toBe("sam");
    expect(bukerNaSreshta({ triggerEvent: "BOOKING_CREATED", payload: {} }, "eT5Sr1uMKxAB", MEMBERS).vid).toBe("sam");
  });

  it("гласовият агент (glas:) → 🤖 Ели", () => {
    expect(bukerNaSreshta({ source: "hermes", notes: "Фирмата има седем души" }, "glas:2026-11-19T12:00:dragan", MEMBERS)).toMatchObject({ vid: "eli", param: "eli" });
  });

  it("от екипа, но без подпис или с непознато име → ❔ екипът", () => {
    expect(bukerNaSreshta({ source: "ekip", notes: "каза, че е изградил автоматизация" }, null, MEMBERS).vid).toBe("ekip");
    expect(bukerNaSreshta({ source: "ekip", notes: "Записа: Непознат" }, null, MEMBERS).vid).toBe("ekip");
  });

  it("всичко останало (Хермес, на ръка) → Ивайло", () => {
    expect(bukerNaSreshta({ source: "hermes", notes: "Уговорена във Viber 04.12" }, "manual:2026-12-04T14:00:katya", MEMBERS).vid).toBe("ivailo");
    expect(bukerNaSreshta(null, null, MEMBERS).vid).toBe("ivailo");
  });
});

describe("izhodNaSreshta — как е минала", () => {
  it("изходът, записан в срещата, печели", () => {
    expect(izhodNaSreshta({ status: "completed", rawOutcome: "closed" })).toBe("zatvorena");
    expect(izhodNaSreshta({ status: "completed", rawOutcome: "offered" })).toBe("oferta");
    expect(izhodNaSreshta({ status: "completed", rawOutcome: "dq" })).toBe("dq");
    expect(izhodNaSreshta({ status: "no_show", rawOutcome: "no_show" })).toBe("no_show");
    expect(izhodNaSreshta({ status: "cancelled", rawOutcome: "cancelled" })).toBe("otmenena");
  });

  it("без изход в срещата — от активността meeting_outcome", () => {
    expect(izhodNaSreshta({ status: "completed", aktIzhod: "dq" })).toBe("dq");
    expect(izhodNaSreshta({ status: "completed", aktIzhod: "held" })).toBe("provedena");
  });

  it("DQ от сетъра по телефона (срещата отпадна с „🚫 DQ“) → DQ, не „отменена“", () => {
    expect(izhodNaSreshta({ status: "cancelled", setterDq: true })).toBe("dq");
  });

  it("по статуса: не се яви · отменена/отказана · проведена", () => {
    expect(izhodNaSreshta({ status: "no_show" })).toBe("no_show");
    expect(izhodNaSreshta({ status: "cancelled" })).toBe("otmenena");
    expect(izhodNaSreshta({ status: "rejected" })).toBe("otmenena");
    expect(izhodNaSreshta({ status: "completed" })).toBe("provedena");
  });

  it("оферта на срещата, после платил (картонът е won) → затворена", () => {
    expect(izhodNaSreshta({ status: "completed", rawOutcome: "offered", stage: "won" })).toBe("zatvorena");
    expect(izhodNaSreshta({ status: "completed", aktIzhod: "offered", stage: "won" })).toBe("zatvorena");
    expect(izhodNaSreshta({ status: "completed", rawOutcome: "offered", stage: "proposal" })).toBe("oferta");
    // DQ и no show не стават „затворени“ дори при won картон
    expect(izhodNaSreshta({ status: "no_show", rawOutcome: "no_show", stage: "won" })).toBe("no_show");
  });

  it("🤝 в преговори (16.12.2026) → „pregovori“; платил ли после → затворена", () => {
    expect(izhodNaSreshta({ status: "completed", rawOutcome: "negotiating" })).toBe("pregovori");
    expect(izhodNaSreshta({ status: "completed", aktIzhod: "negotiating", stage: "negotiating" })).toBe("pregovori");
    expect(izhodNaSreshta({ status: "completed", rawOutcome: "negotiating", stage: "won" })).toBe("zatvorena");
    expect(parseSreshtiFiltar({ st: "pregovori" }).st).toBe("pregovori");
  });

  it("проведена и картонът е спечелен (платил) → затворена", () => {
    expect(izhodNaSreshta({ status: "completed", stage: "won" })).toBe("zatvorena");
    expect(izhodNaSreshta({ status: "completed", aktIzhod: "held", stage: "won" })).toBe("zatvorena");
  });

  it("жива среща — без изход", () => {
    expect(izhodNaSreshta({ status: "accepted" })).toBeNull();
    expect(izhodNaSreshta({ status: "pending", stage: "won" })).toBeNull();
  });
});

describe("posledenZvanSled — „📵 Не вдигна“ за срещата", () => {
  const created = "2026-12-08T12:00:00Z";
  const now = new Date("2026-12-09T12:00:00Z");
  const call = (at: string, outcome: string | null, title = "", by = "Сезер Дурмуш") => ({
    activity_type: "call",
    occurred_at: at,
    title,
    created_by: by,
    metadata: outcome ? { outcome } : {},
  });

  it("последното обаждане след записването е „не вдигна“", () => {
    const z = posledenZvanSled([call("2026-12-09T09:00:00Z", "talked"), call("2026-12-09T10:00:00Z", "no_answer")], created, now);
    expect(z).toEqual({ at: "2026-12-09T10:00:00Z", by: "Сезер Дурмуш", neVdigna: true });
  });

  it("вдигна по-късно → вече не е „не вдигна“", () => {
    const z = posledenZvanSled([call("2026-12-09T10:00:00Z", "no_answer"), call("2026-12-09T11:00:00Z", "talked")], created, now);
    expect(z?.neVdigna).toBe(false);
  });

  it("обажданията отпреди записването не се броят (тогава е звънял за самата среща)", () => {
    expect(posledenZvanSled([call("2026-12-08T11:00:00Z", "no_answer")], created, now)).toBeNull();
  });

  it("старите записи без бутон — по заглавието „не вдига“", () => {
    expect(posledenZvanSled([call("2026-12-09T10:00:00Z", null, "Звъннах · не вдига")], created, now)?.neVdigna).toBe(true);
  });

  it("гледа само обажданията (call), не съобщенията и бележките", () => {
    const rows = [call("2026-12-09T10:00:00Z", "no_answer"), { activity_type: "note", occurred_at: "2026-12-09T11:00:00Z", title: "x", created_by: "Сезер Дурмуш", metadata: {} }];
    expect(posledenZvanSled(rows, created, now)?.neVdigna).toBe(true);
  });
});

describe("setterDqSreshti — срещите, отпаднали с „🚫 DQ“ от картата", () => {
  it("взима booking_id от cancelled_meetings само при dq", () => {
    const ids = setterDqSreshti([
      { activity_type: "call", metadata: { outcome: "dq", dq: true, cancelled_meetings: [{ booking_id: "b1", at: "x" }] } },
      { activity_type: "call", metadata: { outcome: "not_interested", cancelled_meetings: [{ booking_id: "b2", at: "x" }] } },
    ]);
    expect([...ids]).toEqual(["b1"]);
  });
});

// ── Филтрите ────────────────────────────────────────────────────────────────

const sezerB: Buker = { vid: "chovek", param: "sezer-durmush", ime: "Сезер Дурмуш", memberId: SEZER.id };
const teoB: Buker = { vid: "chovek", param: "teodor", ime: "Теодор", memberId: TEO.id };
const samB: Buker = { vid: "sam", param: "sam", ime: "Сам", memberId: null };
const ivailoB: Buker = { vid: "ivailo", param: "ivailo", ime: "Ивайло", memberId: null };

type R = SreshtaZaFiltar & { id: string; closerId: string | null };
const red = (id: string, buker: Buker, produkt: R["produkt"], izhod: R["izhod"], extra: Partial<R> = {}): R => ({
  id,
  buker,
  produkt,
  izhod,
  predstoi: izhod === null,
  neVdigna: false,
  closerId: "closer",
  ...extra,
});

const ROWS: R[] = [
  red("a", sezerB, "ai_avtomatizacii", null),
  red("b", sezerB, "ai_avtomatizacii", null, { neVdigna: true }),
  red("c", sezerB, "programa", "no_show", { predstoi: false }),
  red("d", sezerB, "ai_avtomatizacii", "no_show", { predstoi: false }),
  red("e", samB, "ai_avtomatizacii", "dq", { predstoi: false }),
  red("f", samB, "programa", null),
  red("g", teoB, null, "zatvorena", { predstoi: false }),
];

describe("parseSreshtiFiltar / sreshtiHref", () => {
  it("по подразбиране: всички букнали, всички продукти, предстоящите", () => {
    expect(parseSreshtiFiltar({})).toEqual({ bk: null, pr: null, st: "predstoyashti" });
  });

  it("непознатото се пада на подразбирането", () => {
    expect(parseSreshtiFiltar({ bk: "  ", pr: "xx", st: "nyama" })).toEqual({ bk: null, pr: null, st: "predstoyashti" });
  });

  it("чете трите от адреса (и масиви от повторен параметър)", () => {
    expect(parseSreshtiFiltar({ bk: ["moi", "sam"], pr: "b2b", st: "no_show" })).toEqual({ bk: "moi", pr: "b2b", st: "no_show" });
  });

  it("линкът пази изгледа и прегледа (?as=), без подразбиранията", () => {
    expect(sreshtiHref({ bk: null, pr: null, st: "predstoyashti" })).toBe("/ekip?vid=sreshti");
    expect(sreshtiHref({ bk: "moi", pr: "b2b", st: "dq" }, "abc")).toBe("/ekip?vid=sreshti&bk=moi&pr=b2b&st=dq&as=abc");
    expect(sreshtiHref({ bk: null, pr: null, st: "vsichki" })).toBe("/ekip?vid=sreshti&st=vsichki");
  });
});

describe("filtrirai — филтрите се комбинират", () => {
  it("👤 Мои + 🏢 + 🚫 No show", () => {
    const out = filtrirai(ROWS, { bk: "moi", pr: "b2b", st: "no_show" }, "sezer-durmush");
    expect(out.map((r) => r.id)).toEqual(["d"]);
  });

  it("„Предстоящи“ включва и тези, които не вдигнаха", () => {
    expect(filtrirai(ROWS, { bk: "moi", pr: null, st: "predstoyashti" }, "sezer-durmush").map((r) => r.id)).toEqual(["a", "b"]);
    expect(filtrirai(ROWS, { bk: null, pr: null, st: "ne_vdigna" }, "sezer-durmush").map((r) => r.id)).toEqual(["b"]);
  });

  it("🙋 Сам и 🎓 Програма", () => {
    expect(filtrirai(ROWS, { bk: "sam", pr: "b2c", st: "vsichki" }, "sezer-durmush").map((r) => r.id)).toEqual(["f"]);
  });

  it("❔ без продукт", () => {
    expect(filtrirai(ROWS, { bk: null, pr: "ne", st: "vsichki" }, "x").map((r) => r.id)).toEqual(["g"]);
  });

  it("по име на човек от екипа", () => {
    expect(filtrirai(ROWS, { bk: "teodor", pr: null, st: "zatvoreni" }, "sezer-durmush").map((r) => r.id)).toEqual(["g"]);
  });
});

describe("chipove — броят на всеки чип е според другите избрани филтри", () => {
  const f = { bk: "moi", pr: "b2b", st: "vsichki" } as const;
  const ch = chipove(ROWS, f, { moi: "sezer-durmush" });
  const count = (list: typeof ch.st, param: string | null) => list.find((c) => c.param === param)?.count;

  it("статусите — за моите 🏢", () => {
    expect(count(ch.st, "vsichki")).toBe(3);
    expect(count(ch.st, "predstoyashti")).toBe(2);
    expect(count(ch.st, "ne_vdigna")).toBe(1);
    expect(count(ch.st, "no_show")).toBe(1);
    expect(count(ch.st, "dq")).toBe(0);
    expect(count(ch.st, "zatvoreni")).toBe(0);
  });

  it("продуктите — за моите, всички статуси", () => {
    expect(count(ch.pr, null)).toBe(4);
    expect(count(ch.pr, "b2b")).toBe(3);
    expect(count(ch.pr, "b2c")).toBe(1);
  });

  it("букналите — за 🏢, всички статуси; „Мои“ не се повтаря с името ми", () => {
    expect(count(ch.bk, null)).toBe(4);
    expect(count(ch.bk, "moi")).toBe(3);
    expect(count(ch.bk, "sam")).toBe(1);
    expect(ch.bk.some((c) => c.param === "sezer-durmush")).toBe(false);
    expect(count(ch.bk, "teodor")).toBe(0);
  });

  it("активните чипове са отбелязани, линковете сменят само своя филтър", () => {
    const moi = ch.bk.find((c) => c.param === "moi");
    expect(moi?.on).toBe(true);
    expect(ch.pr.find((c) => c.param === "b2b")?.on).toBe(true);
    const sam = ch.bk.find((c) => c.param === "sam");
    expect(sam?.href).toBe("/ekip?vid=sreshti&bk=sam&pr=b2b&st=vsichki");
    const vsichki = ch.bk.find((c) => c.param === null);
    expect(vsichki?.href).toBe("/ekip?vid=sreshti&pr=b2b&st=vsichki");
  });

  it("„❔ Не личи“ при продукта излиза само ако има такива", () => {
    expect(chipove(ROWS.filter((r) => r.produkt), { bk: null, pr: null, st: "vsichki" }, { moi: "x" }).pr.some((c) => c.param === "ne")).toBe(false);
    expect(chipove(ROWS, { bk: null, pr: null, st: "vsichki" }, { moi: "x" }).pr.some((c) => c.param === "ne")).toBe(true);
  });

  it("основните статуси от заявката на Сезер стоят винаги, дори с 0", () => {
    const st = chipove([], { bk: null, pr: null, st: "predstoyashti" }, { moi: "x" }).st.map((c) => c.param);
    expect(st).toEqual(expect.arrayContaining(["vsichki", "predstoyashti", "ne_vdigna", "zatvoreni", "dq", "no_show"]));
  });
});

describe("vidimaZa — кой какво вижда", () => {
  it("собственикът — всичко", () => {
    expect(vidimaZa({ closerId: null, buker: ivailoB }, "owner")).toBe(true);
  });

  it("екипът — срещите с клоузър и тези, които екипът е записал; не личните на Ивайло", () => {
    expect(vidimaZa({ closerId: "c", buker: samB }, "member")).toBe(true);
    expect(vidimaZa({ closerId: null, buker: sezerB }, "member")).toBe(true);
    expect(vidimaZa({ closerId: null, buker: ivailoB }, "member")).toBe(false);
    expect(vidimaZa({ closerId: null, buker: samB }, "member")).toBe(false);
  });
});

describe("podrediSreshti — редът в списъка", () => {
  it("първо предстоящите (най-близката отгоре), после миналите (най-скорошната отгоре)", () => {
    const now = new Date("2026-12-09T12:00:00Z");
    const rows = [
      { id: "минала-стара", whenIso: "2026-12-01T10:00:00Z" },
      { id: "утре", whenIso: "2026-12-10T10:00:00Z" },
      { id: "днес-следобед", whenIso: "2026-12-09T15:00:00Z" },
      { id: "вчера", whenIso: "2026-12-08T10:00:00Z" },
    ];
    expect(podrediSreshti(rows, now).map((r) => r.id)).toEqual(["днес-следобед", "утре", "вчера", "минала-стара"]);
  });
});

describe("bookedByZaZapis — кой записва срещата от /ekip (от 09.12.2026)", () => {
  it("човек от екипа → id-то му; Ивайло → „owner“", () => {
    expect(bookedByZaZapis({ name: "Сезер Дурмуш", memberId: SEZER.id })).toEqual({ id: SEZER.id, name: "Сезер Дурмуш" });
    expect(bookedByZaZapis({ name: "Ивайло", memberId: null })).toEqual({ id: "owner", name: "Ивайло" });
  });

  it("каквото се записва, това се чете — и без подпис в бележката", () => {
    const raw = { source: "ekip", notes: "иска среща вечер", booked_by: bookedByZaZapis({ name: "Сезер Дурмуш", memberId: SEZER.id }) };
    expect(bukerNaSreshta(raw, null, MEMBERS).param).toBe("sezer-durmush");
  });
});

describe("zvanZaSreshta — „📵 Не вдигна“ / „✅ Вдигна“ от срещата", () => {
  const actor = { name: "Сезер Дурмуш", memberId: SEZER.id, slug: "sezer-durmush" };

  it("записва обикновено обаждане (call) с изхода от Звънене и срещата", () => {
    const z = zvanZaSreshta({ izhod: "no_answer", bookingId: "b1", when: "ср 09.12, 19:00", actor });
    expect(z.activity_type).toBe("call");
    expect(z.title).toBe("📵 Не вдигна · обаждане за срещата ср 09.12, 19:00");
    expect(z.created_by).toBe("Сезер Дурмуш");
    expect(z.metadata).toEqual({
      team: true,
      team_member_id: SEZER.id,
      team_member_slug: "sezer-durmush",
      outcome: "no_answer",
      booking_id: "b1",
      booking_call: true,
    });
  });

  it("„✅ Вдигна“ е разговор (talked) — изважда срещата от „📵 Не вдигна“", () => {
    const z = zvanZaSreshta({ izhod: "talked", bookingId: "b1", when: "ср 09.12, 19:00", actor });
    expect(z.title).toBe("✅ Вдигна · потвърди срещата ср 09.12, 19:00");
    expect(z.metadata.outcome).toBe("talked");
    const now = new Date("2026-12-09T12:00:00Z");
    const rows = [
      { ...zvanZaSreshta({ izhod: "no_answer", bookingId: "b1", when: "x", actor }), occurred_at: "2026-12-09T10:00:00Z" },
      { ...z, occurred_at: "2026-12-09T11:00:00Z" },
    ];
    expect(posledenZvanSled(rows, "2026-12-08T12:00:00Z", now)?.neVdigna).toBe(false);
  });
});
