import { describe, expect, it } from "vitest";
import { eZaEkipa, izklyucheniyaZaEkipa, orZaEkipa, rodenOtZayavka, type IzvanAkt, type IzvanKontakt } from "./za-ekipa-rules";

const ekip = new Set(["sezer", "georgi"]);
const k = (id: string, created_at = "2026-12-17T09:27:00Z", owner_id: string | null = null, source = "hermes"): IzvanKontakt => ({
  id,
  source,
  created_at,
  owner_id,
});
const marker = (contact_id: string, occurred_at: string, metadata: Record<string, unknown>): IzvanAkt => ({
  contact_id,
  activity_type: "team_assigned",
  occurred_at,
  metadata,
});

describe("чии са лийдовете (17.12.2026)", () => {
  it("филтърът за базата пуска само източниците на екипа + изключенията", () => {
    expect(orZaEkipa(new Set())).toBe("source.in.(meta_lead,konsultacia,programa,booking_site,cal_booking,ekip_ruchno,cold_call,afiliat,webinar,kampania),source.like.uebinar*");
    expect(orZaEkipa(new Set(["a", "b"]))).toBe(
      "source.in.(meta_lead,konsultacia,programa,booking_site,cal_booking,ekip_ruchno,cold_call,afiliat,webinar,kampania),source.like.uebinar*,id.in.(a,b)"
    );
  });

  it("роден от заявка = в рамките на денонощие", () => {
    expect(rodenOtZayavka("2026-09-11T10:00:00Z", "2026-09-10T18:00:00Z")).toBe(true);
    expect(rodenOtZayavka("2026-12-17T11:27:00Z", "2027-01-20T09:00:00Z")).toBe(false);
    expect(rodenOtZayavka("лоша дата", "2026-09-11T10:00:00Z")).toBe(false);
  });

  it("BNI картон без нищо — само при Ивайло", () => {
    expect(izklyucheniyaZaEkipa([k("bni")], [], ekip).has("bni")).toBe(false);
    expect(eZaEkipa({ id: "bni", source: "hermes" }, new Set())).toBe(false);
  });

  it("внесен от Хермес, но роден от Meta заявка — на екипа; личен, попълнил формата месец по-късно — остава личен", () => {
    const out = izklyucheniyaZaEkipa(
      [k("vnos", "2026-09-11T10:00:00Z"), k("lichen", "2026-12-17T11:27:00Z")],
      [
        { contact_id: "vnos", activity_type: "meta_lead", occurred_at: "2026-09-10T18:00:00Z", metadata: null },
        { contact_id: "lichen", activity_type: "meta_lead", occurred_at: "2027-01-20T09:00:00Z", metadata: null },
      ],
      ekip
    );
    expect([...out]).toEqual(["vnos"]);
  });

  it("„Дай на екипа“ важи по последната следа: после „махнат“ го връща при Ивайло", () => {
    const dal = izklyucheniyaZaEkipa([k("x")], [marker("x", "2026-12-17T10:00:00Z", { kind: "ivailo" })], ekip);
    expect(dal.has("x")).toBe(true);
    const vzel = izklyucheniyaZaEkipa(
      [k("x")],
      [
        marker("x", "2026-12-17T10:00:00Z", { kind: "ivailo" }),
        marker("x", "2026-12-17T12:00:00Z", { kind: "sales", to_member_id: null, taken: true }),
      ],
      ekip
    );
    expect(vzel.has("x")).toBe(false);
  });

  it("relead, отказана или пропусната среща не сменят чий е човекът", () => {
    const sam = izklyucheniyaZaEkipa([k("x")], [marker("x", "2026-12-17T11:00:00Z", { kind: "relead" })], ekip);
    expect(sam.has("x")).toBe(false);
    for (const kind of ["relead", "cancelled", "noshow"]) {
      const out = izklyucheniyaZaEkipa(
        [k("x")],
        [marker("x", "2026-12-17T10:00:00Z", { kind: "ivailo" }), marker("x", "2026-12-17T11:00:00Z", { kind })],
        ekip
      );
      expect(out.has("x")).toBe(true);
    }
  });

  it("стар картон от сайта или от Ели, после Meta заявка — на екипа, колкото и късно да е", () => {
    const out = izklyucheniyaZaEkipa(
      [k("sait", "2026-11-09T10:00:00Z", null, "website_form"), k("eli", "2026-11-18T10:00:00Z", null, "voice_web")],
      [{ contact_id: "sait", activity_type: "meta_lead", occurred_at: "2026-12-17T09:00:00Z", metadata: null }],
      ekip
    );
    expect([...out]).toEqual(["sait"]);
  });

  it("записал се за среща от сайта при клоузър (следа към човек от екипа) — на екипа", () => {
    const out = izklyucheniyaZaEkipa([k("x")], [marker("x", "2026-12-17T10:00:00Z", { kind: "sales", to_member_id: "georgi", auto: true })], ekip);
    expect(out.has("x")).toBe(true);
  });

  it("води го човек от екипа (owner_id) — не изчезва; собственик Ивайло — не", () => {
    const out = izklyucheniyaZaEkipa([k("a", undefined, "sezer"), k("b", undefined, "ivailo")], [], ekip);
    expect([...out]).toEqual(["a"]);
  });
});
