import { describe, expect, it } from "vitest";
import { buildDashboard, dashPeriod, type DashSreshtaVhod, type DashVhod } from "./dashboard-rules";
import type { DashChovek } from "./dashboard-types";
import type { NapredakActivity } from "./napredak-rules";
import type { Buker } from "./sreshti-filtar-rules";
import { KATEGORII_TRUDNOSTI, KATEGORII_VAZRAZHENIA } from "./otchet-kategorii";
import {
  CLOSER_KOLONI,
  CLOSER_METRIKI,
  SETTER_KOLONI,
  SETTER_METRIKI,
  avtoZaPeriod,
  closerAvto,
  closerTsv,
  delPct,
  dnesSofia,
  dnevnikRedove,
  eodLenta,
  kategoriiNa,
  klasacia,
  mesecOt,
  mozheDaPishe,
  parseOtchetVid,
  parseSuma,
  popalnili,
  proveriEod,
  prozorecMs,
  sedmicaOt,
  setterTsv,
  sglobiCloseri,
  sglobiSetteri,
  sravni,
  sravniKlasacii,
  sravniMeseci,
  sredno,
  vazrBlok,
  vazrMesec,
  vizhdaTekst,
  type EodZapis,
  type OtchetGledasht,
} from "./otchet-rules";

// Четвъртък 10.12.2026, 14:00 София (зима, UTC+2). Седмицата е пн 7 – нд 13 дек.
const NOW = new Date("2026-12-10T12:00:00Z");

const OWNER: OtchetGledasht = { kind: "owner", key: "ivailo" };
const REY: OtchetGledasht = { kind: "member", key: "rey", role: "manager", org: "revstream" };
const SEZER_G: OtchetGledasht = { kind: "member", key: "sezer", role: "setter", org: "revstream" };
const GEORGI_G: OtchetGledasht = { kind: "member", key: "georgi", role: "sales", org: "revstream" };
const STEFCHO: OtchetGledasht = { kind: "member", key: "stefcho", role: "manager", org: "konsultant" };

// ── Формулите ───────────────────────────────────────────────────────────────

describe("формулите на Рей", () => {
  it("делене на 0 → null („—“), над 100 % → null, иначе закръглен процент", () => {
    expect(delPct(3, 0)).toBe(null);
    expect(delPct(0, 0)).toBe(null);
    expect(delPct(0, 5)).toBe(0);
    expect(delPct(2, 3)).toBe(67);
    expect(delPct(5, 5)).toBe(100);
    expect(delPct(6, 5)).toBe(null);
    expect(delPct(null, 5)).toBe(null);
    expect(delPct(-1, 5)).toBe(null);
  });
  it("средното на дошла среща: делене на 0 или скрита сума → null", () => {
    expect(sredno(1500, 3)).toBe(500);
    expect(sredno(1000, 3)).toBe(333.33);
    expect(sredno(1000, 0)).toBe(null);
    expect(sredno(null, 4)).toBe(null);
  });
});

// ── Категориите ─────────────────────────────────────────────────────────────

describe("категориите (дословно от листа на Рей)", () => {
  it("кирилица с главни букви се познава", () => {
    expect(kategoriiNa("НЯМАМ ПАРИ в момента", KATEGORII_VAZRAZHENIA)).toEqual(["pari"]);
    expect(kategoriiNa("Ще ПОМИСЛЯ", KATEGORII_VAZRAZHENIA)).toEqual(["pomislya"]);
  });
  it("един коментар се брои във всяка категория, чиято дума съдържа — веднъж на категория", () => {
    // „скъп“ + „цена“ (пари, два пъти) и „съпруг“ (партньор)
    expect(kategoriiNa("Скъпо му е, цената е висока, ще пита съпругата", KATEGORII_VAZRAZHENIA)).toEqual(["pari", "partnyor"]);
    const k = klasacia(["Скъпо, цена, пари", "Трябва да пита съпругата и е скъпо"], KATEGORII_VAZRAZHENIA);
    expect(k.redove).toEqual([
      { key: "pari", label: "Пари или цена", broi: 2 },
      { key: "partnyor", label: "Решава партньорът или семейството", broi: 1 },
    ]);
  });
  it("без съвпадение → некатегоризиран; празното не се брои", () => {
    const k = klasacia(["вали сняг", "", "   ", null, "нямам време"], KATEGORII_VAZRAZHENIA);
    expect(k.nekategorizirani).toBe(1);
    expect(k.komentari).toBe(2);
    expect(k.redove).toEqual([{ key: "momentat", label: "Моментът не е сега / зает", broi: 1 }]);
    expect(kategoriiNa(null, KATEGORII_VAZRAZHENIA)).toEqual([]);
  });
  it("равните остават в реда на листа; английските думи също работят", () => {
    const k = klasacia(["Not interested", "Too expensive"], KATEGORII_VAZRAZHENIA);
    expect(k.redove.map((r) => r.key)).toEqual(["pari", "ne_se_interesuva"]);
    expect(kategoriiNa("CRM-ът не работи и линкът за Zoom", KATEGORII_TRUDNOSTI)).toEqual(["tehnika"]);
    expect(kategoriiNa("свърши ми списъкът с лийдове", KATEGORII_TRUDNOSTI)).toEqual(["liidove"]);
  });
  it("ключовите думи са дословно от листа (пазачът на сверяването)", () => {
    expect(KATEGORII_VAZRAZHENIA).toHaveLength(11);
    expect(KATEGORII_TRUDNOSTI).toHaveLength(8);
    expect(KATEGORII_VAZRAZHENIA[0].dumi).toBe("money|financ|afford|expens|price|pricing|cost|budget|cash|пари|финанс|цена|скъп|заплата|бюджет|евро|лева");
    expect(KATEGORII_TRUDNOSTI[7].dumi).toBe("clos|price|pricing|payment|закрива|плащане|цената|презентация");
  });
  it("двата месеца един до друг: промяната и некатегоризираните", () => {
    const s = sravniKlasacii(klasacia(["скъпо", "скъпо", "боклук"], KATEGORII_VAZRAZHENIA), klasacia(["ще помисля", "скъпо"], KATEGORII_VAZRAZHENIA), KATEGORII_VAZRAZHENIA);
    expect(s.redove).toEqual([
      { key: "pari", label: "Пари или цена", sega: 2, predi: 1, promyana: 1 },
      { key: "pomislya", label: "Ще помисля / сравнява", sega: 0, predi: 1, promyana: -1 },
    ]);
    expect(s.nekategorizirani).toMatchObject({ sega: 1, predi: 0, promyana: 1 });
  });
});

