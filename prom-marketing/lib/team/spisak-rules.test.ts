import { describe, expect, it } from "vitest";
import { buildDashboard, dashPeriod, dashPeriodOtMomenti, type DashSreshtaVhod, type DashVhod } from "./dashboard-rules";
import { OWNER_REF, actedAt, callStats, inWindow, splitByPerson, windowsFor, type NapredakActivity, type PersonRef } from "./napredak-rules";
import type { Buker } from "./sreshti-filtar-rules";
import type { DashChovek, DashPeriod } from "./dashboard-types";
import { spisakBroi, spisakRedove } from "./spisak-rules";
import { dniNaReda, parseSpisakFiltri, periodParams, pokritieNaDni, spisakHref, SPISAK_METRIKI, type SpisakFiltri } from "./spisak-metriki";
import { avtoZaPeriod, setterAvto, closerAvto } from "./otchet-rules";

/**
 * „Откъде идва числото“ — доказателството: за всяка метрика бройката на редовете в списъка
 * е ТОЧНО числото, което buildDashboard показва (плочки, фуния, срещи, „Идват ли“, EOD, „По дни“).
 * Сценарият е същият като в dashboard-rules.test.ts (седмица 4–10 декември).
 */

// Четвъртък 10.12.2026, 14:00 София (зима, UTC+2).
const NOW = new Date("2026-12-10T12:00:00Z");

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


const ALL = () => true;
const PERIOD = dashPeriod({ p: "7d", now: NOW });
const D = buildDashboard(VHOD, { period: PERIOD, now: NOW, vizhdaPari: ALL });
const kpi = (d: typeof D, k: string) => d.kpi.find((x) => x.key === k)!;
const S = (f: Partial<SpisakFiltri> & { m: SpisakFiltri["m"] }, period: DashPeriod = PERIOD, vizhdaPari: (c: DashChovek) => boolean = ALL) =>
  spisakRedove(VHOD, f, { period, now: NOW, vizhdaPari });
const N = (f: Partial<SpisakFiltri> & { m: SpisakFiltri["m"] }, period?: DashPeriod) => spisakBroi(S(f, period));

describe("spisak · плочките горе = редовете", () => {
  it("нови лийдове, набирания, вдигнали, записани, show-up, сделки", () => {
    expect(N({ m: "liidove" })).toBe(kpi(D, "liidove").value);
    expect(N({ m: "nabirania" })).toBe(kpi(D, "nabirania").value);
    const v = S({ m: "vdignali" });
    expect(v.value).toBe(kpi(D, "vdignali").value);
    expect([v.chislitel, v.znamenatel]).toEqual([5, 8]);
    // третата група — без изход, не влиза в процента
    expect(v.grupi.map((g) => [g.key, g.redove.length])).toEqual([["vdignali", 5], ["nevdignali", 3], ["bezizhod", 1]]);
    expect(N({ m: "zapisani" })).toBe(kpi(D, "zapisani").value);
    const sh = S({ m: "showup" });
    expect(sh.value).toBe(kpi(D, "showup").value);
    expect([sh.chislitel, sh.znamenatel]).toEqual([2, 3]);
    expect(N({ m: "sdelki" })).toBe(kpi(D, "sdelki").value);
  });

  it("с ?kto= — същото като таблото само за човека", () => {
    for (const kto of ["sezer", "ivailo", "georgi"]) {
      const d = buildDashboard(VHOD, { period: PERIOD, now: NOW, kto, vizhdaPari: ALL });
      expect(N({ m: "nabirania", kto })).toBe(kpi(d, "nabirania").value);
      expect(S({ m: "vdignali", kto }).value).toBe(kpi(d, "vdignali").value);
      expect(N({ m: "zapisani", kto })).toBe(kpi(d, "zapisani").value);
      expect(S({ m: "showup", kto }).value).toBe(kpi(d, "showup").value);
      expect(N({ m: "sdelki", kto })).toBe(kpi(d, "sdelki").value);
      expect(N({ m: "pografik", kto })).toBe(d.sreshti.poGrafik);
    }
  });
});

