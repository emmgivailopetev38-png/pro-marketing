import { describe, expect, it } from "vitest";
import { IZDANIYA, TEKUSHTO, activeZvaneneEdition, izdaniePoLabel, kluchNa } from "./izdaniya";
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