// ── Седмица и месец по София ────────────────────────────────────────────────

describe("седмицата и месецът по София", () => {
  it("тази седмица: пн–нд, до днес; следващата я няма", () => {
    const s = sedmicaOt(null, NOW);
    expect([s.ot, s.do, s.doDnes, s.tazi, s.predishna, s.sledvashta]).toEqual(["2026-12-07", "2026-12-13", "2026-12-10", true, "2026-11-30", null]);
    expect(s.label).toBe("7 – 13 дек");
    expect(s.dni).toHaveLength(7);
  });
  it("седмица през смяната на месеца и годината", () => {
    const s = sedmicaOt("2026-12-31", new Date("2027-01-05T10:00:00Z"));
    expect([s.ot, s.do, s.doDnes]).toEqual(["2026-12-28", "2027-01-03", "2027-01-03"]);
    expect(s.label).toBe("28 дек 2026 – 3 яну");
    expect(s.sledvashta).toBe("2027-01-04");
    const n = sedmicaOt("2026-11-30", NOW);
    expect(n.label).toBe("30 ное – 6 дек");
  });
  it("бъдеще и боклук → тази седмица; всеки ден от седмицата дава понеделника", () => {
    expect(sedmicaOt("2027-05-01", NOW).ot).toBe("2026-12-07");
    expect(sedmicaOt("2026-02-31", NOW).ot).toBe("2026-12-07");
    expect(sedmicaOt("2026-12-06", NOW).ot).toBe("2026-11-30");
  });
  it("смяната на часа: седмицата 19–25.10 е с час по-дълга, 22–28.03 — с час по-къса", () => {
    const o = prozorecMs("2026-10-19", "2026-10-25");
    expect(o.to + 1 - o.from).toBe((7 * 24 + 1) * 3_600_000);
    expect(new Date(o.from).toISOString()).toBe("2026-10-18T21:00:00.000Z");
    expect(new Date(o.to).toISOString()).toBe("2026-10-25T21:59:59.999Z");
    const m = prozorecMs("2027-03-22", "2027-03-28");
    expect(m.to + 1 - m.from).toBe((7 * 24 - 1) * 3_600_000);
  });
  it("денят по София: 23:30 и 00:30 местно време в нощта на смяната", () => {
    expect(dnesSofia(new Date("2026-10-25T21:30:00Z"))).toBe("2026-10-25");
    expect(dnesSofia(new Date("2026-10-24T21:30:00Z"))).toBe("2026-10-25");
    expect(dnesSofia(new Date("2026-12-31T22:30:00Z"))).toBe("2027-01-01");
  });
  it("месецът: предишният през годината, бъдещето и боклукът → този", () => {
    const j = mesecOt("2027-01", new Date("2027-01-15T10:00:00Z"));
    expect([j.ot, j.do, j.doDnes, j.predishen, j.predishenOt, j.predishenDo, j.sledvasht]).toEqual(["2027-01-01", "2027-01-31", "2027-01-15", "2026-12", "2026-12-01", "2026-12-31", null]);
    expect(j.label).toBe("януари 2027");
    expect(mesecOt("2027-02", NOW).mesec).toBe("2026-12");
    expect(mesecOt("2026-13", NOW).mesec).toBe("2026-12");
    const n = mesecOt("2026-11", NOW);
    expect([n.doDnes, n.tozi, n.sledvasht]).toEqual(["2026-11-30", false, "2026-12"]);
    expect(mesecOt("2027-03", new Date("2027-03-31T10:00:00Z")).predishenDo).toBe("2027-02-28");
  });
  it("месецът: текущият се сравнява със същите дни на предишния, завършеният — с целия", () => {
    // 15 януари → 1–15 декември
    expect(mesecOt("2027-01", new Date("2027-01-15T10:00:00Z")).predishenDoSravni).toBe("2026-12-15");
    // 31 март → февруари има 28 дни → целият февруари
    expect(mesecOt("2027-03", new Date("2027-03-31T10:00:00Z")).predishenDoSravni).toBe("2027-02-28");
    // завършен месец (ноември, гледан през декември) → целият октомври
    expect(mesecOt("2026-11", NOW).predishenDoSravni).toBe("2026-10-31");
  });
});

