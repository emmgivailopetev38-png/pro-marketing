import { describe, expect, it } from "vitest";
import {
  aktVidimZa,
  izhodNaObazhdane,
  lichnoDemoAkt,
  izhodNaSreshta,
  kartonVidimZa,
  kolkoDaPokazhe,
  linkNaAkt,
  poDni,
  sreshtaVidimaZa,
  tekstNaAkt,
  tipEtiket,
  vremevaLinia,
  iztochnikZaEkipa,
  type KartonAkt,
  type KartonSreshta,
} from "./karton-rules";
import { etapLabel } from "./etapi";

const akt = (id: string, at: string, type = "note", extra: Partial<KartonAkt> = {}): KartonAkt => ({ id, type, title: null, body: null, at, by: null, metadata: null, ...extra });
const sr = (id: string, at: string, extra: Partial<KartonSreshta> = {}): KartonSreshta => ({
  id,
  at,
  status: "accepted",
  minutes: 45,
  closerId: null,
  closer: null,
  bookedBy: null,
  recording: null,
  meetUrl: null,
  notes: [],
  ...extra,
});
const owner = { kind: "owner" } as const;
const ekip = { kind: "member", pari: true } as const;
const konsultant = { kind: "member", pari: false } as const;

describe("картонът — кой какво вижда", () => {
  it("личните източници на Ивайло (hermes, manual) — само той", () => {
    expect(kartonVidimZa("hermes", owner)).toBe(true);
    expect(kartonVidimZa("hermes", ekip)).toBe(false);
    expect(kartonVidimZa(" manual ", ekip)).toBe(false);
    expect(kartonVidimZa("meta_lead", ekip)).toBe(true);
    expect(kartonVidimZa(null, ekip)).toBe(false);
    expect(kartonVidimZa("website_form", ekip)).toBe(false);
  });

  it("записите с пари — не и за консултанта", () => {
    expect(aktVidimZa({ type: "payment_received" }, konsultant)).toBe(false);
    expect(aktVidimZa({ type: "offer_sent" }, konsultant)).toBe(false);
    expect(aktVidimZa({ type: "call" }, konsultant)).toBe(true);
    expect(aktVidimZa({ type: "invoice" }, ekip)).toBe(true);
    expect(aktVidimZa({ type: "invoice" }, owner)).toBe(true);
  });

  it("личните демота на Ивайло: записите demo_created/demo_sent/demo_view с такъв път — само той", () => {
    const lichni = new Set(["/demo/protokol/tisoft"]);
    const sazdadeno = { type: "demo_created", metadata: { demo_path: "/demo/protokol/tisoft" } };
    const prateno = { type: "demo_sent", metadata: { demo_path: "/demo/protokol/tisoft" } };
    const drugo = { type: "demo_sent", metadata: { demo_path: "/demo/programa/drug" } };
    expect(lichnoDemoAkt(sazdadeno, lichni)).toBe(true);
    expect(lichnoDemoAkt({ type: "demo_view", metadata: { demo_path: "/demo/protokol/tisoft" } }, lichni)).toBe(true);
    expect(lichnoDemoAkt(drugo, lichni)).toBe(false);
    expect(lichnoDemoAkt({ type: "note", metadata: { demo_path: "/demo/protokol/tisoft" } }, lichni)).toBe(false);
    expect(aktVidimZa(sazdadeno, ekip, lichni)).toBe(false);
    expect(aktVidimZa(prateno, ekip, lichni)).toBe(false);
    expect(aktVidimZa(drugo, ekip, lichni)).toBe(true);
    expect(aktVidimZa(sazdadeno, owner, lichni)).toBe(true);
  });

  it("срещите на Ивайло (без водещ от екипа) — само той", () => {
    const ids = new Set(["g"]);
    expect(sreshtaVidimaZa({ closerId: null }, ekip, ids)).toBe(false);
    expect(sreshtaVidimaZa({ closerId: null }, owner, ids)).toBe(true);
    expect(sreshtaVidimaZa({ closerId: "g" }, ekip, ids)).toBe(true);
    expect(sreshtaVidimaZa({ closerId: "x" }, ekip, ids)).toBe(false);
  });
});

