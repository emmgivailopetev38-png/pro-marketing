// @vitest-environment node
import { describe, expect, it } from "vitest";
import { aiNovi, eAiNova, etiketDen, normalizeResearch, telBelezhka } from "./ai-firmi";

describe("normalizeResearch", () => {
  it("връща null за празно и не-обект", () => {
    expect(normalizeResearch(null)).toBeNull();
    expect(normalizeResearch("x")).toBeNull();
    expect(normalizeResearch([1])).toBeNull();
    expect(normalizeResearch({ chuzhdo: 1 })).toBeNull();
  });

  it("пази познатите полета и маха непознатите", () => {
    const r = normalizeResearch({ owner: " Иван  Петров ", owner_role: "управител", hack: "<script>", rating: 4.6, reviews: "128", no_website: true });
    expect(r).toEqual({ owner: "Иван Петров", owner_role: "управител", rating: 4.6, reviews: 128, no_website: true });
  });

  it("реже дългите текстове и списъците", () => {
    const r = normalizeResearch({
      why: "а".repeat(900),
      opener: "б".repeat(401),
      offer: ["1", "2", "3", "4"],
      ask: ["в".repeat(300), "", "x", "y"],
      signals: Array.from({ length: 10 }, (_, i) => `s${i}`),
    })!;
    expect(r.why!.length).toBe(400);
    expect(r.opener!.length).toBe(400);
    expect(r.offer).toEqual(["1", "2", "3"]);
    expect(r.ask!.length).toBe(3);
    expect(r.ask![0].length).toBe(160);
    expect(r.signals!.length).toBe(6);
  });

  it("линковете само http(s)", () => {
    const r = normalizeResearch({ links: { maps: "https://maps.google.com/?cid=1", fb: "javascript:alert(1)", ig: "ftp://x", site: "http://firma.bg", registry: "data:text/html,x", zlo: "https://x.bg" } })!;
    expect(r.links).toEqual({ maps: "https://maps.google.com/?cid=1", site: "http://firma.bg" });
    expect(normalizeResearch({ links: { fb: "javascript:x" } })).toBeNull();
  });

  it("демо само от нейните", () => {
    expect(normalizeResearch({ demo: "hotel" })).toEqual({ demo: "hotel" });
    expect(normalizeResearch({ demo: "nish" })).toBeNull();
    expect(normalizeResearch({ demo: "../admin" })).toBeNull();
  });

  it("phone_type/phone_conf само от списъка; рейтинг 0–5", () => {
    expect(normalizeResearch({ phone_type: "мобилен", phone_conf: "B", rating: 7 })).toEqual({ phone_type: "мобилен", phone_conf: "B" });
    expect(normalizeResearch({ phone_type: "факс", phone_conf: "D" })).toBeNull();
  });
});

describe("aiNovi", () => {
  const L = (id: string, source: string, status: string, batch_date: string | null, score: number | null) => ({ id, source, status, batch_date, score });

  it("само ai + new, по ден (новият пръв), вътре по шанс", () => {
    const g = aiNovi([
      L("a", "ai", "new", "2026-12-16", 50),
      L("b", "ai", "new", "2026-12-17", 40),
      L("c", "ai", "new", "2026-12-17", 90),
      L("d", "ai", "called", "2026-12-17", 99),
      L("e", "partner", "new", null, null),
      L("f", "ai", "new", "2026-12-17", null),
    ]);
    expect(g.map((d) => d.den)).toEqual(["2026-12-17", "2026-12-16"]);
    expect(g[0].firmi.map((l) => l.id)).toEqual(["c", "b", "f"]);
    expect(g[1].firmi.map((l) => l.id)).toEqual(["a"]);
  });

  it("eAiNova", () => {
    expect(eAiNova({ source: "ai", status: "new" })).toBe(true);
    expect(eAiNova({ source: "ai", status: "called" })).toBe(false);
    expect(eAiNova({ source: "partner", status: "new" })).toBe(false);
  });
});

describe("etiketDen", () => {
  it("Днес / Вчера / ден от седмицата", () => {
    expect(etiketDen("2026-12-17", "2026-12-17")).toBe("Днес");
    expect(etiketDen("2026-12-16", "2026-12-17")).toBe("Вчера");
    expect(etiketDen("2026-12-15", "2026-12-17")).toBe("вт 15.12");
    expect(etiketDen("2026-12-31", "2027-01-01")).toBe("Вчера");
    expect(etiketDen(null, "2026-12-17")).toBe("Без дата");
  });
});

describe("telBelezhka", () => {
  it("вид + сигурност", () => {
    expect(telBelezhka({ phone_type: "мобилен", phone_conf: "B" })).toBe("мобилен · вероятно собственикът");
    expect(telBelezhka({ phone_type: "собственик", phone_conf: "A" })).toBe("номерът на собственика");
    expect(telBelezhka({ phone_type: "мобилен", phone_conf: "B", phone_src: "Google Maps" })).toBe("мобилен · вероятно собственикът · от Google Maps");
    expect(telBelezhka({})).toBeNull();
    expect(telBelezhka(null)).toBeNull();
  });
});