// ── Формата ─────────────────────────────────────────────────────────────────

describe("проверката на формата", () => {
  const base = { kto: "sezer", tip: "setter", den: "2026-12-10" };
  it("празните полета са null; текстът се реже на 2 000 знака", () => {
    const r = proveriEod({ ...base, rating: "", messages: "", cash: "", revenue: "", objections: "  ", struggles: "x".repeat(2500) });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value).toMatchObject({ rating: null, messagesSent: null, cash: null, revenue: null, objections: null });
    expect(r.value.struggles).toHaveLength(2000);
  });
  it("оценка извън 1–10 или дробна → грешка", () => {
    for (const rating of ["0", "11", "5.5", "-3", "abc"]) {
      expect(proveriEod({ ...base, rating })).toEqual({ ok: false, error: "Оценката на деня е от 1 до 10." });
    }
    const r = proveriEod({ ...base, rating: "10" });
    expect(r.ok && r.value.rating).toBe(10);
  });
  it("отрицателни пари и съобщения → грешка; сумите се разчитат по български", () => {
    expect(proveriEod({ ...base, cash: "-100" })).toMatchObject({ ok: false, error: "Cash не може да е отрицателно." });
    expect(proveriEod({ ...base, revenue: "сто" })).toMatchObject({ ok: false });
    expect(proveriEod({ ...base, messages: "-2" })).toMatchObject({ ok: false });
    const r = proveriEod({ ...base, tip: "closer", kto: "georgi", cash: "1 200,50 €", revenue: "3.900", messages: "40" });
    expect(r.ok && [r.value.cash, r.value.revenue, r.value.messagesSent]).toEqual([1200.5, 3.9, null]);
  });
  it("непознат вид, ден или човек → грешка", () => {
    expect(proveriEod({ ...base, tip: "boss" }).ok).toBe(false);
    expect(proveriEod({ ...base, den: "2026-02-30" }).ok).toBe(false);
    expect(proveriEod({ ...base, kto: "../x" }).ok).toBe(false);
  });
  it("parseSuma", () => {
    expect(parseSuma("")).toBe(null);
    expect(parseSuma("1,200")).toBe(1200);
    expect(parseSuma("12,5")).toBe(12.5);
    expect(parseSuma("1.200,50")).toBe(1200.5);
    expect(parseSuma("1,200.50")).toBe(1200.5);
    expect(parseSuma("€ 300")).toBe(300);
    expect(Number.isNaN(parseSuma("12a"))).toBe(true);
  });
});

describe("кой какво пише и вижда", () => {
  const dnes = "2026-12-10";
  it("сетърът: своя, за днес и до 7 дни назад, само сетърски", () => {
    expect(mozheDaPishe(SEZER_G, { chovekKey: "sezer", vid: "setter", den: dnes }, dnes)).toBe(null);
    expect(mozheDaPishe(SEZER_G, { chovekKey: "sezer", vid: "setter", den: "2026-12-03" }, dnes)).toBe(null);
    expect(mozheDaPishe(SEZER_G, { chovekKey: "sezer", vid: "setter", den: "2026-12-02" }, dnes)).toMatch(/до 7 дни назад/);
    expect(mozheDaPishe(SEZER_G, { chovekKey: "georgi", vid: "setter", den: dnes }, dnes)).toMatch(/само своя/);
    expect(mozheDaPishe(SEZER_G, { chovekKey: "sezer", vid: "closer", den: dnes }, dnes)).toMatch(/звънене/);
    expect(mozheDaPishe(SEZER_G, { chovekKey: "sezer", vid: "setter", den: "2026-12-11" }, dnes)).toMatch(/още не е дошъл/);
  });
  it("мениджърът и Ивайло — на всеки, всеки ден до днес; консултантът — не", () => {
    expect(mozheDaPishe(REY, { chovekKey: "georgi", vid: "closer", den: "2026-10-01" }, dnes)).toBe(null);
    expect(mozheDaPishe(OWNER, { chovekKey: "sezer", vid: "closer", den: dnes }, dnes)).toBe(null);
    expect(mozheDaPishe(STEFCHO, { chovekKey: "stefcho", vid: "setter", den: dnes }, dnes)).toMatch(/само за преглед/);
  });
  it("текстовете и оценката: авторът, мениджърът, Ивайло", () => {
    expect(vizhdaTekst(SEZER_G, "sezer")).toBe(true);
    expect(vizhdaTekst(SEZER_G, "georgi")).toBe(false);
    expect(vizhdaTekst(REY, "georgi")).toBe(true);
    expect(vizhdaTekst(OWNER, "georgi")).toBe(true);
    expect(vizhdaTekst(STEFCHO, "georgi")).toBe(false);
  });
  it("кацането: сетър/клоузър на „Моят ден“, шефът на „Седмица“; изричното печели", () => {
    expect(parseOtchetVid(null, SEZER_G)).toBe("den");
    expect(parseOtchetVid(undefined, GEORGI_G)).toBe("den");
    expect(parseOtchetVid(null, REY)).toBe("sedmica");
    expect(parseOtchetVid(null, OWNER)).toBe("sedmica");
    expect(parseOtchetVid("dnevnik", SEZER_G)).toBe("dnevnik");
    expect(parseOtchetVid("боклук", REY)).toBe("sedmica");
  });
});

