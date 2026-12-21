import { describe, expect, it } from "vitest";
import { izdaniyaZaNapomnyaniya, sastaviSpisaka, type KontaktRow } from "./napomnyaniya-rules";
import { IZDANIYA, type Izdanie } from "@/lib/uebinar/izdaniya";

const NOV = "dopalnitelen-dohod-dekemvri";
const STAR = "pokazhi-ne-prodavai";
const k = (id: string, extra: Partial<KontaktRow> = {}): KontaktRow => ({ id, full_name: `Човек ${id}`, phone: "0888123456", stage: "lead", followup_status: null, ...extra });

describe("napomnyaniya: двете групи", () => {
  const base = {
    novSlug: NOV,
    starSlug: STAR,
    regs: [
      { contact_id: "a", occurred_at: "2026-12-01T10:00:00Z", uebinar: NOV },
      { contact_id: "b", occurred_at: "2026-11-25T10:00:00Z", uebinar: STAR }, // не дойде
      { contact_id: "c", occurred_at: "2026-11-25T11:00:00Z", uebinar: STAR }, // дойде
      { contact_id: "d", occurred_at: "2026-11-25T12:00:00Z", uebinar: STAR }, // записан и за новото
      { contact_id: "d", occurred_at: "2026-12-01T12:00:00Z", uebinar: NOV },
      { contact_id: "e", occurred_at: "2026-11-25T13:00:00Z", uebinar: STAR }, // без ред в присъствието
      { contact_id: "f", occurred_at: "2026-11-25T14:00:00Z", uebinar: STAR }, // не дойде, но записа час
      { contact_id: "g", occurred_at: "2026-12-01T14:00:00Z", uebinar: NOV }, // отписан
      { contact_id: "h", occurred_at: "2026-12-01T15:00:00Z", uebinar: NOV }, // отказал (lost)
      { contact_id: "i", occurred_at: "2026-12-01T16:00:00Z", uebinar: NOV }, // без телефон
    ],
    kontakti: ["a", "b", "c", "d", "e", "f", "g"].map((id) => k(id)).concat([k("h", { stage: "lost", followup_status: "not_interested" }), k("i", { phone: null })]),
    prisastvie: [
      { contact_id: "b", segment: "ne_doshal", zapisal_chas_at: null },
      { contact_id: "c", segment: "oferta", zapisal_chas_at: null },
      { contact_id: "d", segment: "ne_doshal", zapisal_chas_at: null },
      { contact_id: "f", segment: "ne_doshal", zapisal_chas_at: "2026-11-30T10:00:00Z" },
    ],
    otpisani: ["g"],
    obazhdaniya: [],
  };

  it("новите — без отписаните, отказалите и без телефон; изпусналите — само недошлите", () => {
    const s = sastaviSpisaka(base);
    expect(s.novi.map((r) => r.id).sort()).toEqual(["a", "d"]);
    expect(s.izpusnali.map((r) => r.id).sort()).toEqual(["b", "e"]);
    expect(s.broyach).toEqual({ zvanni: 0, potvardili: 0, nevdignali: 0, otkazali: 0, ostavat: 4 });
  });

  it("последният бутон решава статуса; звъннатите слизат надолу; броячът", () => {
    const s = sastaviSpisaka({
      ...base,
      obazhdaniya: [
        { contact_id: "a", occurred_at: "2026-12-02T10:00:00Z", created_by: "Росенка Симеонова", outcome: "no_answer" },
        { contact_id: "a", occurred_at: "2026-12-03T10:00:00Z", created_by: "Росенка Симеонова", outcome: "confirmed_webinar" },
        { contact_id: "b", occurred_at: "2026-12-02T11:00:00Z", created_by: "Росенка Симеонова", outcome: "declined_webinar" },
        { contact_id: "e", occurred_at: "2026-12-02T12:00:00Z", created_by: "Росенка Симеонова", outcome: "no_answer" },
      ],
    });
    expect(s.novi.map((r) => [r.id, r.status])).toEqual([
      ["d", "chaka"],
      ["a", "confirmed_webinar"],
    ]);
    expect(s.novi[1].opiti).toBe(2);
    expect(s.izpusnali.map((r) => [r.id, r.status])).toEqual([
      ["e", "no_answer"],
      ["b", "declined_webinar"],
    ]);
    expect(s.broyach).toEqual({ zvanni: 3, potvardili: 1, nevdignali: 1, otkazali: 1, ostavat: 1 });
  });
});

describe("napomnyaniya: не пречат на опашката, броят се в „Днес“", () => {
  it("обаждането-напомняне не е опит в опашката на сетъра", async () => {
    const { summarizeAttempts } = await import("./queue-rules");
    const m = summarizeAttempts([
      { contact_id: "x", activity_type: "call", title: "Напомняне", occurred_at: "2026-12-02T10:00:00Z", created_by: "Росенка", metadata: { outcome: "no_answer", napomnyane: true } },
    ]);
    expect(m.get("x")?.count ?? 0).toBe(0);
    expect(m.get("x")?.noAnswer ?? 0).toBe(0);
  });
  it("„Ще дойде“ е разговор, „Няма да дойде“ — вдигнал, но отказ", async () => {
    const { callOutcome } = await import("./napredak-rules");
    expect(callOutcome({ metadata: { outcome: "confirmed_webinar" } })).toBe("talked");
    expect(callOutcome({ metadata: { outcome: "declined_webinar" } })).toBe("not_interested");
    expect(callOutcome({ metadata: { outcome: "no_answer" } })).toBe("no_answer");
  });
});

describe("napomnyaniya: кои издания (04.12.2026)", () => {
  const sled: Izdanie = { slug: "sledvasht", dateISO: "2026-12-10T19:00:00+02:00", dateLabel: "x", label: "10.12", name: "x" };
  it("преди 03.12: новото е 03.12, миналото — 29.11", () => {
    const r = izdaniyaZaNapomnyaniya(new Date("2026-12-02T10:00:00+02:00"));
    expect([r.novo?.label, r.minalo?.label]).toEqual(["03.12", "29.11"]);
  });
  it("след 03.12 без нова дата: новото няма, „изпуснаха“ е 03.12", () => {
    const r = izdaniyaZaNapomnyaniya(new Date("2026-12-04T10:00:00+02:00"));
    expect(r.novo).toBeNull();
    expect(r.minalo?.label).toBe("03.12");
  });
  it("с обявена следваща дата: новото е тя, миналото — 03.12", () => {
    const r = izdaniyaZaNapomnyaniya(new Date("2026-12-04T10:00:00+02:00"), [...IZDANIYA, sled]);
    expect([r.novo?.label, r.minalo?.label]).toEqual(["10.12", "03.12"]);
  });
  it("без ново издание групата „новите“ е празна, дори с записвания без slug", () => {
    const s = sastaviSpisaka({
      novSlug: null,
      starSlug: NOV,
      regs: [
        { contact_id: "a", occurred_at: "2026-12-01T10:00:00Z", uebinar: NOV },
        { contact_id: "b", occurred_at: "2026-12-01T10:00:00Z", uebinar: null },
      ],
      kontakti: [k("a"), k("b")],
      prisastvie: [{ contact_id: "a", segment: "ne_doshal", zapisal_chas_at: null }],
      otpisani: [],
      obazhdaniya: [],
    });
    expect(s.novi).toEqual([]);
    expect(s.izpusnali.map((r) => r.id)).toEqual(["a"]);
  });
});
