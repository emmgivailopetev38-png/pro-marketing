import { createClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { PAT_BEZ_OTGOVOR, podgotviVaprosi, sleiRedove, zarediNerazbrani, type RedVapros } from "./chat-vaprosi";

const red = (id: string, min: number, metadata: RedVapros["metadata"], razgovor = "r1"): RedVapros => ({
  id,
  content: `въпрос ${id}`,
  created_at: `2026-12-27T10:${String(min).padStart(2, "0")}:00+00:00`,
  conversation_id: razgovor,
  metadata,
});

/** Истинският клиент със спряна мрежа: вижда се точният адрес, който отива към базата. */
function klient(otgovori: (RedVapros[] | "greshka")[]) {
  const adresi: URLSearchParams[] = [];
  const fetchMock = vi.fn(async (u: RequestInfo | URL) => {
    adresi.push(new URL(String(u)).searchParams);
    const o = otgovori[adresi.length - 1];
    const telo = o === "greshka" ? { message: "счупено" } : o;
    return new Response(JSON.stringify(telo), { status: o === "greshka" ? 400 : 200, headers: { "content-type": "application/json" } });
  });
  const sb = createClient("https://proba.test", "kluch", { global: { fetch: fetchMock as typeof fetch }, auth: { persistSession: false } });
  return { sb, adresi };
}
const OT = new Date("2026-11-27T00:00:00Z");

describe("редовете", () => {
  it("слива без повторения, новото отпред, до 30", () => {
    const a = red("a", 1, { namerenie: "nerazbran", pat: "nerazbran" });
    expect(sleiRedove([a], [red("b", 5, { pat: "blizki" }), a]).map((r) => r.id)).toEqual(["b", "a"]);
    const mnogo = Array.from({ length: 40 }, (_, i) => red(`m${i}`, i, null));
    expect(sleiRedove(mnogo)).toHaveLength(30);
    expect(sleiRedove(mnogo)[0].id).toBe("m39");
  });

  it("стар ред без път остава както е", () => {
    expect(podgotviVaprosi([red("a", 1, { namerenie: "nerazbran" })], [])).toEqual([
      { id: "a", content: "въпрос a", created_at: "2026-12-27T10:01:00+00:00", conversation_id: "r1", pat: null },
    ]);
  });

  it("при поправка се вижда предишният въпрос от същия разговор, а не бутон или друга поправка", () => {
    const p = red("p", 9, { pat: "popravka" });
    const predishni = [
      red("star", 1, { pat: "yadro" }),
      red("pitane", 3, { pat: "yadro" }),
      red("buton", 4, { sabitie: "vrazka" }),
      red("p0", 5, { pat: "popravka" }),
      red("chuzhd", 8, { pat: "yadro" }, "r2"),
      p,
      red("posle", 10, { pat: "yadro" }),
    ];
    expect(podgotviVaprosi([p], predishni)[0]).toMatchObject({ id: "p", content: "въпрос pitane", popravka: "въпрос p", pat: "popravka" });
  });

  it("поправка без предишен въпрос показва себе си", () => {
    const [v] = podgotviVaprosi([red("p", 9, { pat: "popravka" })], []);
    expect(v.content).toBe("въпрос p");
    expect(v.popravka).toBeUndefined();
  });
});

describe("заявките", () => {
  it("старите по намерение, новите по път", async () => {
    const { sb, adresi } = klient([[red("a", 1, { namerenie: "nerazbran" })], [red("b", 2, { pat: "tarsene" })]]);
    const { vaprosi, greshka } = await zarediNerazbrani(sb, OT);
    expect(greshka).toBe(false);
    expect(vaprosi.map((v) => [v.id, v.pat])).toEqual([["b", "tarsene"], ["a", null]]);
    expect(adresi).toHaveLength(2);
    expect(adresi[0].get("metadata->>namerenie")).toBe("eq.nerazbran");
    expect(adresi[1].get("metadata->>pat")).toBe(`in.(${PAT_BEZ_OTGOVOR.join(",")})`);
    for (const a of adresi) {
      expect(a.get("role")).toBe("eq.user");
      expect(a.get("created_at")).toBe(`gte.${OT.toISOString()}`);
      expect(a.get("limit")).toBe("30");
    }
  });

  it("при поправка пита и за разговора ѝ", async () => {
    const p = red("p", 9, { pat: "popravka" });
    const { sb, adresi } = klient([[], [p], [p, red("q", 3, { pat: "yadro" })]]);
    expect((await zarediNerazbrani(sb, OT)).vaprosi[0]).toMatchObject({ content: "въпрос q", popravka: "въпрос p" });
    expect(adresi[2].get("conversation_id")).toBe("in.(r1)");
  });

  it("предишните не се заредят: списъкът пак излиза", async () => {
    const { sb } = klient([[], [red("p", 9, { pat: "popravka" })], "greshka"]);
    expect(await zarediNerazbrani(sb, OT)).toMatchObject({ greshka: false, vaprosi: [{ content: "въпрос p" }] });
  });

  it.each([[["greshka", []]], [[[], "greshka"]]] as ("greshka" | RedVapros[])[][][])("грешка в едната заявка се казва", async (o) => {
    expect(await zarediNerazbrani(klient(o).sb, OT)).toEqual({ vaprosi: [], greshka: true });
  });
});