// ── Сценарият: седмица 7–13 декември (входът на „Табло“) ────────────────────

const SEZER = "Сезер Дурмуш";
const GEORGI = "Георги Мандаджиев";
const TEO = "Теодор Стоев";

const HORA: DashChovek[] = [
  { key: "ivailo", name: "Ивайло", role: "owner", memberId: null, active: true },
  { key: "sezer", name: SEZER, role: "setter", memberId: "m1", active: true },
  { key: "georgi", name: GEORGI, role: "sales", memberId: "m2", active: true },
  { key: "teo", name: TEO, role: "sales", memberId: "m4", active: true },
  { key: "rey", name: "Рей", role: "manager", memberId: "m5", active: true },
];

const BS: Buker = { vid: "chovek", param: "sezer", ime: SEZER, memberId: "m1" };
const BSAM: Buker = { vid: "sam", param: "sam", ime: "Сам", memberId: null };

function call(contact: string, at: string, outcome: string | null, by = SEZER): NapredakActivity {
  return { contact_id: contact, activity_type: "call", occurred_at: at, created_at: at, created_by: by, metadata: outcome ? { team: true, outcome } : { team: true } };
}

function sr(p: Partial<DashSreshtaVhod> & Pick<DashSreshtaVhod, "id" | "createdAt" | "scheduledAt">): DashSreshtaVhod {
  return { moved: false, status: "", izhod: null, buker: BS, closerKey: "georgi", produkt: "programa", proizhod: "reklama", ...p };
}

const VHOD: DashVhod = {
  hora: HORA,
  teamNames: [SEZER, GEORGI, TEO, "Рей"],
  aktivnosti: [
    call("c1", "2026-12-04T09:00:00Z", "no_answer"), // миналата седмица
    call("c1", "2026-12-07T08:00:00Z", "talked"), // follow-up
    call("c2", "2026-12-07T09:00:00Z", "no_answer"),
    call("c3", "2026-12-08T09:00:00Z", "not_interested"),
    call("c2", "2026-12-08T10:00:00Z", "talked"), // follow-up
    call("c4", "2026-12-09T09:00:00Z", "dq"),
    call("c5", "2026-12-10T08:00:00Z", "talked"),
    call("c6", "2026-12-10T09:00:00Z", null),
    call("c9", "2026-12-08T09:00:00Z", "talked", TEO), // клоузърът също звъни
  ],
  sreshti: [
    sr({ id: "b1", createdAt: "2026-12-07T10:00:00Z", scheduledAt: "2026-12-07T15:00:00Z", izhod: "zatvorena" }),
    sr({ id: "b2", createdAt: "2026-12-07T11:00:00Z", scheduledAt: "2026-12-08T15:00:00Z", izhod: "dq" }),
    sr({ id: "b3", createdAt: "2026-12-08T11:00:00Z", scheduledAt: "2026-12-09T15:00:00Z", izhod: "no_show" }),
    sr({ id: "b4", createdAt: "2026-12-08T12:00:00Z", scheduledAt: "2026-12-09T16:00:00Z" }), // без изход
    sr({ id: "b5", createdAt: "2026-12-09T12:00:00Z", scheduledAt: "2026-12-10T08:00:00Z", izhod: "otmenena" }),
    sr({ id: "b6", createdAt: "2026-12-09T12:30:00Z", scheduledAt: "2026-12-10T16:00:00Z" }), // предстои днес
    sr({ id: "b7", createdAt: "2026-12-07T12:00:00Z", scheduledAt: "2026-12-08T09:00:00Z", moved: true }),
    sr({ id: "b8", createdAt: "2026-12-06T12:00:00Z", scheduledAt: "2026-12-08T11:00:00Z", buker: BSAM, closerKey: "teo", izhod: "provedena" }),
    sr({ id: "b9", createdAt: "2026-12-06T12:00:00Z", scheduledAt: "2026-12-09T11:00:00Z", buker: BSAM, closerKey: "teo", izhod: "oferta" }),
  ],
  liidove: [],
  sdelki: [
    { at: "2026-12-07T16:00:00Z", contactId: "k1", personKey: "georgi", amount: 1500 },
    { at: "2026-12-09T12:00:00Z", contactId: "k2", personKey: "teo", amount: 3900 },
  ],
  oferti: [],
};

