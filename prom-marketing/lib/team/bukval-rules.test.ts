import { describe, expect, it } from "vitest";
import { bukvalNaLiidove, bukvalOtMen, bukvalRed, drugBukval, kluchoveNaChovek, zapisaPorednaEtiket, type SreshtaZaBukval } from "./bukval-rules";
import { bukerNaSreshta, chipove, filtrirai, parseSreshtiFiltar, type ChlenZaBuker, type SreshtaZaFiltar } from "./sreshti-filtar-rules";
import { buknatiOtMen } from "./kalendar-rules";

const MEMBERS: ChlenZaBuker[] = [
  { id: "m-sezer", slug: "sezer", full_name: "Сезер Дурмуш" },
  { id: "m-dzhordzh", slug: "dzhordzh", full_name: "Джордж" },
  { id: "m-teo", slug: "teodor", full_name: "Теодор" },
];
const ot = (id: string) => bukerNaSreshta({ booked_by: { id, name: "" } }, null, MEMBERS);
const SEZER = ot("m-sezer");
const DZHORDZH = ot("m-dzhordzh");
const TEO = ot("m-teo");
const SAM = bukerNaSreshta({ source: "booking", notes: "Записа се сам от /booking" }, null, MEMBERS);

const s = (id: string, at: string, buker: SreshtaZaBukval["buker"], phone: string | null, email: string | null = null): SreshtaZaBukval => ({ id, at, buker, phone, email });

describe("букналият лийда — завинаги (18.12.2026, Сезер)", () => {
  it("Dimitar Kolev: 1-ва Сезер, 2-ра и 3-та Джордж → и трите „Букна: Сезер“", () => {
    const rows = [
      s("d3", "2026-12-18T12:00:00Z", DZHORDZH, "+359 888 123 456"),
      s("d1", "2026-12-11T10:00:00Z", SEZER, "0888123456"),
      s("d2", "2026-12-15T12:00:00Z", DZHORDZH, "888-123-456"),
    ];
    const info = bukvalNaLiidove(rows);
    for (const id of ["d1", "d2", "d3"]) expect(info.get(id)?.liid?.ime).toBe("Сезер Дурмуш");
    expect(info.get("d1")?.poredna).toBe(1);
    expect(info.get("d2")?.poredna).toBe(2);
    expect(info.get("d3")?.poredna).toBe(3);
    // Показване: на 2-рата среща — „👤 Букна: Сезер · записа 2-рата среща: Джордж“; на 1-вата нищо ново.
    expect(drugBukval(SEZER, info.get("d1")!.liid)).toBeNull();
    const drug = drugBukval(DZHORDZH, info.get("d2")!.liid);
    expect(drug?.param).toBe("sezer");
    expect(bukvalRed(drug!.ime, 2, "Джордж")).toBe("👤 Букна: Сезер Дурмуш · записа 2-рата среща: Джордж");
    expect(zapisaPorednaEtiket(3, "Джордж")).toBe("записа 3-тата среща: Джордж");
  });

  it("първата среща е „Сам“ → няма наследяване", () => {
    const rows = [s("a1", "2026-12-01T10:00:00Z", SAM, "0899000111"), s("a2", "2026-12-05T10:00:00Z", DZHORDZH, "0899000111")];
    const info = bukvalNaLiidove(rows);
    expect(info.get("a1")?.liid).toBeNull();
    expect(info.get("a2")?.liid).toBeNull();
    expect(drugBukval(DZHORDZH, info.get("a2")!.liid)).toBeNull();
  });

  it("различни хора с различен телефон не се смесват; служебният имейл не свързва", () => {
    const rows = [
      s("x1", "2026-12-10T10:00:00Z", SEZER, "0888111222", "bez-imeil@promarketing.pw"),
      s("y1", "2026-12-12T10:00:00Z", TEO, "0888333444", "bez-imeil@promarketing.pw"),
      s("y2", "2026-12-14T10:00:00Z", DZHORDZH, "0888333444"),
    ];
    const info = bukvalNaLiidove(rows);
    expect(info.get("x1")?.liid?.param).toBe("sezer");
    expect(info.get("y1")?.liid?.param).toBe("teodor");
    expect(info.get("y2")?.liid?.param).toBe("teodor");
    expect(info.get("y2")?.poredna).toBe(2);
  });

  it("свързва по имейл и през общ ключ (имейл → имейл+телефон → телефон)", () => {
    const rows = [
      s("e1", "2026-12-10T10:00:00Z", SEZER, null, "Ivo@Mail.bg"),
      s("e2", "2026-12-14T10:00:00Z", TEO, "0877555666", "ivo@mail.bg"),
      s("e3", "2026-12-20T10:00:00Z", DZHORDZH, "+359877555666", null),
    ];
    const info = bukvalNaLiidove(rows);
    expect(info.get("e3")?.liid?.param).toBe("sezer");
    expect(kluchoveNaChovek("unknown@unknown", "12")).toEqual([]);
  });
});

