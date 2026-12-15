import { describe, expect, it } from "vitest";
import {
  IZCHERPAN_TYPE,
  MAX_OPITI,
  isNovPovod,
  isTeamCall,
  izcherpvaSe,
  mozheDaVrashta,
  naStalbata,
  opitEtiket,
  opitiPoKontakt,
  rabotniDniProsrocheno,
  stalbaSled,
  type OpitRow,
} from "./opiti-rules";

// 15.12.2026 е вторник; София е UTC+2 през зимата.
const sofia = (local: string) => new Date(`${local}+02:00`);
const iso = (local: string) => sofia(local).toISOString();

const call = (at: string, outcome = "no_answer", id = "c1", extra: Record<string, unknown> = {}): OpitRow => ({
  contact_id: id,
  activity_type: "call",
  occurred_at: iso(at),
  metadata: { team: true, outcome, ...extra },
});
const act = (type: string, at: string, metadata: Record<string, unknown> = {}, id = "c1"): OpitRow => ({
  contact_id: id,
  activity_type: type,
  occurred_at: iso(at),
  metadata,
});
const desc = (rows: OpitRow[]) => [...rows].sort((a, b) => b.occurred_at.localeCompare(a.occurred_at));

describe("броячът на опитите", () => {
  it("брои само обажданията на екипа — не Ели, не Ивайло, не напомнянията", () => {
    const rows = desc([
      call("2026-12-10T10:00:00"),
      call("2026-12-11T10:00:00", "talked"),
      act("call", "2026-12-12T10:00:00", { outcome: "no_answer" }), // Ивайло (без team)
      act("voice_outbound", "2026-12-12T11:00:00", {}), // Ели
      call("2026-12-13T10:00:00", "no_answer", "c1", { napomnyane: true }),
      act("viber_sent", "2026-12-13T12:00:00", { team: true }),
    ]);
    expect(opitiPoKontakt(rows).get("c1")?.opit).toBe(2);
  });

  it("нулира се при нов повод от човека (нова заявка, отговор, уебинар)", () => {
    for (const t of ["meta_lead", "email_received", "uebinar_registration", "website_form", "viber_received"]) {
      const rows = desc([call("2026-12-01T10:00:00"), call("2026-12-02T10:00:00"), act(t, "2026-12-05T09:00:00"), call("2026-12-08T10:00:00")]);
      expect(opitiPoKontakt(rows).get("c1")?.opit, t).toBe(1);
    }
  });

  it("нулира се, когато картонът е даден наново на екипа — но не и при продавач (sales)", () => {
    const vrnat = desc([call("2026-12-01T10:00:00"), act("team_assigned", "2026-12-05T09:00:00", { kind: "given", vrnat: true })]);
    expect(opitiPoKontakt(vrnat).get("c1")?.opit).toBe(0);
    const sales = desc([call("2026-12-01T10:00:00"), act("team_assigned", "2026-12-05T09:00:00", { kind: "sales" })]);
    expect(opitiPoKontakt(sales).get("c1")?.opit).toBe(1);
    expect(isNovPovod({ activity_type: "team_assigned", metadata: { kind: "relead" } })).toBe(true);
    expect(isTeamCall({ activity_type: "call", metadata: { team: true, booking_msg: true } })).toBe(false);
  });

  it("брои поотделно за всеки картон", () => {
    const rows = desc([call("2026-12-01T10:00:00", "no_answer", "a"), call("2026-12-02T10:00:00", "no_answer", "a"), call("2026-12-02T11:00:00", "no_answer", "b")]);
    const m = opitiPoKontakt(rows);
    expect(m.get("a")?.opit).toBe(2);
    expect(m.get("b")?.opit).toBe(1);
  });
});

describe("изчерпване и връщане", () => {
  const sedem = Array.from({ length: MAX_OPITI }, (_, i) => call(`2026-12-0${i + 1}T10:00:00`));
  const marker = act(IZCHERPAN_TYPE, "2026-12-07T10:00:01");

  it("седмият опит „не вдигна“ изчерпва; по-ранен или с разговор — не", () => {
    expect(izcherpvaSe(7, true)).toBe(true);
    expect(izcherpvaSe(8, true)).toBe(true);
    expect(izcherpvaSe(6, true)).toBe(false);
    expect(izcherpvaSe(7, false)).toBe(false);
  });

  it("сигнал от човека след изчерпването нулира брояча, но картата остава в „Изчерпани“", () => {
    for (const t of ["email_received", "uebinar_registration", "website_form"]) {
      const v = opitiPoKontakt(desc([...sedem, marker, act(t, "2026-12-08T09:00:00")])).get("c1");
      expect(v?.izcherpanAt, t).toBe(marker.occurred_at);
      expect(v?.opit, t).toBe(0);
    }
    // нова заявка от рекламата идва с „дадено наново на екипа“ (relead) и вади картата от „Изчерпани“
    const r = opitiPoKontakt(desc([...sedem, marker, act("meta_lead", "2026-12-08T09:00:00"), act("team_assigned", "2026-12-08T09:00:01", { kind: "relead" })])).get("c1");
    expect(r?.izcherpanAt).toBeNull();
    expect(r?.opit).toBe(0);
  });

  it("маркерът важи, докато след него няма обаждане или връщане на екипа", () => {
    expect(opitiPoKontakt(desc([...sedem, marker])).get("c1")?.izcherpanAt).toBe(marker.occurred_at);
    // Сам се обади и Сезер записа разговора
    expect(opitiPoKontakt(desc([...sedem, marker, call("2026-12-09T10:00:00", "talked")])).get("c1")?.izcherpanAt).toBeNull();
    // ↩ Върнат: маркерът не важи и броячът е 0
    const v = opitiPoKontakt(desc([...sedem, marker, act("team_assigned", "2026-12-10T09:00:00", { kind: "given", vrnat: true })])).get("c1");
    expect(v?.izcherpanAt).toBeNull();
    expect(v?.opit).toBe(0);
  });

  it("връщат само Ивайло и мениджърът (не консултантът, не сетърът)", () => {
    expect(mozheDaVrashta({ kind: "owner" })).toBe(true);
    expect(mozheDaVrashta({ kind: "member", member: { role: "manager" } })).toBe(true);
    expect(mozheDaVrashta({ kind: "member", member: { role: "manager", org: "konsultant" } })).toBe(false);
    expect(mozheDaVrashta({ kind: "member", member: { role: "setter" } })).toBe(false);
  });
});

