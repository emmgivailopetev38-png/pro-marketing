import { describe, expect, it } from "vitest";
import { leadStatus, matchesQuery, sourceLabel, summarizeLeadActivities, type LeadActivityRow, isUebinarSource, isFirmaLead, uebinarIzdanieLabel, izdanieOtZapisvaniya } from "./liidove-rules";
import { callOutcome, closerStats, sofiaDayStart, type NapredakBooking, type PersonRef } from "./napredak-rules";

const NOW = new Date("2026-11-24T16:00:00Z");
const act = (contact_id: string, activity_type: string, outcome: string | null, at: string): LeadActivityRow => ({
  contact_id,
  activity_type,
  title: `${activity_type} ${outcome ?? ""}`,
  occurred_at: at,
  created_by: "Сезер Дурмуш",
  metadata: outcome ? { outcome } : {},
});

describe("всички лийдове: групата на човека", () => {
  const s = summarizeLeadActivities([
    act("a", "call", "no_answer", "2026-11-20T10:00:00Z"),
    act("b", "call", "no_answer", "2026-11-20T10:00:00Z"),
    act("b", "call", "talked", "2026-11-21T10:00:00Z"),
    act("c", "call", "dq", "2026-11-22T10:00:00Z"),
    act("d", "voice_outbound", null, "2026-11-22T10:00:00Z"),
  ]);
  const base = { stage: "lead", followupStatus: null, bookings: [] };

  it("нечут, не вдига, говорили, DQ", () => {
    expect(leadStatus({ ...base, activity: null }, NOW)).toBe("nov");
    expect(leadStatus({ ...base, activity: s.get("a")! }, NOW)).toBe("ne_vdiga");
    expect(leadStatus({ ...base, activity: s.get("b")! }, NOW)).toBe("govorili");
    expect(leadStatus({ ...base, activity: s.get("c")! }, NOW)).toBe("dq");
    expect(leadStatus({ ...base, activity: s.get("d")! }, NOW)).toBe("ne_vdiga");
    expect(s.get("b")?.calls).toBe(2);
  });

  it("срещата решава: предстояща > дошъл > не дошъл; клиентът е най-отгоре", () => {
    const past = { status: "completed", scheduled_at: "2026-11-20T09:00:00Z" };
    const noShow = { status: "no_show", scheduled_at: "2026-11-21T09:00:00Z" };
    const next = { status: "accepted", scheduled_at: "2026-11-26T09:00:00Z" };
    expect(leadStatus({ ...base, activity: null, bookings: [past, next] }, NOW)).toBe("sreshta");
    expect(leadStatus({ ...base, activity: null, bookings: [past] }, NOW)).toBe("doshal");
    expect(leadStatus({ ...base, activity: null, bookings: [past, noShow] }, NOW)).toBe("ne_doshal");
    expect(leadStatus({ ...base, stage: "won", activity: s.get("c")!, bookings: [noShow] }, NOW)).toBe("klient");
    expect(leadStatus({ ...base, stage: "offer_sent", activity: null, bookings: [past] }, NOW)).toBe("oferta");
    expect(leadStatus({ ...base, stage: "lost", activity: s.get("b")!, bookings: [] }, NOW)).toBe("otkaz");
  });

  it("откъде и търсенето", () => {
    expect(sourceLabel("meta_lead", { ad: "Видео 1", campaign: "К" })).toBe("Meta · Видео 1");
    expect(sourceLabel("uebinar-pari", null)).toMatch(/^🎓 Уебинар \d{2}\.\d{2}$/);
    expect(isUebinarSource("uebinar-pokazhi-ne-prodavai")).toBe(true);
    expect(isUebinarSource("meta_lead")).toBe(false);
    const izd = [
      { slug: "pokazhi-ne-prodavai", label: "29.11" },
      { slug: "dopalnitelen-dohod-dekemvri", label: "03.12" },
    ];
    expect(uebinarIzdanieLabel("uebinar-dopalnitelen-dohod-dekemvri", izd)).toBe("03.12");
    expect(uebinarIzdanieLabel("uebinar-pokazhi-ne-prodavai", izd)).toBe("29.11");
    // голо „uebinar“ и непознат slug = от преди сегашната фуния → най-старото издание
    expect(uebinarIzdanieLabel("uebinar", izd)).toBe("29.11");
    expect(uebinarIzdanieLabel("uebinar-nepoznat", izd)).toBe("29.11");
    expect(uebinarIzdanieLabel("meta_lead", izd)).toBe(null);
    const row = { name: "Иван Петров", phone: "+359 888 123 456", email: null, company: null, business: "автосервиз" };
    expect(matchesQuery(row, "0888123456")).toBe(true);
    expect(matchesQuery(row, "автосерв")).toBe(true);
    expect(matchesQuery(row, "мария")).toBe(false);
  });
});

