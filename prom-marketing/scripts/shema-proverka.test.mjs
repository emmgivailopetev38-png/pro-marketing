// @vitest-environment node
import { describe, expect, it } from "vitest";
import { izvadiOtTekst, kluchoveNaObekt, koloniOtOr, razboriSelect } from "./shema-proverka.mjs";

const dvoiki = (kod, konst) => izvadiOtTekst(kod, konst).namereni.map((n) => `${n.tablica}.${n.kolona}`);

describe("razboriSelect", () => {
  it("псевдоним, ::text и json път дават истинската колона", () => {
    expect(razboriSelect("id, ime:full_name, suma::text, k:metadata->>split, meta->a->>b").koloni).toEqual(["id", "full_name", "suma", "metadata", "meta"]);
  });
  it("вложените таблици се делят, с псевдоним и !inner", () => {
    expect(razboriSelect("id, contacts(full_name), hora:team_members!inner(name, org)")).toEqual({
      koloni: ["id"],
      vlozheni: [
        { tablica: "contacts", koloni: ["full_name"], vlozheni: [] },
        { tablica: "team_members", koloni: ["name", "org"], vlozheni: [] },
      ],
    });
  });
  it("* и count не са колони", () => {
    expect(razboriSelect("*, count")).toEqual({ koloni: [], vlozheni: [] });
  });
});

describe("koloniOtOr", () => {
  it("прости условия, and(...) и json път", () => {
    expect(koloniOtOr("a.eq.1,and(b.is.null,c.gt.2),metadata->>x.eq.1")).toEqual(["a", "b", "c", "metadata"]);
  });
  it("вложено not.and / or и стойност от шаблон", () => {
    expect(koloniOtOr("not.and(a.eq.1,or(b.eq.2,c.eq.${x}))")).toEqual(["a", "b", "c"]);
  });
});

describe("kluchoveNaObekt", () => {
  it("съкратени ключове, кавички, spread", () => {
    expect(kluchoveNaObekt(`{ a: 1, b, "c": f(x, y), 'd': { e: 2 }, ...drugo, [dinamichen]: 3 }`)).toEqual(["a", "b", "c", "d"]);
  });
  it("масив от обекти: ключовете на първия", () => {
    expect(kluchoveNaObekt("[{ a: 1, b: 2 }, { a: 3, b: 4 }]")).toEqual(["a", "b"]);
  });
  it("променлива вместо обект → нищо", () => {
    expect(kluchoveNaObekt("redove")).toEqual([]);
  });
  it("коментар между ключовете не скрива ключ", () => {
    expect(kluchoveNaObekt("{\n  // it's, важно\n  a: 1, /* x, y */ b: 2,\n  c: 3, // край\n}")).toEqual(["a", "b", "c"]);
  });
});

describe("izvadiOtTekst", () => {
  it("верига select + филтър + подредба", () => {
    expect(dvoiki(`sb.from("t").select("a, b").eq("c", 1).order("d")`)).toEqual(["t.a", "t.b", "t.c", "t.d"]);
  });
  it("верига на няколко реда с коментар и generic", () => {
    expect(dvoiki(`sb\n  .from("t")\n  // don't\n  .select("a")\n  .maybeSingle<{ x: () => void }>()\n  .eq("c", 1)`)).toEqual(["t.a", "t.c"]);
  });
  it("коментар вътре в select(...) не скрива колоните", () => {
    expect(dvoiki(`sb.from("t").select(\n  // само нужното, don't\n  "a, b"\n)`)).toEqual(["t.a", "t.b"]);
  });
  it(".from(T) и select(KOLONI) с константи", () => {
    expect(dvoiki(`sb.from(T).select(K)`, new Map([["T", `"zayavki"`], ["K", `"a, b"`]]))).toEqual(["zayavki.a", "zayavki.b"]);
  });
  it("вложената таблица не е строга, главната е", () => {
    expect(izvadiOtTekst(`sb.from("t").select("a, contacts(full_name)")`).namereni.map((n) => [n.tablica, n.kolona, n.strogo])).toEqual([["t", "a", true], ["contacts", "full_name", false]]);
  });
  it("storage.from и Buffer.from се пропускат", () => {
    expect(dvoiki(`sb.storage.from("bucket").update("a", { b: 1 }); sb.storage.from("bucket").upload("x"); Buffer.from("x").toString("utf8");`)).toEqual([]);
  });
  it("insert с ключове и upsert с onConflict", () => {
    expect(dvoiki(`sb.from("t").insert({ a: 1, b })`)).toEqual(["t.a", "t.b"]);
    expect(dvoiki(`sb.from("t").upsert({ c: 1 }, { onConflict: "a,b" })`)).toEqual(["t.c", "t.a", "t.b"]);
  });
  it("select от променлива се отчита като пропуснат, а rpc се събира", () => {
    const r = izvadiOtTekst(`sb.from("t").select(cols); sb.rpc("moya_funkcia", { a: 1 })`);
    expect(r.propusnati).toHaveLength(1);
    expect(r.rpc.map((x) => x.ime)).toEqual(["moya_funkcia"]);
  });
});