const vsichkoVizhda = () => true;

function z(p: Partial<EodZapis> & Pick<EodZapis, "chovekKey" | "den" | "vid">): EodZapis {
  return { memberId: null, messagesSent: null, cash: null, revenue: null, rating: null, objections: null, struggles: null, createdBy: null, updatedAt: null, ...p };
}

const ZAPISI: EodZapis[] = [
  z({ chovekKey: "sezer", den: "2026-12-07", vid: "setter", messagesSent: 20, rating: 7, objections: "Нямам време сега", struggles: "Свърши ми списъкът" }),
  z({ chovekKey: "sezer", den: "2026-12-08", vid: "setter", messagesSent: 15, rating: 6, objections: "Скъпо е, ще помисля" }),
  z({ chovekKey: "georgi", den: "2026-12-07", vid: "closer", cash: 500, revenue: 1500, rating: 9, objections: "Трябва да пита съпругата" }),
  z({ chovekKey: "teo", den: "2026-12-09", vid: "closer", cash: 1950, revenue: 3900, rating: 8, struggles: "Zoom не работеше" }),
  z({ chovekKey: "rey", den: "2026-12-08", vid: "setter", messagesSent: 5 }),
];

describe("автоматичните числа = „Табло“", () => {
  const period = dashPeriod({ ot: "2026-12-07", do: "2026-12-13", now: NOW });
  const D = buildDashboard(VHOD, { period, now: NOW, vizhdaPari: vsichkoVizhda });
  const A = avtoZaPeriod(VHOD, "2026-12-07", "2026-12-13", NOW, vsichkoVizhda);

  it("сетърът: същите набирания, свързани, follow-up и записани като реда в „Табло“", () => {
    for (const r of D.setteri) {
      const a = A.setteri.find((x) => x.chovek.key === r.chovek.key)!;
      expect(a.avto).toEqual({ nabirania: r.nabirania, vdignali: r.vdignali, followUp: r.followUp, zapisani: r.zapisani });
    }
    const sezer = A.setteri.find((x) => x.chovek.key === "sezer")!.avto;
    // записани: b1–b6 (и отменената b5, както в „Табло“); преместената b7 — не
    expect(sezer).toEqual({ nabirania: 7, vdignali: 5, followUp: 2, zapisani: 6 });
  });

  it("клоузърът: срещите с минал час без отменените, преместените и предстоящите", () => {
    const g = A.closeri.find((x) => x.chovek.key === "georgi")!.avto;
    // b1 дошъл+сделка, b2 DQ (дошъл), b3 не дошъл, b4 без изход; b5 отменена, b6 предстои, b7 преместена — вън
    expect(g).toMatchObject({ sreshti: 4, dojdoha: 2, neDoshli: 1, bezIzhod: 1, dq: 1, kachestveni: 1, zatvoreni: 1, stoinost: 1500 });
    const dg = D.closeri.find((x) => x.chovek.key === "georgi")!;
    expect(g.sreshti).toBe(dg.poGrafik - dg.predstoyat);
    expect(closerAvto(dg)).toEqual(g);
  });

  it("сборът по дни = седмицата (същото смятане ден по ден)", () => {
    const dni = ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"];
    const poDni = dni.map((d) => avtoZaPeriod(VHOD, d, d, NOW, vsichkoVizhda));
    for (const key of ["sezer", "teo"]) {
      const sum = { nabirania: 0, vdignali: 0, followUp: 0, zapisani: 0 };
      for (const p of poDni) {
        const r = p.setteri.find((x) => x.chovek.key === key)?.avto;
        if (r) for (const k of Object.keys(sum) as Array<keyof typeof sum>) sum[k] += r[k];
      }
      expect(sum).toEqual(A.setteri.find((x) => x.chovek.key === key)!.avto);
    }
    for (const key of ["georgi", "teo"]) {
      const sum = { sreshti: 0, dojdoha: 0, dq: 0, zatvoreni: 0 };
      for (const p of poDni) {
        const r = p.closeri.find((x) => x.chovek.key === key)?.avto;
        if (r) for (const k of Object.keys(sum) as Array<keyof typeof sum>) sum[k] += r[k];
      }
      const w = A.closeri.find((x) => x.chovek.key === key)!.avto;
      expect(sum).toEqual({ sreshti: w.sreshti, dojdoha: w.dojdoha, dq: w.dq, zatvoreni: w.zatvoreni });
    }
  });
});