describe("„👤 Букнати от мен“ с наследените (18.12.2026)", () => {
  it("календарът: и следващите срещи на лийдовете, които съм букнал", () => {
    const rows = [
      { id: "1", bukerParam: "sezer", bukvalParam: null },
      { id: "2", bukerParam: "dzhordzh", bukvalParam: "sezer" },
      { id: "3", bukerParam: "dzhordzh", bukvalParam: null },
      { id: "4", bukerParam: "teodor" },
    ];
    expect(buknatiOtMen(rows, "sezer").map((r) => r.id)).toEqual(["1", "2"]);
    expect(buknatiOtMen(rows, "dzhordzh").map((r) => r.id)).toEqual(["2", "3"]);
    expect(bukvalOtMen({ bukerParam: null, bukvalParam: null }, "sezer")).toBe(false);
  });

  it("„💜 Срещите“: филтърът „кой е букнал“ и чипът „Букнати от мен“ ги включват", () => {
    const r = (id: string, buker: typeof SEZER, bukval: typeof SEZER | null = null): SreshtaZaFiltar & { id: string } => ({
      id,
      buker,
      bukval,
      produkt: null,
      izhod: null,
      predstoi: true,
      neVdigna: false,
    });
    const rows = [r("1", SEZER), r("2", DZHORDZH, SEZER), r("3", DZHORDZH)];
    const moi = filtrirai(rows, parseSreshtiFiltar({ bk: "moi" }), "sezer");
    expect(moi.map((x) => x.id)).toEqual(["1", "2"]);
    const poSezer = filtrirai(rows, parseSreshtiFiltar({ bk: "sezer" }), "teodor");
    expect(poSezer.map((x) => x.id)).toEqual(["1", "2"]);
    const ch = chipove(rows, parseSreshtiFiltar({}), { moi: "sezer" });
    expect(ch.bk.find((c) => c.param === "moi")?.count).toBe(2);
  });
});

describe("поправките след Fable (18.12.2026)", () => {
  const SEZ = { vid: "chovek", param: "sezer", ime: "Сезер", memberId: "m-sezer" } as const;
  const DZH = { vid: "chovek", param: "dzhordzh", ime: "Джордж", memberId: "m-dzh" } as const;
  it("преместената среща не брои в поредния номер, но първата остава за „кой е първи“", () => {
    const rows: SreshtaZaBukval[] = [
      { ...s("1", "2026-12-11T12:00:00Z", SEZ, "0888000111"), moved: true },
      s("2", "2026-12-12T12:00:00Z", SEZ, "0888000111"),
      s("3", "2026-12-15T08:00:00Z", DZH, "0888000111"),
    ];
    const m = bukvalNaLiidove(rows);
    expect(m.get("2")?.poredna).toBe(1);
    expect(m.get("3")?.poredna).toBe(2);
    expect(m.get("3")?.liid?.param).toBe("sezer");
  });
  it("телефон-пълнеж не свързва различни хора", () => {
    expect(kluchoveNaChovek(null, "0000000000")).toEqual([]);
    const rows = [s("a", "2026-12-01T10:00:00Z", SEZ, "000000000"), s("b", "2026-12-02T10:00:00Z", DZH, "000000000")];
    expect(bukvalNaLiidove(rows).get("b")?.liid?.param).toBe("dzhordzh");
  });
});