describe("spisak · фунията и срещите в периода", () => {
  it("всяка стъпка на фунията", () => {
    const m: Record<string, SpisakFiltri["m"]> = { nabirania: "nabirania", vdignali: "vdignali", razgovori: "razgovori", zapisani: "zapisani", provedeni: "provedeni", oferti: "oferti", sdelki: "sdelki" };
    for (const s of D.funia) expect([s.key, N({ m: m[s.key] })]).toEqual([s.key, s.value]);
  });

  it("по график, дошли, не дошли, отменени, преместени, без изход, предстоят", () => {
    const s = D.sreshti;
    expect([N({ m: "pografik" }), N({ m: "provedeni" }), N({ m: "nedoshli" }), N({ m: "otmeneni" }), N({ m: "premesteni" }), N({ m: "bezizhod" }), N({ m: "predstoyat" })]).toEqual([
      s.poGrafik,
      s.provedeni,
      s.neDoshli,
      s.otmeneni,
      s.premesteni,
      s.bezIzhod,
      s.predstoyat,
    ]);
    expect(S({ m: "bezizhod" }).grupi[0].redove.map((r) => r.key)).toEqual(["s:b4"]);
  });

  it("„Идват ли“ — по произход, по записал, по продукт", () => {
    for (const r of D.poProizhod) {
      expect(N({ m: "pografik", proizhod: r.key as never })).toBe(r.sreshti);
      expect(S({ m: "showup", proizhod: r.key as never }).value).toBe(r.showRate);
    }
    for (const r of D.poZapisvane) {
      expect(N({ m: "pografik", zapisal: r.key })).toBe(r.sreshti);
      expect(N({ m: "provedeni", zapisal: r.key })).toBe(r.provedeni);
    }
    for (const r of D.poProdukt) {
      expect(N({ m: "pografik", produkt: r.key })).toBe(r.sreshti);
      expect(N({ m: "nedoshli", produkt: r.key })).toBe(r.neDoshli);
    }
  });
});

describe("spisak · EOD сетъри и клоузъри", () => {
  it("всеки ред на сетър: набирания, вдигнали, follow-up, записани, DQ, уебинар, записване %, show-up", () => {
    expect(D.setteri.length).toBeGreaterThan(0);
    for (const r of D.setteri) {
      const k = r.chovek.key;
      expect(N({ m: "nabirania", kto: k })).toBe(r.nabirania);
      expect(N({ m: "vdignali", kto: k })).toBe(r.vdignali);
      expect(S({ m: "vdignali", kto: k }).value).toBe(r.vdignaliPct);
      expect(N({ m: "razgovori", kto: k })).toBe(r.razgovori);
      expect(N({ m: "followup", kto: k })).toBe(r.followUp);
      expect(N({ m: "dqobazhdane", kto: k })).toBe(r.dq);
      expect(N({ m: "uebinar", kto: k })).toBe(r.naUebinar);
      expect(N({ m: "zapisani", zapisal: k })).toBe(r.zapisani);
      expect(S({ m: "zapisvane", zapisal: k }).value).toBe(r.zapisvanePct);
      expect(S({ m: "showup", zapisal: k }).value).toBe(r.showRate);
    }
    // „Общо“
    const o = D.setteriObshto!;
    const svoi = D.setteri.map((r) => r.chovek.key).join(",");
    expect([N({ m: "nabirania" }), N({ m: "followup" }), N({ m: "zapisani", zapisal: svoi })]).toEqual([o.nabirania, o.followUp, o.zapisani]);
    expect(S({ m: "showup", zapisal: svoi }).value).toBe(o.showRate);
    expect(S({ m: "vdignali" }).value).toBe(o.vdignaliPct);
    // „Общо“ на клоузърите = целият екип
    const oc = D.closeriObshto!;
    expect([N({ m: "pografik" }), N({ m: "provedeni" }), N({ m: "sdelki" }), N({ m: "oferti" })]).toEqual([oc.poGrafik, oc.provedeni, oc.sdelki, oc.oferti]);
    expect(o.followUp).toBeGreaterThan(0);
  });

  it("всеки ред на клоузър: по график, дошли, не дошли, без изход, DQ, оферти, сделки, затваряне, стойност", () => {
    for (const r of D.closeri) {
      const k = r.chovek.key;
      expect(N({ m: "pografik", vodi: k })).toBe(r.poGrafik);
      expect(N({ m: "provedeni", vodi: k })).toBe(r.provedeni);
      expect(N({ m: "nedoshli", vodi: k })).toBe(r.neDoshli);
      expect(N({ m: "otmeneni", vodi: k })).toBe(r.otmeneni);
      expect(N({ m: "bezizhod", vodi: k })).toBe(r.bezIzhod);
      expect(N({ m: "predstoyat", vodi: k })).toBe(r.predstoyat);
      expect(N({ m: "dq", vodi: k })).toBe(r.dq);
      expect(N({ m: "oferti", vodi: k })).toBe(r.oferti);
      expect(N({ m: "sdelki", vodi: k })).toBe(r.sdelki);
      expect(S({ m: "showup", vodi: k }).value).toBe(r.showRate);
      expect(S({ m: "closerate", vodi: k }).value).toBe(r.closeRate);
      const suma = S({ m: "sdelki", vodi: k }).grupi[0].redove.reduce((s, x) => s + (x.suma ?? 0), 0);
      expect(suma).toBe(r.stoinost);
    }
  });

  it("парите се крият, когато гледащият не ги вижда", () => {
    const s = S({ m: "sdelki" }, PERIOD, () => false);
    expect(s.grupi[0].redove.length).toBe(2);
    expect(s.grupi[0].redove.every((r) => r.suma === null)).toBe(true);
  });
});

