// @vitest-environment node
import { describe, expect, it } from "vitest";
import { PRIMERNO_SEGA as SEGA, primerniDanni, SCENI } from "./primer.fixture";
import { dokade, kohorta, nameriTesnina, smetniReka, TAVAN_HORA } from "./reka";
import { izvorOt } from "./izvori";
import type { AktivnostRed, KontaktRed, SreshtaRed } from "./tipove";

const k = (id: string, x: Partial<KontaktRed> = {}): KontaktRed => ({
  id, full_name: id, email: `${id}@primer.bg`, company: null, stage: "lead", source: "meta_lead", deal_value_eur: null, next_followup_at: null,
  followup_status: null, last_heard_from_at: null, created_at: "2026-12-20T09:00:00Z", updated_at: "2026-12-20T09:00:00Z", ...x,
});
const a = (contact_id: string, activity_type: string): AktivnostRed => ({ contact_id, activity_type, occurred_at: "2026-12-21T09:00:00Z" });
const s = (attendee_email: string, status = "confirmed"): SreshtaRed => ({ id: attendee_email, status, scheduled_at: "2026-12-28T09:00:00Z", attendee_name: "х", attendee_email, business: null, meeting_url: null });

describe("докъде е стигнал всеки", () => {
  it("набирането без вдигане не е разговор, чутият човек е", () => {
    const h = [k("nabran", { stage: "contacted" }), k("chut", { stage: "contacted", last_heard_from_at: "2026-12-21T09:00:00Z" }), k("eli")];
    const n = dokade(h, [a("nabran", "call"), a("eli", "voice_call")], []);
    expect([...n.values()]).toEqual([0, 1, 1]);
  });
  it("срещата идва от етапа, от действие или от календара по имейл; отменената не се брои", () => {
    const h = [k("etap", { stage: "discovery" }), k("akt"), k("kal", { email: "Kal@Primer.bg" }), k("otm"), k("bez", { email: null })];
    const n = dokade(h, [a("akt", "meeting")], [s("kal@primer.bg"), s("otm@primer.bg", "cancelled"), s("")]);
    expect([...n.values()]).toEqual([2, 2, 2, 0, 0]);
  });
  it("черновата на оферта не е оферта, а записът за отменена среща не е среща", () => {
    const h = [k("chernova", { stage: "contacted", last_heard_from_at: "2026-12-21T09:00:00Z" }), k("pratena"), k("otm", { stage: "contacted" })];
    const n = dokade(h, [a("chernova", "offer_created"), a("pratena", "offer_sent"), a("otm", "booking")], [s("otm@primer.bg", "cancelled")]);
    expect([...n.values()]).toEqual([1, 3, 0]);
  });
  it("оферта и клиент; загубеният се брои докъдето е стигнал", () => {
    const h = [k("o", { stage: "offer_sent" }), k("st", { followup_status: "sent_offer" }), k("won", { stage: "won" }), k("lost", { stage: "lost" })];
    expect([...dokade(h, [a("lost", "meeting")], []).values()]).toEqual([3, 3, 4, 2]);
  });
});

describe.each(SCENI)("реката, сцена „%s“", (scena) => {
  const v = primerniDanni(scena);
  const r = smetniReka({ ...v, pari: null });
  it("всяка стъпка е подмножество на предишната, а ръкавът е точно разликата", () => {
    for (let i = 1; i < r.broi.length; i++) {
      expect(r.broi[i]).toBeLessThanOrEqual(r.broi[i - 1]);
      expect(r.danni.rakavi[i - 1].broi).toBe(r.broi[i - 1] - r.broi[i]);
    }
  });
  it("източниците дават всички контакти и са до седем", () => {
    expect(r.danni.iztochnici.reduce((x, z) => x + z.broi, 0)).toBe(r.broi[0]);
    expect(r.danni.iztochnici.length).toBeLessThanOrEqual(7);
  });
  it("към екрана отиват най-много 40 души на списък, всеки с линк към картона", () => {
    for (const x of [...r.danni.stapki, ...r.danni.rakavi]) {
      expect(x.hora?.length ?? 0).toBeLessThanOrEqual(TAVAN_HORA);
      for (const h of x.hora ?? []) expect(h.href).toBe(`/admin/clients/${h.id}`);
    }
  });
});

describe("къде се запушва", () => {
  it("най-ниският дял спрямо предишната стъпка", () => {
    expect(nameriTesnina([220, 104, 52, 14, 5])).toEqual({ sled: 2, predi: 52, spreni: 38, dyal: 14 / 52 });
  });
  it("под 8 души на предишната стъпка не се сочи нищо", () => {
    expect(nameriTesnina([7, 4, 1, 0, 0])).toBeNull();
    expect(nameriTesnina([10, 7, 1, 0, 0])).toEqual({ sled: 0, predi: 10, spreni: 3, dyal: 0.7 });
  });
  it("без контакти и без спрели няма теснина", () => {
    expect(nameriTesnina([0, 0, 0, 0, 0])).toBeNull();
    expect(nameriTesnina([9, 9, 9, 9, 9])).toBeNull();
  });
});

it("най-ценните са първи, после най-новите, загубените накрая", () => {
  const h = [k("zaguben", { stage: "lost", deal_value_eur: 9000 }), k("star", { created_at: "2026-12-01T09:00:00Z" }), k("nov"), k("tsenen", { deal_value_eur: 500, created_at: "2026-12-01T09:00:00Z" })];
  const r = smetniReka({ sega: SEGA, kontakti: h, aktivnosti: [], sreshti: [], pari: null });
  expect(r.danni.rakavi[0].hora!.map((x) => x.id)).toEqual(["tsenen", "nov", "star", "zaguben"]);
  expect(r.danni.rakavi[0].hora![0].pod).toBe("лийд, 500\u00a0€, дошъл преди 23\u00a0дни");
});

it("кохортата е от последните 30 дни", () => {
  expect(kohorta([k("vatre", { created_at: "2026-11-24T10:41:00Z" }), k("vun", { created_at: "2026-11-24T10:39:00Z" })], SEGA).map((c) => c.id)).toEqual(["vatre"]);
});

it("източниците: познатите в групата си, непознатият в „Друго“", () => {
  expect(["meta_lead", "booking_site", "uebinar-dekemvri", "cal_booking", "ekip_ruchno", "afiliat_test", "messenger", null, "hermes"].map((x) => izvorOt(x).ime)).toEqual(["Meta реклама", "Сайт", "Академия", "Календар", "Ръчно", "Афилиейт", "Друго", "Друго", "Ръчно"]);
});