describe("лийдовете на екипа — Meta, записаните от сайта и вписаните от екипа (17.12.2026)", () => {
  it("личните на Ивайло (hermes, manual) и всичко извън тези източници не са за екипа", () => {
    for (const s of ["hermes", " manual ", "website_form", "voice_web", "voice_phone", "akademia", "sait-obuchenie-az", "site_chatbot", "trading_funnel", "", null, undefined]) {
      expect(iztochnikZaEkipa(s)).toBe(false);
    }
  });
  it("Meta формите, Meta → нашата страница, записаните за среща от сайта, вписаните от екипа и уебинарът са за екипа", () => {
    for (const s of ["meta_lead", "konsultacia", "programa", "booking_site", "cal_booking", "ekip_ruchno", "cold_call", "webinar", " meta_lead ", "uebinar-dopalnitelen-dohod-dekemvri", "kampania"]) {
      expect(iztochnikZaEkipa(s)).toBe(true);
    }
  });
});

describe("изходите и етикетите", () => {
  const now = new Date("2026-12-15T12:00:00Z");
  it("срещата", () => {
    expect(izhodNaSreshta("completed", "2026-12-01T10:00:00Z", now).label).toBe("✅ дошъл");
    expect(izhodNaSreshta("no_show", "2026-12-01T10:00:00Z", now).label).toBe("🙈 не дошъл");
    expect(izhodNaSreshta("rejected", "2026-12-01T10:00:00Z", now).label).toBe("❌ отменена");
    expect(izhodNaSreshta("accepted", "2026-12-01T10:00:00Z", now).label).toBe("⚠️ без изход");
    expect(izhodNaSreshta("accepted", "2026-12-20T10:00:00Z", now).label).toBe("📅 предстои");
  });

  it("обаждането, типът, етапът", () => {
    expect(izhodNaObazhdane({ type: "call", metadata: { outcome: "no_answer" } })).toBe("📵 не вдигна");
    expect(izhodNaObazhdane({ type: "call", metadata: { outcome: "nov_kod" } })).toBe("nov_kod");
    expect(izhodNaObazhdane({ type: "note", metadata: { outcome: "no_answer" } })).toBeNull();
    expect(tipEtiket("demo_sent")).toBe("📤 Демото пратено");
    expect(tipEtiket("client_message")).toBe("💬 Клиентът написа");
    expect(tipEtiket("nyakakav")).toBe("• nyakakav");
    expect(etapLabel("won")).toBe("клиент");
    expect(etapLabel("nov")).toBe("nov");
    expect(etapLabel(null)).toBe("—");
  });

  it("линкът и текстът на записа", () => {
    expect(linkNaAkt({ title: "x", body: null, metadata: { pdf_url: "https://a.bg/o.pdf" } })).toBe("https://a.bg/o.pdf");
    expect(linkNaAkt({ title: "🎁 Демо: X · https://promarketing.pw/demo/a/b?k=12345678.", body: null, metadata: null })).toBe("https://promarketing.pw/demo/a/b?k=12345678");
    expect(linkNaAkt({ title: "без линк", body: "", metadata: { url: "javascript:alert(1)" } })).toBeNull();
    expect(tekstNaAkt({ body: " ", metadata: { note: "иска CRM" } })).toBe("иска CRM");
    expect(tekstNaAkt({ body: null, metadata: null })).toBeNull();
  });
});

describe("времевата линия", () => {
  it("записите и срещите заедно, най-новото горе, по дни (София)", () => {
    const l = vremevaLinia(
      [akt("a1", "2026-12-14T22:30:00Z"), akt("a2", "2026-12-10T09:00:00Z"), akt("a3", "2026-12-12T08:00:00Z")],
      [sr("s1", "2026-12-12T08:00:00Z"), sr("s2", "2026-12-16T10:00:00Z")]
    );
    expect(l.map((r) => (r.kind === "akt" ? r.akt.id : r.sreshta.id))).toEqual(["s2", "a1", "s1", "a3", "a2"]);
    const dni = poDni(l);
    // 22:30 UTC на 14.12 е вече 00:30 на 15.12 в София
    expect(dni.map((d) => [d.den, d.redove.length])).toEqual([
      ["2026-12-16", 1],
      ["2026-12-15", 1],
      ["2026-12-12", 2],
      ["2026-12-10", 1],
    ]);
  });

  it("„покажи още“ — между 50 и 2 000", () => {
    expect(kolkoDaPokazhe(undefined)).toBe(80);
    expect(kolkoDaPokazhe("abc")).toBe(80);
    expect(kolkoDaPokazhe("10")).toBe(50);
    expect(kolkoDaPokazhe("180")).toBe(180);
    expect(kolkoDaPokazhe("99999")).toBe(2000);
  });
});