describe("spisak · „Отчет EOD“ (свой период = един ден)", () => {
  it("плочките на сетъра и клоузъра за 08.12 и 09.12", () => {
    for (const den of ["2026-12-08", "2026-12-09"]) {
      const period = dashPeriod({ ot: den, do: den, now: NOW });
      const av = avtoZaPeriod(VHOD, den, den, NOW, ALL);
      for (const r of av.setteri) {
        const k = r.chovek.key;
        expect(N({ m: "nabirania", kto: k }, period)).toBe(r.avto.nabirania);
        expect(N({ m: "vdignali", kto: k }, period)).toBe(r.avto.vdignali);
        expect(N({ m: "followup", kto: k }, period)).toBe(r.avto.followUp);
        expect(N({ m: "zapisani", zapisal: k }, period)).toBe(r.avto.zapisani);
      }
      for (const r of av.closeri) {
        const k = r.chovek.key;
        expect(N({ m: "minali", vodi: k }, period)).toBe(r.avto.sreshti);
        expect(N({ m: "provedeni", vodi: k }, period)).toBe(r.avto.dojdoha);
        expect(N({ m: "dq", vodi: k }, period)).toBe(r.avto.dq);
        expect(N({ m: "kachestveni", vodi: k }, period)).toBe(r.avto.kachestveni);
        expect(N({ m: "sdelki", vodi: k }, period)).toBe(r.avto.zatvoreni);
        expect(S({ m: "showupotchet", vodi: k }, period).znamenatel).toBe(r.avto.sreshti);
      }
    }
    // setterAvto/closerAvto са само преименуване — пазим връзката изрична
    expect(setterAvto(D.setteri[0]).nabirania).toBe(D.setteri[0].nabirania);
    expect(closerAvto(D.closeri[0]).dojdoha).toBe(D.closeri[0].provedeni);
  });
});