describe("седмицата: редовете, сборът, парите", () => {
  const A = avtoZaPeriod(VHOD, "2026-12-07", "2026-12-10", NOW, vsichkoVizhda);

  it("сетърите: съобщенията от отчетите, booking rate = записани ÷ свързани, „Всички“ от сборовете", () => {
    const s = sglobiSetteri(A.setteri, ZAPISI, HORA);
    const sezer = s.redove.find((r) => r.chovek?.key === "sezer")!;
    // 6 записани ÷ 5 свързани = над 100 % (записалите се от разговор с друг) → „—“
    expect(sezer).toMatchObject({ nabirania: 7, vdignali: 5, saobshtenia: 35, zapisani: 6, bookingRate: null, otcheti: 2 });
    // Рей няма обаждания, но има сетърски отчет → ред с нули и 5 съобщения
    expect(s.redove.find((r) => r.chovek?.key === "rey")).toMatchObject({ nabirania: 0, saobshtenia: 5, bookingRate: null });
    expect(s.obshto).toMatchObject({ chovek: null, nabirania: 8, vdignali: 6, saobshtenia: 40, zapisani: 6, bookingRate: 100 });
  });

  it("клоузърите: show-up = дошли ÷ срещи, close rate = затворени ÷ качествени, средните на дошла", () => {
    const c = sglobiCloseri(A.closeri, ZAPISI, HORA, vsichkoVizhda);
    const g = c.redove.find((r) => r.chovek?.key === "georgi")!;
    expect(g).toMatchObject({ sreshti: 4, dojdoha: 2, showUp: 50, dq: 1, kachestveni: 1, zatvoreni: 1, closeRate: 100, cash: 500, revenue: 1500, avgCash: 250, avgRevenue: 750, cashVsRevenue: 33 });
    const t = c.redove.find((r) => r.chovek?.key === "teo")!;
    expect(t).toMatchObject({ sreshti: 2, dojdoha: 2, showUp: 100, kachestveni: 2, zatvoreni: 1, closeRate: 50, cash: 1950, revenue: 3900, cashVsRevenue: 50 });
    expect(c.obshto).toMatchObject({ sreshti: 6, dojdoha: 4, showUp: 67, kachestveni: 3, zatvoreni: 2, closeRate: 67, cash: 2450, revenue: 5400, avgCash: 612.5 });
    expect(c.imaPari).toBe(true);
  });

  it("парите: скрити на чужд → „—“, и „Общо“ няма пари, щом един ред е скрит", () => {
    const c = sglobiCloseri(A.closeri, ZAPISI, HORA, (ch) => ch.key === "georgi");
    expect(c.redove.find((r) => r.chovek?.key === "teo")).toMatchObject({ cash: null, revenue: null, avgCash: null, cashVsRevenue: null });
    expect(c.redove.find((r) => r.chovek?.key === "georgi")).toMatchObject({ cash: 500 });
    expect(c.obshto).toMatchObject({ cash: null, revenue: null });
    expect(sglobiCloseri(A.closeri, ZAPISI, HORA, () => false).imaPari).toBe(false);
  });
});

describe("възраженията: кой какво вижда", () => {
  it("шефът: всички текстове с имената, избор на всеки", () => {
    const b = vazrBlok(ZAPISI, "setter", REY, null, HORA);
    expect(b.izbor.map((x) => x.key)).toEqual(["rey", "sezer"]);
    expect([b.dniVazr, b.dniTrud]).toEqual([2, 1]);
    expect(b.vazr.redove.map((r) => [r.key, r.broi])).toEqual([
      ["pari", 1],
      ["momentat", 1],
      ["pomislya", 1],
    ]);
    expect(b.trud.redove.map((r) => r.key)).toEqual(["liidove"]);
    expect(b.surovi?.vazr.map((t) => [t.den, t.ime])).toEqual([
      ["2026-12-08", SEZER],
      ["2026-12-07", SEZER],
    ]);
  });
  it("клоузърът: целият екип само обобщено (без текстове и имена); себе си — със своите текстове; чужд избор не минава", () => {
    const b = vazrBlok(ZAPISI, "closer", GEORGI_G, null, HORA);
    expect(b.izbor.map((x) => x.key)).toEqual(["georgi"]);
    expect(b.surovi).toBe(null);
    expect(b.vazr.komentari).toBe(1);
    expect(b.trud.redove.map((r) => r.key)).toEqual(["tehnika"]);
    const az = vazrBlok(ZAPISI, "closer", GEORGI_G, "georgi", HORA);
    expect(az.surovi?.vazr).toEqual([{ den: "2026-12-07", ime: GEORGI, tekst: "Трябва да пита съпругата" }]);
    expect(az.trud.komentari).toBe(0);
    const chuzhd = vazrBlok(ZAPISI, "closer", GEORGI_G, "teo", HORA);
    expect([chuzhd.izbran, chuzhd.surovi]).toEqual([null, null]);
  });
  it("месецът: двата месеца с избрания човек, дори да го няма в единия", () => {
    const predi = [z({ chovekKey: "sezer", den: "2026-11-20", vid: "setter", objections: "скъпо" })];
    const m = vazrMesec(ZAPISI.filter((x) => x.chovekKey !== "sezer"), predi, "setter", REY, "sezer", HORA);
    expect(m.izbran).toBe("sezer");
    expect([m.sega.dniVazr, m.predi.dniVazr]).toEqual([0, 1]);
    expect(m.vazr.redove).toEqual([{ key: "pari", label: "Пари или цена", sega: 0, predi: 1, promyana: -1 }]);
  });
});