describe("метриките: DQ, срещите на клоузъра, „Днес“", () => {
  it("DQ е отделен изход от разговора", () => {
    expect(callOutcome({ metadata: { outcome: "dq" } })).toBe("dq");
    expect(callOutcome({ metadata: { outcome: "not_interested" } })).toBe("not_interested");
  });

  it("срещите се броят на клоузъра, който ги води — по часа им", () => {
    const teo: PersonRef = { key: "teodor", name: "Теодор", role: "sales", kind: "team", memberId: "t" };
    const b = (id: string, status: string, at: string, closer: string | null): NapredakBooking => ({ id, status, scheduled_at: at, created_at: "2026-11-01T10:00:00Z", notes: null, closer });
    const s = closerStats(
      [
        b("1", "completed", "2026-11-20T09:00:00Z", "Теодор"),
        b("2", "no_show", "2026-11-21T09:00:00Z", "теодор"),
        b("3", "accepted", "2026-11-22T09:00:00Z", "Теодор"),
        b("4", "accepted", "2026-11-27T09:00:00Z", "Теодор"),
        b("5", "completed", "2026-11-20T09:00:00Z", "Джордж Мандаджиев"),
      ],
      teo,
      { from: new Date("2026-11-17T00:00:00Z"), to: NOW },
      NOW
    );
    expect(s).toMatchObject({ scheduled: 3, held: 1, noShow: 1, pastUnmarked: 1, upcoming: 1, showRate: 50 });
  });

  it("„Днес“ започва от полунощ в София — зима и лято", () => {
    expect(sofiaDayStart(new Date("2026-11-24T16:00:00Z")).toISOString()).toBe("2026-11-23T22:00:00.000Z");
    expect(sofiaDayStart(new Date("2026-07-10T08:00:00Z")).toISOString()).toBe("2026-07-09T21:00:00.000Z");
  });
});

describe("„🏢 Фирми“: кой е фирмен лийд", () => {
  it("бизнес реклама, сайт, Ели, АЗ — фирма", () => {
    expect(isFirmaLead({ source: "meta_lead", campaign: "ProMarketing · ОБЩА · AI + автоматизации + камери + гласов агент · LEADS" })).toBe(true);
    expect(isFirmaLead({ source: "meta_lead", campaign: "ProMarketing · АЗ ОБУЧЕНИЕ · държавата плаща 100 % AI обучението на екипа" })).toBe(true);
    expect(isFirmaLead({ source: "website_form" })).toBe(true);
    expect(isFirmaLead({ source: "voice_web" })).toBe(true);
    expect(isFirmaLead({ source: "sait-obuchenie-az" })).toBe(true);
  });
  it("уебинар, Академия, трейдинг и кампаниите за частни лица — не", () => {
    expect(isFirmaLead({ source: "uebinar-pokazhi-ne-prodavai", company: "ЕТ Иван" })).toBe(false);
    expect(isFirmaLead({ source: "akademia", company: "Фирма ООД" })).toBe(false);
    expect(isFirmaLead({ source: "trading_funnel" })).toBe(false);
    expect(isFirmaLead({ source: "meta_lead", campaign: "ProMarketing · ПАРИ С AI · менторска 4 мес (платена)", business: "счетоводител" })).toBe(false);
    expect(isFirmaLead({ source: "meta_lead", campaign: "ProMarketing · ПОКРАЙ РАБОТАТА · AI доход за хора на заплата" })).toBe(false);
    expect(isFirmaLead({ source: "meta_lead", campaign: "Реклама", form: "Академия · Менторска програма" })).toBe(false);
  });
  it("календарът и непознат източник — само с попълнена фирма или дейност", () => {
    expect(isFirmaLead({ source: "cal_booking" })).toBe(false);
    expect(isFirmaLead({ source: "cal_booking", company: "Автосервиз" })).toBe(true);
    expect(isFirmaLead({ source: null, business: "  " })).toBe(false);
  });
});

describe("изданието на човека по записванията (04.12.2026)", () => {
  const izd = [
    { slug: "pokazhi-ne-prodavai", label: "29.11", dateISO: "2026-11-29T19:00:00+02:00" },
    { slug: "dopalnitelen-dohod-dekemvri", label: "03.12", dateISO: "2026-12-03T19:00:00+02:00" },
  ];
  it("записан и за двете — и двете, последното е новото (source е старото)", () => {
    const r = izdanieOtZapisvaniya(
      [{ uebinar: "dopalnitelen-dohod-dekemvri" }, { uebinar: "pokazhi-ne-prodavai", date_iso: "2026-11-29T19:00:00+02:00" }],
      "uebinar-pokazhi-ne-prodavai",
      izd
    );
    expect(r).toEqual({ izdaniya: ["29.11", "03.12"], posledno: "03.12" });
  });
  it("по датата, когато няма slug; повторно записване не се дублира", () => {
    expect(izdanieOtZapisvaniya([{ date_iso: "2026-12-03T19:00:00+02:00" }, { uebinar: "dopalnitelen-dohod-dekemvri" }], "meta_lead", izd)).toEqual({
      izdaniya: ["03.12"],
      posledno: "03.12",
    });
  });
  it("без записване — резервно по source; не-уебинарен — нищо", () => {
    expect(izdanieOtZapisvaniya([], "uebinar-pokazhi-ne-prodavai", izd)).toEqual({ izdaniya: ["29.11"], posledno: "29.11" });
    expect(izdanieOtZapisvaniya([], "meta_lead", izd)).toEqual({ izdaniya: [], posledno: null });
    expect(izdanieOtZapisvaniya([{ uebinar: "nepoznat" }], "uebinar-dopalnitelen-dohod-dekemvri", izd).posledno).toBe("03.12");
  });
});