describe("spisak · „По дни“ — клик на ден = свой период от един ден", () => {
  it("всеки ден и всяка колона", () => {
    for (const red of D.dni) {
      const period = dashPeriod({ ot: red.key, do: red.key, now: NOW });
      expect([red.key, N({ m: "liidove" }, period)]).toEqual([red.key, red.liidove]);
      expect(N({ m: "liidove", produkt: "ai_avtomatizacii" }, period)).toBe(red.liidoveB2b);
      expect(N({ m: "liidove", produkt: "programa" }, period)).toBe(red.liidovePrograma);
      expect(N({ m: "liidove", produkt: "drugo" }, period)).toBe(red.liidoveDrugi);
      expect(N({ m: "nabirania" }, period)).toBe(red.nabirania);
      expect(N({ m: "vdignali" }, period)).toBe(red.vdignali);
      expect(N({ m: "razgovori" }, period)).toBe(red.razgovori);
      expect(N({ m: "zapisani" }, period)).toBe(red.zapisani);
      expect(N({ m: "pografik" }, period)).toBe(red.poGrafik);
      expect(N({ m: "provedeni" }, period)).toBe(red.provedeni);
      expect(N({ m: "nedoshli" }, period)).toBe(red.neDoshli);
      expect(N({ m: "sdelki" }, period)).toBe(red.sdelki);
    }
  });
});

describe("spisak · „По дни“ по седмици и месеци, и „Общо“", () => {
  it("редът на седмицата/месеца = свой период от неговите дни (отрязани до покритите)", () => {
    for (const gr of ["sedmica", "mesec"] as const) {
      for (const period of [dashPeriod({ p: "30d", now: NOW }), dashPeriod({ p: "dnes", now: NOW })]) {
        const d = buildDashboard(VHOD, { period, now: NOW, grupirane: gr, kto: "sezer", vizhdaPari: ALL });
        const pokr = pokritieNaDni(period);
        for (const red of d.dni) {
          const dn = dniNaReda(red.key, gr, pokr);
          const p = dashPeriod({ ot: dn.ot, do: dn.do, now: NOW });
          expect([red.key, N({ m: "nabirania", kto: "sezer" }, p), N({ m: "zapisani", kto: "sezer" }, p), N({ m: "pografik", kto: "sezer" }, p)]).toEqual([
            red.key,
            red.nabirania,
            red.zapisani,
            red.poGrafik,
          ]);
        }
        const po = dashPeriod({ ot: pokr.ot, do: pokr.do, now: NOW });
        expect([N({ m: "liidove" }, po), N({ m: "nabirania", kto: "sezer" }, po), N({ m: "sdelki", kto: "sezer" }, po)]).toEqual([d.dniObshto.liidove, d.dniObshto.nabirania, d.dniObshto.sdelki]);
      }
    }
    expect(dniNaReda("2026-12-07", "sedmica", { ot: "2026-11-27", do: "2026-12-10" })).toEqual({ ot: "2026-12-07", do: "2026-12-10" });
    expect(dniNaReda("2026-11", "mesec", { ot: "2026-11-27", do: "2026-12-10" })).toEqual({ ot: "2026-11-27", do: "2026-11-30" });
  });
});

describe("spisak · „От началото“", () => {
  it("бройките = таблото за целия период", () => {
    const p = dashPeriod({ p: "vsichko", nachalo: "2026-11-01", now: NOW });
    const d = buildDashboard(VHOD, { period: p, now: NOW, vizhdaPari: ALL });
    expect(N({ m: "liidove" }, p)).toBe(kpi(d, "liidove").value);
    expect(N({ m: "nabirania" }, p)).toBe(kpi(d, "nabirania").value);
    expect(N({ m: "zapisani" }, p)).toBe(kpi(d, "zapisani").value);
    expect(N({ m: "sdelki" }, p)).toBe(3); // c24 (30.11), c20, c21
    expect(N({ m: "sdelki" }, p)).toBe(kpi(d, "sdelki").value);
  });
});

describe("spisak · „Напредък“ (плъзгащ прозорец ?oti=&doi=)", () => {
  it("обажданията, разговорите и вдигналите = callStats на „Напредък“ за човека", () => {
    const refs: PersonRef[] = HORA.map((c) => (c.key === "ivailo" ? OWNER_REF : { key: c.key, name: c.name, role: c.role, kind: "team", memberId: c.memberId }));
    const split = splitByPerson(VHOD.aktivnosti, refs, VHOD.teamNames);
    for (const days of [1, 7, 30]) {
      const { cur } = windowsFor({ days, now: NOW });
      const p = dashPeriodOtMomenti(cur.from.toISOString(), cur.to.toISOString(), NOW)!;
      for (const key of ["sezer", "ivailo"]) {
        const v = callStats((split.get(key) ?? []).filter((a) => inWindow(actedAt(a), cur)));
        expect([days, key, N({ m: "nabirania", kto: key }, p), N({ m: "razgovori", kto: key }, p), N({ m: "vdignali", kto: key }, p)]).toEqual([days, key, v.calls, v.talked, v.reached]);
      }
    }
    expect(dashPeriodOtMomenti("боклук", NOW.toISOString(), NOW)).toBeNull();
    expect(dashPeriodOtMomenti(NOW.toISOString(), "2026-12-01T00:00:00Z", NOW)).toBeNull();
  });
});