describe("месецът: присъдите", () => {
  it("по-добре / по-зле / същото; DQ без оценка; нищо за сравнение → „—“", () => {
    expect(sravni("higher", 10, 8)).toEqual({ promyana: 2, prisada: "po_dobre" });
    expect(sravni("higher", 40, 55)).toEqual({ promyana: -15, prisada: "po_zle" });
    expect(sravni("higher", 3, 3)).toEqual({ promyana: 0, prisada: "sashto" });
    expect(sravni("neutral", 5, 1)).toEqual({ promyana: 4, prisada: "bez_ocenka" });
    expect(sravni("higher", null, 5)).toEqual({ promyana: null, prisada: null });
  });
  it("„Всички“ + всеки човек; процентите в пунктове; „Какво се влоши“", () => {
    const A = avtoZaPeriod(VHOD, "2026-12-07", "2026-12-10", NOW, vsichkoVizhda);
    const P = avtoZaPeriod(VHOD, "2026-11-01", "2026-11-30", NOW, vsichkoVizhda);
    const sega = sglobiSetteri(A.setteri, ZAPISI, HORA);
    const predi = sglobiSetteri(P.setteri, [z({ chovekKey: "sezer", den: "2026-11-10", vid: "setter", messagesSent: 60 })], HORA);
    const m = sravniMeseci(sega, predi, SETTER_METRIKI);
    expect(m[0].chovek).toBe(null);
    const sezer = m.find((x) => x.chovek?.key === "sezer")!;
    const by = Object.fromEntries(sezer.metriki.map((x) => [x.key, x]));
    expect(by.nabirania).toMatchObject({ sega: 7, predi: 0, promyana: 7, prisada: "po_dobre" });
    expect(by.saobshtenia).toMatchObject({ sega: 35, predi: 60, promyana: -25, prisada: "po_zle" });
    expect(by.bookingRate).toMatchObject({ sega: null, predi: null, prisada: null });
    expect(sezer.vlosheni).toEqual(["Съобщения"]);
    // Тео е само този месец → предишният е 0 при броевете
    const teo = m.find((x) => x.chovek?.key === "teo")!;
    expect(teo.metriki.find((x) => x.key === "nabirania")).toMatchObject({ sega: 1, predi: 0 });
  });
  it("клоузърите: DQ е неутрален и не влиза във „влоши се“", () => {
    const A = avtoZaPeriod(VHOD, "2026-12-07", "2026-12-10", NOW, vsichkoVizhda);
    const sega = sglobiCloseri(A.closeri, ZAPISI, HORA, vsichkoVizhda);
    const predi = sglobiCloseri(A.closeri, ZAPISI.map((x) => ({ ...x, cash: x.cash === null ? null : x.cash * 2 })), HORA, vsichkoVizhda);
    const g = sravniMeseci(sega, predi, CLOSER_METRIKI).find((x) => x.chovek?.key === "georgi")!;
    expect(g.metriki.find((x) => x.key === "dq")).toMatchObject({ prisada: "bez_ocenka" });
    expect(g.vlosheni).toEqual(["Cash", "Ср. cash на среща", "Cash срещу revenue"]);
  });
  it("празно и в двата месеца → нищо", () => {
    expect(sravniMeseci({ redove: [], obshto: null }, { redove: [], obshto: null }, SETTER_METRIKI)).toEqual([]);
  });
});

