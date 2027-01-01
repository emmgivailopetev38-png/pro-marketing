import { describe, expect, it } from "vitest";
import {
  BEZ_ETIKET,
  kampaniaBelezhka,
  kampaniaEtiket,
  kampaniaLink,
  kampaniaObshto,
  kampaniaOtAdres,
  kampaniaOtRaw,
  kampaniaPodrobno,
  kampaniaPoEtiket,
  kampaniaSastoyanie,
  otKampania,
  type KampaniaSleda,
} from "./kampania-rules";
import { PAZENI_KLYUCHOVE, slejRawPayload } from "./sreshta-closer-rules";

const SAIT = "https://promarketing.pw";

describe("kampaniaOtAdres: следата идва от адреса на страницата", () => {
  it("етикетът от ?ot=, utm полетата и знакът за клик от Meta", () => {
    expect(kampaniaOtAdres(`${SAIT}/kampania?ot=vsl-1&utm_source=facebook&utm_medium=paid&utm_campaign=VSL%20Cold&utm_content=video_2&utm_term=x&fbclid=IwAR123`)).toEqual({
      ot: "vsl-1",
      utm: { utm_source: "facebook", utm_medium: "paid", utm_campaign: "VSL Cold", utm_content: "video_2", utm_term: "x" },
      fbclid: true,
    });
  });
  it("гол линк и линк с наклонена черта накрая: следа има, без етикет", () => {
    for (const u of [`${SAIT}/kampania`, `${SAIT}/kampania/`, `${SAIT}/kampania?ot=%20%20`, `${SAIT}/kampania#kalendar`]) {
      expect(kampaniaOtAdres(u)).toEqual({ ot: null, utm: {}, fbclid: false });
    }
  });
  it.each([`${SAIT}/booking?ot=vsl-1`, `${SAIT}/chas?ot=vsl-1`, `${SAIT}/kampania-2?ot=x`, `${SAIT}/x/kampania?ot=x`, "не е адрес", "", null, undefined])("%s → не е от кампанията", (u) => {
    expect(kampaniaOtAdres(u)).toBeNull();
    expect(otKampania(u)).toBe(false);
  });
  it("чужд текст в адреса: без управляващи знаци и ъглови скоби, до 80 знака", () => {
    const s = kampaniaOtAdres(`${SAIT}/kampania?ot=${encodeURIComponent("<script>alert(1)</script>\n\tvsl")}&utm_source=${"я".repeat(300)}`)!;
    expect(s.ot).toBe("script alert(1) /script vsl");
    expect(s.utm.utm_source).toHaveLength(80);
  });
});

describe("етикетът: по какво се групира „откъде е“", () => {
  const sleda = (v: Partial<KampaniaSleda>): KampaniaSleda => ({ ot: null, utm: {}, fbclid: false, ...v });
  it("?ot= е пръв; без него utm източникът, кампанията и рекламата; без нищо „без етикет“", () => {
    expect(kampaniaEtiket(sleda({ ot: "vsl-1", utm: { utm_source: "facebook" } }))).toBe("vsl-1");
    expect(kampaniaEtiket(sleda({ utm: { utm_source: "facebook", utm_medium: "paid", utm_campaign: "VSL", utm_content: "video_2" } }))).toBe("facebook · VSL · video_2");
    expect(kampaniaEtiket(sleda({ utm: { utm_medium: "paid" } }))).toBe(BEZ_ETIKET);
    expect(kampaniaEtiket(sleda({ fbclid: true }))).toBe(BEZ_ETIKET);
  });
  it("подробностите: utm полетата и кликът от Meta", () => {
    expect(kampaniaPodrobno(sleda({ utm: { utm_source: "facebook", utm_campaign: "VSL" }, fbclid: true }))).toBe("source: facebook · campaign: VSL · клик от Facebook/Instagram");
    expect(kampaniaPodrobno(sleda({}))).toBe("");
  });
  it("бележката в срещата: без двоеточие и наклонена черта в етикета", () => {
    expect(kampaniaBelezhka(sleda({ ot: "vsl-1" }))).toBe("Кампания: vsl-1");
    expect(kampaniaBelezhka(sleda({ ot: "Записа: Георги /razgovor" }))).toBe("Кампания: Записа Георги razgovor");
    expect(kampaniaBelezhka(sleda({ ot: "://" }))).toBe(`Кампания: ${BEZ_ETIKET}`);
    expect(kampaniaBelezhka(sleda({}))).toBe(`Кампания: ${BEZ_ETIKET}`);
  });
  it("готовият линк за източник", () => {
    expect(kampaniaLink(`${SAIT}/`)).toBe(`${SAIT}/kampania`);
    expect(kampaniaLink(SAIT, "vsl 1")).toBe(`${SAIT}/kampania?ot=vsl%201`);
    expect(kampaniaOtAdres(kampaniaLink(SAIT, "имейл · януари"))?.ot).toBe("имейл · януари");
  });
});