describe("стълбата", () => {
  it("на официален празник вторият опит не е същия ден", () => {
    // 24.12.2026 (четвъртък, почивен): +3 ч би било 13:00 същия ден → следващият работен ден е 29.12 10:00
    expect(stalbaSled(1, sofia("2026-12-24T10:00:00"))?.toISOString()).toBe(iso("2026-12-29T10:00:00"));
  });

  it("2-ри опит след 3 ч в работно време", () => {
    expect(stalbaSled(1, sofia("2026-12-15T10:00:00"))?.toISOString()).toBe(iso("2026-12-15T13:00:00"));
    expect(stalbaSled(1, sofia("2026-12-15T15:00:00"))?.toISOString()).toBe(iso("2026-12-15T18:00:00"));
  });

  it("2-ри опит извън 09:00–18:00 или в уикенд → следващия работен ден 10:00", () => {
    expect(stalbaSled(1, sofia("2026-12-15T16:30:00"))?.toISOString()).toBe(iso("2026-12-16T10:00:00"));
    expect(stalbaSled(1, sofia("2026-12-18T17:00:00"))?.toISOString()).toBe(iso("2026-12-21T10:00:00"));
    expect(stalbaSled(1, sofia("2026-12-19T11:00:00"))?.toISOString()).toBe(iso("2026-12-21T10:00:00"));
  });

  it("3-ти утре 10:00, 4-ти утре 15:00, 5-ти след 2 дни, 6-ти след 3, 7-ми след 5", () => {
    const t = sofia("2026-12-15T13:00:00"); // вторник
    expect(stalbaSled(2, t)?.toISOString()).toBe(iso("2026-12-16T10:00:00"));
    expect(stalbaSled(3, t)?.toISOString()).toBe(iso("2026-12-16T15:00:00"));
    expect(stalbaSled(4, t)?.toISOString()).toBe(iso("2026-12-17T10:00:00"));
    expect(stalbaSled(5, t)?.toISOString()).toBe(iso("2026-12-18T10:00:00"));
    // +5 дни = неделя → понеделник
    expect(stalbaSled(6, t)?.toISOString()).toBe(iso("2026-12-21T10:00:00"));
  });

  it("след 7-ия опит няма следващ", () => {
    expect(stalbaSled(7, sofia("2026-12-15T13:00:00"))).toBeNull();
  });

  it("петък следобед: 4-ти опит е в понеделник 15:00", () => {
    expect(stalbaSled(3, sofia("2026-12-18T16:00:00"))?.toISOString()).toBe(iso("2026-12-21T15:00:00"));
  });
});

describe("ескалацията чака стълбата", () => {
  it("просрочването се мери в работни дни", () => {
    const next = iso("2026-12-18T10:00:00"); // петък
    expect(rabotniDniProsrocheno(next, sofia("2026-12-18T17:00:00"))).toBe(0);
    expect(rabotniDniProsrocheno(next, sofia("2026-12-20T07:00:00"))).toBe(0); // неделя
    expect(rabotniDniProsrocheno(next, sofia("2026-12-22T07:00:00"))).toBe(2); // пон + вт
    expect(rabotniDniProsrocheno(next, sofia("2026-12-23T07:00:00"))).toBe(3);
    expect(rabotniDniProsrocheno(iso("2026-12-25T10:00:00"), sofia("2026-12-15T07:00:00"))).toBe(0);
  });

  it("на стълбата = започнато, под 7, насрочено и просрочено до 2 работни дни", () => {
    const next = iso("2026-12-18T10:00:00");
    expect(naStalbata(3, next, sofia("2026-12-22T07:00:00"))).toBe(true);
    expect(naStalbata(3, next, sofia("2026-12-23T07:00:00"))).toBe(false);
    expect(naStalbata(0, next, sofia("2026-12-18T07:00:00"))).toBe(false);
    expect(naStalbata(7, next, sofia("2026-12-18T07:00:00"))).toBe(false);
    expect(naStalbata(3, null, sofia("2026-12-18T07:00:00"))).toBe(false);
  });
});

describe("надписът на картата", () => {
  it("Опит N от 7 е предстоящото обаждане", () => {
    expect(opitEtiket(0)).toBe("Опит 1 от 7");
    expect(opitEtiket(6)).toBe("Опит 7 от 7");
    expect(opitEtiket(7)).toBe("Над 7 опита");
  });
});