describe("дневникът и копирането за Google Sheets", () => {
  const poDni = ["2026-12-07", "2026-12-08"].map((den) => ({ den, avto: avtoZaPeriod(VHOD, den, den, NOW, vsichkoVizhda) }));

  it("ред = ден × човек с работа или отчет; най-новите горе", () => {
    const r = dnevnikRedove(poDni, ZAPISI, HORA, REY, vsichkoVizhda);
    expect(r.setteri.map((x) => [x.den, x.chovek.key])).toEqual([
      ["2026-12-08", "rey"],
      ["2026-12-08", "sezer"],
      ["2026-12-08", "teo"],
      ["2026-12-07", "sezer"],
    ]);
    expect(r.closeri.map((x) => [x.den, x.chovek.key])).toEqual([
      ["2026-12-08", "georgi"],
      ["2026-12-08", "teo"],
      ["2026-12-07", "georgi"],
    ]);
  });

  it("TSV: колоните на Рей в реда им, без табулации и нови редове в текста; скритото е празно", () => {
    const zap = [...ZAPISI, z({ chovekKey: "sezer", den: "2026-12-07", vid: "setter" })].slice(0, 5);
    zap[0] = { ...zap[0], objections: "ред 1\nред 2\tс таб" };
    const r = dnevnikRedove(poDni, zap, HORA, SEZER_G, (c) => c.key === "sezer");
    const s = setterTsv(r.setteri).split("\n");
    for (const red of s) expect(red.split("\t")).toHaveLength(SETTER_KOLONI.length);
    const moi = s.find((x) => x.startsWith("2026-12-07\t" + SEZER))!.split("\t");
    expect(moi).toEqual(["2026-12-07", SEZER, "2", "1", "20", "1", "2", "", "", "7", "ред 1 ред 2 с таб", "Свърши ми списъкът"]);
    // Сезер не вижда оценката и текстовете на Рей
    const rey = s.find((x) => x.includes("\tРей\t"))!.split("\t");
    expect(rey.slice(9)).toEqual(["", "", ""]);
    const c = closerTsv(r.closeri).split("\n");
    for (const red of c) expect(red.split("\t")).toHaveLength(CLOSER_KOLONI.length);
    const g = c.find((x) => x.startsWith("2026-12-07\t" + GEORGI))!.split("\t");
    // срещи 1, дошли 1, затворени 1, cash/revenue скрити, оценка, текстове и бележки скрити,
    // show-up и качествени празни (ARRAYFORMULA на Рей — не се поставя върху тях), DQ 0
    expect(g).toEqual(["2026-12-07", GEORGI, "1", "1", "1", "", "", "", "", "", "", "", "0", ""]);
  });
});

describe("„Кой е попълнил“ и лентата в „Табло“", () => {
  it("✓ / — / почивка / предстои", () => {
    const s = sedmicaOt(null, NOW);
    const r = popalnili([{ chovek: HORA[1], vid: "setter" }], ZAPISI, s.dni, "2026-12-12");
    expect(r[0].dni).toEqual(["da", "da", "ne", "ne", "ne", "pochivka", "predstoi"]);
  });

  const danni = { azPopalnil: false, ochakvani: [{ key: "sezer", name: SEZER, vid: "setter" as const }, { key: "georgi", name: GEORGI, vid: "closer" as const }], popalneni: new Set(["closer|georgi"]) };
  it("сетър/клоузър: след 16:00 в работен ден, ако не е попълнил", () => {
    expect(eodLenta(SEZER_G, new Date("2026-12-10T13:59:00Z"), danni)).toBe(null); // 15:59
    expect(eodLenta(SEZER_G, new Date("2026-12-10T14:00:00Z"), danni)).toEqual({ tip: "az", href: "/ekip/otchet?vid=den" });
    expect(eodLenta(SEZER_G, new Date("2026-12-10T15:00:00Z"), { ...danni, azPopalnil: true })).toBe(null);
    expect(eodLenta(SEZER_G, new Date("2026-12-12T15:00:00Z"), danni)).toBe(null); // събота
  });
  it("шефът: след 18:00 — кой не е попълнил; всички попълнили → нищо", () => {
    expect(eodLenta(REY, new Date("2026-12-10T15:59:00Z"), danni)).toBe(null);
    expect(eodLenta(REY, new Date("2026-12-10T16:00:00Z"), danni)).toMatchObject({ tip: "ekip", lipsvat: [SEZER] });
    expect(eodLenta(OWNER, new Date("2026-12-10T17:00:00Z"), { ...danni, popalneni: new Set(["closer|georgi", "setter|sezer"]) })).toBe(null);
    expect(eodLenta({ kind: "member", key: "x", role: "delivery" }, new Date("2026-12-10T17:00:00Z"), danni)).toBe(null);
  });
});

describe("🤝 в преговори (16.12.2026) в отчета EOD", () => {
  it("дошъл и квалифициран: Showed up и Qualified растат, DQ не", () => {
    const period = dashPeriod({ ot: "2026-12-07", do: "2026-12-13", now: NOW });
    const predi = avtoZaPeriod(VHOD, "2026-12-07", "2026-12-13", NOW, vsichkoVizhda).closeri.find((x) => x.chovek.key === "teo")!.avto;
    const s = { ...VHOD, sreshti: [...VHOD.sreshti, sr({ id: "b10", createdAt: "2026-12-06T12:00:00Z", scheduledAt: "2026-12-09T13:00:00Z", buker: BSAM, closerKey: "teo", izhod: "pregovori" })] };
    const sled = avtoZaPeriod(s, "2026-12-07", "2026-12-13", NOW, vsichkoVizhda).closeri.find((x) => x.chovek.key === "teo")!.avto;
    expect(sled.sreshti).toBe(predi.sreshti + 1);
    expect(sled.dojdoha).toBe(predi.dojdoha + 1);
    expect(sled.kachestveni).toBe(predi.kachestveni + 1);
    expect(sled.dq).toBe(predi.dq);
    expect(sled.zatvoreni).toBe(predi.zatvoreni);
    const d = buildDashboard(s, { period, now: NOW, vizhdaPari: vsichkoVizhda }).closeri.find((x) => x.chovek.key === "teo")!;
    expect(d.oferti).toBe(0); // не е оферта
  });
});
