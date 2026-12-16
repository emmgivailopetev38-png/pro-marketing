import { describe, expect, it } from "vitest";
import { kontaktiTarsyashtiBezplatno, neSeZvaniZaProdazhba, razdeliZaZvanene, tarsiBezplatno } from "./bezplatno";
import { RUCHEN_IZVOR } from "./ruchen";
import { summarizeAttempts, type AttemptRow } from "@/lib/team/queue-rules";

const fd = (investicia: string) => [
  { name: "full_name", values: ["Мария"] },
  { name: "phone_number", values: ["+359888123456"] },
  { name: "investicia", values: [investicia] },
];

describe("tarsiBezplatno", () => {
  it("investicia = bezplatno → търси безплатно", () => {
    expect(tarsiBezplatno(fd("bezplatno"))).toBe(true);
    expect(tarsiBezplatno([{ name: "investicia", values: [" Bezplatno "] }])).toBe(true);
  });

  it("другите отговори (веднага, разсрочено, да, проучвам) — не", () => {
    for (const v of ["vednaga", "razsrocheno", "da", "prouchvam"]) expect(tarsiBezplatno(fd(v))).toBe(false);
  });

  it("по-общо: „bezplatno“ на друг въпрос (старата „Пари с AI“: cel)", () => {
    expect(tarsiBezplatno([{ name: "cel", values: ["bezplatno"] }])).toBe(true);
  });

  it("празно, null, счупено — не", () => {
    expect(tarsiBezplatno(null)).toBe(false);
    expect(tarsiBezplatno(undefined)).toBe(false);
    expect(tarsiBezplatno("bezplatno")).toBe(false);
    expect(tarsiBezplatno([])).toBe(false);
    expect(tarsiBezplatno([{ name: "investicia" }, null, { values: [1] }])).toBe(false);
  });

  it("свободен текст с думата не се брои — само ключът на опцията", () => {
    expect(tarsiBezplatno([{ name: "komentar", values: ["искам нещо bezplatno"] }])).toBe(false);
  });
});

describe("neSeZvaniZaProdazhba — изключенията", () => {
  const base = { bezplatno: true, stage: "lead", source: "meta_lead" };
  it("търси безплатно, нов или звънян → не се звъни", () => {
    expect(neSeZvaniZaProdazhba(base)).toBe(true);
    expect(neSeZvaniZaProdazhba({ ...base, stage: "contacted" })).toBe(true);
  });
  it("не търси безплатно → звъни се", () => {
    expect(neSeZvaniZaProdazhba({ ...base, bezplatno: false })).toBe(false);
  });
  it("има среща → звъни се", () => {
    expect(neSeZvaniZaProdazhba({ ...base, imaSreshta: true })).toBe(false);
  });
  it("етапът е след contacted → звъни се", () => {
    for (const stage of ["qualified", "proposal", "won"]) expect(neSeZvaniZaProdazhba({ ...base, stage })).toBe(false);
  });
  it("вписан на ръка от екипа → звъни се", () => {
    expect(neSeZvaniZaProdazhba({ ...base, source: RUCHEN_IZVOR })).toBe(false);
  });
  it("Ивайло/мениджърът изрично го е дал → звъни се", () => {
    expect(neSeZvaniZaProdazhba({ ...base, dadenRachno: true })).toBe(false);
  });
});

describe("razdeliZaZvanene — филтърът на опашката", () => {
  const rows = [
    { id: "a", stage: "lead", source: "meta_lead" },
    { id: "b", stage: "lead", source: "meta_lead" },
    { id: "c", stage: "contacted", source: "meta_lead" },
    { id: "d", stage: "lead", source: RUCHEN_IZVOR },
    { id: "e", stage: "lead", source: "meta_lead" },
  ];
  const bez = new Set(["a", "c", "d", "e"]);

  it("безплатните излизат, другите остават, редът се пази", () => {
    const r = razdeliZaZvanene(rows, bez, (c) => ({ dadenRachno: c.id === "e" }));
    expect(r.zvanene.map((c) => c.id)).toEqual(["b", "d", "e"]);
    expect(r.bezplatno.map((c) => c.id)).toEqual(["a", "c"]);
  });

  it("със среща (по опитите от базата) остава в опашката", () => {
    const opiti: AttemptRow[] = [
      { contact_id: "a", activity_type: "meeting", title: "Среща", occurred_at: "2026-12-15T10:00:00Z", created_by: "cal", metadata: {} },
      { contact_id: "c", activity_type: "call", title: "Не вдигна", occurred_at: "2026-12-15T09:00:00Z", created_by: "Сезер", metadata: { team: true } },
    ];
    const att = summarizeAttempts(opiti);
    expect(att.get("a")?.sreshta).toBe(true);
    expect(att.get("c")?.sreshta).toBeUndefined();
    const r = razdeliZaZvanene(rows, bez, (c) => ({ imaSreshta: att.get(c.id)?.sreshta === true }));
    expect(r.bezplatno.map((c) => c.id)).toEqual(["c", "e"]);
  });

  it("без безплатни — нищо не се пипа", () => {
    const r = razdeliZaZvanene(rows, new Set());
    expect(r.zvanene).toHaveLength(5);
    expect(r.bezplatno).toHaveLength(0);
  });
});

describe("kontaktiTarsyashtiBezplatno — решава най-новата заявка", () => {
  const bezRefs = new Set(["ml-bez", "ml-bez2"]);
  it("последната заявка е „безплатно“ → да; по-късна с „веднага“ → не", () => {
    const zayavki = [
      { contact_id: "a", meta_lead_id: "ml-bez", occurred_at: "2026-12-10T10:00:00Z" },
      { contact_id: "b", meta_lead_id: "ml-bez2", occurred_at: "2026-12-10T10:00:00Z" },
      { contact_id: "b", meta_lead_id: "ml-vednaga", occurred_at: "2026-12-12T10:00:00Z" },
      { contact_id: "c", meta_lead_id: "ml-staro", occurred_at: "2026-12-01T10:00:00Z" },
      { contact_id: "c", meta_lead_id: "ml-bez", occurred_at: "2026-12-14T10:00:00Z" },
    ];
    const out = kontaktiTarsyashtiBezplatno(zayavki, new Map(), bezRefs);
    expect([...out].sort()).toEqual(["a", "c"]);
  });
  it("картон без активност meta_lead — по source_ref", () => {
    const out = kontaktiTarsyashtiBezplatno([], new Map([["x", "ml-bez"], ["y", "ml-drugo"], ["z", null]]), bezRefs);
    expect([...out]).toEqual(["x"]);
  });
});