describe("spisak · редовете", () => {
  it("обаждането: кой, изход, картон; студеното — без картон", () => {
    const vhod: DashVhod = {
      ...VHOD,
      aktivnosti: [...VHOD.aktivnosti, { contact_id: "prospect:p1", activity_type: "call", occurred_at: "2026-12-09T13:00:00Z", created_at: "2026-12-09T13:00:00Z", created_by: SEZER, metadata: { outcome: "no_answer", team: true, cold: true } }],
    };
    const s = spisakRedove(vhod, { m: "nabirania", kto: "sezer" }, { period: PERIOD, now: NOW, vizhdaPari: ALL });
    const c2 = s.grupi[0].redove.find((r) => r.kontaktId === "c2")!;
    expect([c2.chovek, c2.izhod, c2.vid]).toEqual([SEZER, "Не се интересува", "obazhdane"]);
    const stud = s.grupi[0].redove.find((r) => r.kontaktId === null)!;
    expect(stud.ime).toContain("без картон");
    expect(s.grupi[0].redove.find((r) => r.kontaktId === "c5")!.izhod).toBe("Записах среща");
  });

  it("срещата: кой я е записал, кой я води, изход; лийдът — неговият картон", () => {
    const s = S({ m: "pografik" });
    const b3 = s.grupi[0].redove.find((r) => r.key === "s:b3")!;
    expect([b3.chovek, b3.vodi, b3.izhod, b3.proizhod]).toEqual(["Сам", "Ивайло", "📄 Оферта", "sait"]);
    expect(S({ m: "liidove" }).grupi[0].redove.map((r) => r.kontaktId).sort()).toEqual(["L1", "L2", "L3"]);
  });

  it("за всяка метрика има име и изречение „Как се смята“", () => {
    for (const m of SPISAK_METRIKI) {
      const s = S({ m });
      expect(s.label.length).toBeGreaterThan(2);
      expect(s.kakSeSmyata.length).toBeGreaterThan(20);
    }
  });
});

describe("spisak · адресите", () => {
  it("parseSpisakFiltri и spisakHref", () => {
    const f = parseSpisakFiltri({ m: "showup", kto: "sezer", proizhod: "reklama", produkt: "x", vodi: "a b" });
    expect(f).toEqual({ m: "showup", kto: "sezer", zapisal: null, vodi: null, proizhod: "reklama", produkt: null });
    expect(parseSpisakFiltri({ m: "боклук" }).m).toBe("liidove");
    expect(spisakHref({ p: "30d" }, { m: "nabirania", kto: "sezer" })).toBe("/ekip/spisak?m=nabirania&p=30d&kto=sezer");
    expect(spisakHref({ oti: "2026-12-03T12:00:00.000Z", doi: "2026-12-10T12:00:00.000Z" }, { m: "razgovori" })).toBe(
      "/ekip/spisak?m=razgovori&oti=2026-12-03T12%3A00%3A00.000Z&doi=2026-12-10T12%3A00%3A00.000Z"
    );
    expect(spisakHref({ p: "izbor", ot: "2026-12-01", do: "2026-12-05" }, { m: "zapisani" })).toBe("/ekip/spisak?m=zapisani&ot=2026-12-01&do=2026-12-05");
    expect(periodParams(PERIOD)).toEqual({ p: "7d" });
    expect(periodParams(dashPeriod({ ot: "2026-12-01", do: "2026-12-02", now: NOW }))).toEqual({ ot: "2026-12-01", do: "2026-12-02" });
  });
});