describe("следата в срещата (raw_payload.kampania)", () => {
  it("чете се обратно същата", () => {
    const sleda = kampaniaOtAdres(`${SAIT}/kampania?ot=vsl-1&utm_source=facebook&fbclid=1`)!;
    expect(kampaniaOtRaw({ source: "booking", kampania: sleda })).toEqual(sleda);
  });
  it.each([null, undefined, {}, { kampania: null }, { kampania: "vsl" }, "текст"])("%j → няма следа", (raw) => expect(kampaniaOtRaw(raw)).toBeNull());
  it("остава при повторен запис на същата среща (синхронът на календара не я носи)", () => {
    expect(PAZENI_KLYUCHOVE).toContain("kampania");
    const sleda = { ot: "vsl-1", utm: {}, fbclid: false };
    expect(slejRawPayload({ source: "booking", notes: "стара", kampania: sleda }, { source: "hermes", notes: "нова" })).toMatchObject({ kampania: sleda, notes: "нова" });
  });
});

describe("състоянието на срещата и бройките по източник", () => {
  const SEGA = new Date("2027-01-05T12:00:00Z");
  const sast = (status: string | null, at: string, rawOutcome?: unknown) => kampaniaSastoyanie({ status, at, rawOutcome, now: SEGA });
  it("изходът от срещата е пръв, после статусът, после часът", () => {
    expect(sast("accepted", "2027-01-06T10:00:00Z")).toBe("predstoi");
    expect(sast("accepted", "2027-01-04T10:00:00Z")).toBe("bez_izhod");
    expect(sast("completed", "2027-01-04T10:00:00Z")).toBe("provedena");
    expect(sast("no_show", "2027-01-04T10:00:00Z")).toBe("no_show");
    expect(sast("cancelled", "2027-01-06T10:00:00Z")).toBe("otmenena");
    expect(sast("accepted", "2027-01-04T10:00:00Z", "closed")).toBe("zatvorena");
    expect(sast("accepted", "2027-01-04T10:00:00Z", "offered")).toBe("oferta");
    expect(sast("accepted", "2027-01-04T10:00:00Z", "dq")).toBe("dq");
  });
  const REDOVE = [
    { etiket: "vsl-1", sastoyanie: "zatvorena" as const },
    { etiket: "vsl-1", sastoyanie: "oferta" as const },
    { etiket: "vsl-1", sastoyanie: "no_show" as const },
    { etiket: "vsl-1", sastoyanie: "predstoi" as const },
    { etiket: BEZ_ETIKET, sastoyanie: "predstoi" as const },
    { etiket: BEZ_ETIKET, sastoyanie: "predstoi" as const },
    { etiket: BEZ_ETIKET, sastoyanie: "predstoi" as const },
    { etiket: BEZ_ETIKET, sastoyanie: "predstoi" as const },
    { etiket: BEZ_ETIKET, sastoyanie: "predstoi" as const },
    { etiket: "banner-2", sastoyanie: "otmenena" as const },
    { etiket: "banner-2", sastoyanie: "bez_izhod" as const },
  ];
  it("по източник: проведените са дошлите (затворена, оферта…), show-up е дошли ÷ минали с изход", () => {
    const [a, b, c] = kampaniaPoEtiket(REDOVE);
    expect(a).toEqual({ etiket: "vsl-1", zapisani: 4, provedeni: 2, zatvoreni: 1, neDoshli: 1, predstoyat: 1, otmeneni: 0, bezIzhod: 0, showRate: (2 / 3) * 100 });
    expect(b).toEqual({ etiket: "banner-2", zapisani: 2, provedeni: 0, zatvoreni: 0, neDoshli: 0, predstoyat: 0, otmeneni: 1, bezIzhod: 1, showRate: null });
    // „без етикет“ е последен, дори да е с най-много записани
    expect(c).toMatchObject({ etiket: BEZ_ETIKET, zapisani: 5, predstoyat: 5 });
  });
  it("общо: сборът на всички източници", () => {
    expect(kampaniaObshto(REDOVE)).toEqual({ zapisani: 11, provedeni: 2, zatvoreni: 1, neDoshli: 1, predstoyat: 6, otmeneni: 1, bezIzhod: 1, showRate: (2 / 3) * 100 });
    expect(kampaniaObshto([])).toMatchObject({ zapisani: 0, showRate: null });
  });
});
