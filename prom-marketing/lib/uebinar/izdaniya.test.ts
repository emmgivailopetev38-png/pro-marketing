import { describe, expect, it } from "vitest";
import {
  IZDANIYA,
  TEKUSHTO,
  activeZvaneneEdition,
  eMinalo,
  izdaniePoLabel,
  izdaniePoSlug,
  kluchNa,
  predishnoIzdanie,
  predstoyashtoIzdanie,
  prozorecNa,
  sledvashtoIzdanie,
  type Izdanie,
} from "./izdaniya";
import { NA_ZHIVO } from "./na-zhivo";

const d = (iso: string) => new Date(iso);

describe("activeZvaneneEdition", () => {
  it("след 29.11 и до 03.12 включително — изданието от 29.11 (с данните)", () => {
    expect(activeZvaneneEdition(d("2026-11-30T12:00:00+02:00")).slug).toBe("pokazhi-ne-prodavai");
    expect(activeZvaneneEdition(d("2026-12-02T09:00:00+02:00")).label).toBe("29.11");
    expect(activeZvaneneEdition(d("2026-12-03T08:00:00+02:00")).label).toBe("29.11");
    expect(activeZvaneneEdition(d("2026-12-03T23:59:00+02:00")).label).toBe("29.11");
  });

  it("от 04.12 (по българско време) — новото издание (четвъртък, 03.12)", () => {
    expect(activeZvaneneEdition(d("2026-12-04T00:01:00+02:00")).slug).toBe(NA_ZHIVO.slug);
    expect(activeZvaneneEdition(d("2026-12-20T10:00:00+02:00")).label).toBe("03.12");
  });

  it("в деня на 29.11 и преди него — първото (няма минало)", () => {
    expect(activeZvaneneEdition(d("2026-11-29T21:00:00+02:00")).label).toBe("29.11");
    expect(activeZvaneneEdition(d("2026-11-20T10:00:00+02:00")).label).toBe("29.11");
  });

  it("ключовете и сегашното издание", () => {
    expect(IZDANIYA.map(kluchNa)).toEqual(["2026-11-29", "2026-12-03"]);
    expect(TEKUSHTO.slug).toBe(NA_ZHIVO.slug);
  });

  it("izdaniePoLabel: табът или по подразбиране последното минало", () => {
    const now = d("2026-12-01T10:00:00+02:00");
    expect(izdaniePoLabel("03.12", now).label).toBe("03.12");
    expect(izdaniePoLabel("29.11", now).label).toBe("29.11");
    expect(izdaniePoLabel(undefined, now).label).toBe("29.11");
    expect(izdaniePoLabel("глупост", now).label).toBe("29.11");
  });
});

describe("съседи, прозорец, предстоящо (04.12.2026)", () => {
  const [p29, p03] = IZDANIYA;
  const sled: Izdanie = { slug: "sledvasht", dateISO: "2026-12-10T19:00:00+02:00", dateLabel: "x", label: "10.12", name: "x" };
  const tri = [...IZDANIYA, sled];

  it("предишно / следващо", () => {
    expect(predishnoIzdanie(p29)).toBeNull();
    expect(predishnoIzdanie(p03)?.label).toBe("29.11");
    expect(sledvashtoIzdanie(p29)?.label).toBe("03.12");
    expect(sledvashtoIzdanie(p03)).toBeNull();
    expect(sledvashtoIzdanie(p03, tri)?.label).toBe("10.12");
  });

  it("по slug", () => {
    expect(izdaniePoSlug("pokazhi-ne-prodavai")?.label).toBe("29.11");
    expect(izdaniePoSlug(NA_ZHIVO.slug)?.label).toBe("03.12");
    expect(izdaniePoSlug("nyama")).toBeNull();
    expect(izdaniePoSlug(null)).toBeNull();
  });

  it("прозорецът: от часа преди началото до часа преди следващото", () => {
    const a = prozorecNa(p29);
    expect(a.ot.toISOString()).toBe("2026-11-29T16:00:00.000Z");
    expect(a.do?.toISOString()).toBe("2026-12-03T16:00:00.000Z");
    expect(prozorecNa(p03).do).toBeNull();
    expect(prozorecNa(p03, tri).do?.toISOString()).toBe("2026-12-10T16:00:00.000Z");
  });

  it("предстоящото: денят още не е минал; после — null", () => {
    expect(predstoyashtoIzdanie(d("2026-11-28T10:00:00+02:00"))?.label).toBe("29.11");
    expect(predstoyashtoIzdanie(d("2026-12-01T10:00:00+02:00"))?.label).toBe("03.12");
    expect(predstoyashtoIzdanie(d("2026-12-03T22:00:00+02:00"))?.label).toBe("03.12");
    expect(predstoyashtoIzdanie(d("2026-12-04T09:00:00+02:00"))).toBeNull();
    expect(predstoyashtoIzdanie(d("2026-12-04T09:00:00+02:00"), tri)?.label).toBe("10.12");
  });
});

describe("eMinalo", () => {
  it("денят на уебинара още не е минал; следващият — да", () => {
    expect(eMinalo(IZDANIYA[1], d("2026-12-03T22:00:00+02:00"))).toBe(false);
    expect(eMinalo(IZDANIYA[1], d("2026-12-04T00:30:00+02:00"))).toBe(true);
  });
});
