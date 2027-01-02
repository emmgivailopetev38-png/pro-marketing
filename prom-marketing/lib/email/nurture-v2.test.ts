import { describe, expect, it } from "vitest";
import { bookingState, talkSignals } from "./razgovor-rules";
import { buildOptOuts, isOptedOut, optOutIdsFrom, UEBINAR_OPT_OUT_TYPE } from "./opt-out";
import {
  ALL_NINE_WORD_KEYS,
  C1_KEYS,
  NINE_WORDS,
  SUNSET_STEP,
  TRACKS_FIRMI,
  WARM_GENERAL_FIRMI_V2,
  audienceFor,
  coldPlan,
  dueColdStep,
  emailKeyFromParam,
  firstColdStepFirmi,
  isNineWordStep,
  isWeekendSofia,
  nurtureV2,
  wantsConsentLink,
  warmTrackV2,
} from "./nurture-rules";
import { nextWarmStep, type Touches, type WarmContact } from "./warm-sequence-rules";
import { LEAD_SEQUENCE, VOICE_LEAD_SEQUENCE } from "./lead-steps";
import { WARM_SEQUENCE, WARM_TRACKS } from "./warm-steps";
import { S1_DOKAZATELSTVA, S1B_ISTORIYA, TRACK_NE_VDIGNA_FIRMA, TRACK_NEYAVIL_FIRMA, WARM_PROOF_FIRMA } from "./steps-firmi-v2";
import { PROGRAMA_COLD, PROGRAMA_WARM, TRACK_NE_VDIGNA_PROGRAMA } from "./steps-programa";

const DAY = 86_400_000;
const HOUR = 3_600_000;
/** четвъртък, 10.12.2026, 09:00 в София */
const THU = Date.UTC(2026, 11, 10, 7);
/** събота, 12.12.2026, 09:00 в София */
const SAT = Date.UTC(2026, 11, 12, 7);
const iso = (t: number) => new Date(t).toISOString();

/* ═══════════════════════════ какво е „говорили“ ═══════════════════════════ */

describe("разговор = истински разговор (бъгове 1 и 2)", () => {
  const call = (outcome: string, at: number) => ({ activity_type: "call", occurred_at: iso(at), metadata: { outcome } });

  it("невдигнато обаждане НЕ е разговор, но се брои като обаждане", () => {
    const s = talkSignals({ activities: [call("no_answer", THU - 2 * DAY), call("voicemail", THU - DAY)], now: THU });
    expect(s.talked).toBe(false);
    expect(s.calls).toBe(2);
  });

  it("вдигнал (talked / not_interested / dq) е разговор; „не“ и DQ са „казал не“", () => {
    expect(talkSignals({ activities: [call("talked", THU - DAY)], now: THU }).talked).toBe(true);
    const no = talkSignals({ activities: [call("not_interested", THU - DAY)], now: THU });
    expect(no.talked).toBe(true);
    expect(no.saidNo).toBe(true);
    expect(talkSignals({ activities: [call("dq", THU - DAY)], now: THU }).saidNo).toBe(true);
  });

  it("проведена среща е разговор; „не се яви“ не е, и отваря пътеката „не се яви“", () => {
    const held = talkSignals({ activities: [], bookings: [{ id: "b1", status: "completed", scheduled_at: iso(THU - 3 * DAY) }], now: THU });
    expect(held.talked).toBe(true);
    expect(held.heldMeeting).toBe(true);
    const ns = talkSignals({ activities: [], bookings: [{ id: "b2", status: "no_show", scheduled_at: iso(THU - DAY) }], now: THU });
    expect(ns.talked).toBe(false);
    expect(ns.noShowOpen).toBe(true);
    expect(ns.anyMeeting).toBe(true);
  });

  it("„не се яви“ с нов час напред не е отворено — и има записан час", () => {
    const s = talkSignals({
      activities: [],
      bookings: [
        { id: "b2", status: "no_show", scheduled_at: iso(THU - DAY) },
        { id: "b3", status: "accepted", scheduled_at: iso(THU + 2 * DAY) },
      ],
      now: THU,
    });
    expect(s.noShowOpen).toBe(false);
    expect(s.futureBooking).toBe(true);
  });

  it("бележката kind:noshow (lib/team/noshow.ts) също е „не се яви“", () => {
    const s = talkSignals({ activities: [{ activity_type: "note", occurred_at: iso(THU - DAY), metadata: { kind: "noshow", missed_at: iso(THU - DAY) } }], now: THU });
    expect(s.noShowOpen).toBe(true);
  });

  it("отговор по имейл и last_heard_from_at са разговор; Viber отговорът е реакция, не разговор", () => {
    expect(talkSignals({ activities: [{ activity_type: "email_received", occurred_at: iso(THU - DAY) }], now: THU }).talked).toBe(true);
    expect(talkSignals({ activities: [], lastHeardFromAt: iso(THU - DAY), now: THU }).talked).toBe(true);
    const v = talkSignals({ activities: [{ activity_type: "viber_received", occurred_at: iso(THU - DAY) }], now: THU });
    expect(v.talked).toBe(false);
    expect(v.lastReplyAt).toBe(THU - DAY);
  });

  it("приета среща, чийто час е минал без отбелязване, се брои за проведена", () => {
    expect(bookingState({ status: "accepted", scheduled_at: iso(THU - DAY) }, THU)).toBe("held");
    expect(bookingState({ status: "accepted", scheduled_at: iso(THU + DAY) }, THU)).toBe("upcoming");
    expect(bookingState({ status: "accepted", outcome: "no_show", scheduled_at: iso(THU - DAY) }, THU)).toBe("no_show");
  });
});

/* ═══════════════════════════ отписването ═══════════════════════════ */

describe("едно отписване за всички потоци", () => {
  const rows = [
    { contact_id: "a", activity_type: "note", metadata: { email_opt_out: true } },
    { contact_id: "b", activity_type: UEBINAR_OPT_OUT_TYPE, metadata: null },
    { contact_id: "c", activity_type: "note", metadata: { email_opt_out: false } },
  ];

  it("„Спри писмата“ от поредиците И отписването от уебинара", () => {
    expect([...optOutIdsFrom(rows)].sort()).toEqual(["a", "b"]);
  });

  it("важи и за друг картон със същия имейл (близнак)", () => {
    const o = buildOptOuts(rows, [{ email: "Ivan@Firma.bg " }]);
    expect(isOptedOut(o, { id: "zzz", email: "ivan@firma.bg" })).toBe(true);
    expect(isOptedOut(o, { id: "zzz", email: "drug@firma.bg" })).toBe(false);
    expect(isOptedOut(o, { id: "b" })).toBe(true);
  });

  it("типът е същият като в lib/uebinar/otpisvane.ts", () => {
    expect(UEBINAR_OPT_OUT_TYPE).toBe("uebinar_otpisvane");
  });
});

/* ═══════════════════════════ студената ═══════════════════════════ */

describe("студената по аудитория и флаг", () => {
  it("флагът е включен само при „on“", () => {
    expect(nurtureV2("on")).toBe(true);
    expect(nurtureV2("")).toBe(false);
    expect(nurtureV2(undefined)).toBe(false);
    expect(nurtureV2("true")).toBe(false);
  });

  it("без флага 🎓 не получава НИЩО — нито своите, нито писмата за фирми", () => {
    expect(coldPlan({ source: "konsultacia", v2: false })).toEqual({ skip: "programa_paused" });
    expect(coldPlan({ source: "meta_lead", produkt: "programa", v2: false })).toEqual({ skip: "programa_paused" });
    const w = nextWarmStep(contact(), touches(), THU, { v2: false, audience: "programa" });
    expect(w).toEqual({ skip: "programa_paused" });
  });

  it("без флага 🏢 е както досега: демотата първо, без историята", () => {
    const p = coldPlan({ source: "meta_lead", v2: false });
    expect("steps" in p && p.steps.map((s) => s.key)).toEqual(LEAD_SEQUENCE.map((s) => s.key));
    expect("steps" in p && p.steps[0]).toBe(LEAD_SEQUENCE[0]);
  });

  it("с флага 🏢: доказателствата, после историята; гласовият и магнитите пазят своето", () => {
    const p = coldPlan({ source: "meta_lead", v2: true });
    expect("steps" in p && p.steps.slice(0, 2)).toEqual([S1_DOKAZATELSTVA, S1B_ISTORIYA]);
    expect(firstColdStepFirmi("voice_web", null, true)).toBe(VOICE_LEAD_SEQUENCE[0]);
    expect(firstColdStepFirmi("meta_lead", "2280731429388395", true).variant).toBe("narachnik");
  });

  it("с флага 🎓: g1…g5 за /konsultacia, /programa и Meta формата за програмата; уебинарите — никога", () => {
    expect(coldPlan({ source: "konsultacia", v2: true })).toEqual({ audience: "programa", steps: PROGRAMA_COLD });
    expect(coldPlan({ source: "meta_lead", produkt: "programa", v2: true })).toEqual({ audience: "programa", steps: PROGRAMA_COLD });
    expect(coldPlan({ source: "uebinar", produkt: "programa", v2: true })).toEqual({ skip: "uebinar" });
    expect(audienceFor(null, "hermes")).toBeNull();
  });

  it("лийдовете от въпросника на кампанията не получават автоматични писма, и с продукт „фирми“", () => {
    expect(audienceFor("ai_avtomatizacii", "kampania")).toBeNull();
    expect(audienceFor(null, "kampania")).toBeNull();
    expect(coldPlan({ source: "kampania", produkt: "ai_avtomatizacii", v2: true })).toEqual({ skip: "no_audience" });
    expect(coldPlan({ source: "kampania", produkt: "ai_avtomatizacii", v2: false })).toEqual({ skip: "no_audience" });
  });

  it("вписаните на ръка от екипа („➕ Нов лийд“) не получават нито студената, нито топлата поредица", () => {
    expect(audienceFor("ai_avtomatizacii", "ekip_ruchno")).toBeNull();
    expect(audienceFor("programa", "ekip_ruchno")).toBeNull();
    expect(audienceFor(null, "ekip_ruchno")).toBeNull();
    expect(coldPlan({ source: "ekip_ruchno", produkt: "ai_avtomatizacii", v2: true })).toEqual({ skip: "no_audience" });
    expect(coldPlan({ source: "ekip_ruchno", produkt: "programa", v2: true })).toEqual({ skip: "no_audience" });
  });

  it("идва първото НЕпратено писмо и чак 20 ч след предишното", () => {
    const steps = PROGRAMA_COLD;
    expect(dueColdStep({ steps, ageDays: 8, sentKeys: new Set(["g1_dobre_doshal"]) })?.key).toBe("g2_istoriya");
    expect(dueColdStep({ steps, ageDays: 8, sentKeys: new Set(["g1_dobre_doshal"]), hoursSinceLastEmail: 19 })).toBeNull();
    expect(dueColdStep({ steps, ageDays: 0.5, sentKeys: new Set(["g1_dobre_doshal"]) })).toBeNull();
  });
});

/* ═══════════════════════════ топлият кръг ═══════════════════════════ */

function contact(over: Partial<WarmContact> = {}): WarmContact {
  return {
    id: "c1",
    full_name: "Иван Петров",
    email: "ivan@firma.bg",
    stage: "contacted",
    followup_status: null,
    created_at: iso(THU - 20 * DAY),
    last_heard_from_at: null,
    ...over,
  };
}

function touches(over: Partial<Touches> = {}): Touches {
  return {
    firstTalk: null,
    lastTouch: THU - 5 * DAY,
    lastEmail: THU - 8 * DAY,
    sentKeys: new Set(),
    optedOut: false,
    ...over,
  };
}

const V2 = { v2: true } as const;

describe("пътеките (v2): оферта > презентация > не се яви > говорили > не вдигна > обща", () => {
  it("приоритетът", () => {
    const base = { stage: "contacted", followup_status: null };
    expect(warmTrackV2({ stage: "offer_sent", followup_status: null }, { talked: true, calls: 1, noShowOpen: true })).toBe("oferta");
    expect(warmTrackV2({ stage: "presentation_sent", followup_status: null }, { talked: true, calls: 1, noShowOpen: true })).toBe("prezentacia");
    expect(warmTrackV2(base, { talked: true, calls: 1, noShowOpen: true })).toBe("neyavil");
    expect(warmTrackV2(base, { talked: true, calls: 1, noShowOpen: false })).toBe("govorili");
    expect(warmTrackV2(base, { talked: false, calls: 3, noShowOpen: false })).toBe("ne_vdigna");
    expect(warmTrackV2(base, { talked: false, calls: 0, noShowOpen: false })).toBe("obshta");
  });

  it("невдигнати обаждания → „не вдигна“, не „говорили“", () => {
    const d = nextWarmStep(contact(), touches({ calls: 2, talked: false }), THU, V2);
    expect(d).toEqual({ step: TRACK_NE_VDIGNA_FIRMA[0], track: "ne_vdigna" });
  });

  it("без флага невдигнатото пак не е „говорили“ — общият кръг", () => {
    const d = nextWarmStep(contact({ created_at: iso(THU - 30 * DAY) }), touches({ firstTalk: null, calls: 2 }), THU);
    expect(d).toEqual({ step: WARM_SEQUENCE[0], track: "obshta" });
  });

  it("истински разговор → „говорили“", () => {
    const d = nextWarmStep(contact(), touches({ firstTalk: THU - 10 * DAY, lastTalk: THU - 10 * DAY, talked: true, calls: 1 }), THU, V2);
    expect(d).toEqual({ step: WARM_TRACKS.govorili[0], track: "govorili" });
  });

  it("не се яви → C1 веднага, и в събота", () => {
    const t = touches({ firstTalk: THU - 9 * DAY, lastTalk: THU - 9 * DAY, talked: true, calls: 1, noShowOpen: true, lastNoShowAt: SAT - DAY, lastEmail: SAT - 3 * DAY });
    const d = nextWarmStep(contact(), t, SAT, V2);
    expect(d).toEqual({ step: TRACK_NEYAVIL_FIRMA[0], track: "neyavil" });
    expect(C1_KEYS).toContain(TRACK_NEYAVIL_FIRMA[0].key);
  });

  it("загубен, който никога не е вдигнал → само „не вдигна“; казал „не“ или без обаждане → нищо", () => {
    const lost = contact({ stage: "lost" });
    expect(nextWarmStep(lost, touches({ calls: 3, talked: false }), THU, V2)).toEqual({ step: TRACK_NE_VDIGNA_FIRMA[0], track: "ne_vdigna" });
    expect(nextWarmStep(lost, touches({ calls: 3, talked: true, saidNo: true }), THU, V2)).toEqual({ skip: "stage_excluded" });
    expect(nextWarmStep(lost, touches({ calls: 0 }), THU, V2)).toEqual({ skip: "stage_excluded" });
    // без флага — както досега
    expect(nextWarmStep(lost, touches({ calls: 3 }), THU)).toEqual({ skip: "stage_excluded" });
  });

  it("загубеният: след пътеката (последното е 9-те думи) — нищо, нито D, нито залез", () => {
    const all = new Set(TRACK_NE_VDIGNA_FIRMA.map((s) => s.key));
    const lost = contact({ stage: "lost" });
    expect(nextWarmStep(lost, touches({ calls: 3, sentKeys: all }), THU, V2)).toEqual({ skip: "sequence_done" });
    const silent = touches({ calls: 3, sentKeys: all, lastTouch: THU - 60 * DAY, lastEmail: THU - 60 * DAY });
    expect(nextWarmStep(lost, silent, THU, V2)).toEqual({ skip: "too_cold" });
  });

  it("🏢 общият кръг при v2 има видео доказателство след w2 и след w4", () => {
    const keys = WARM_GENERAL_FIRMI_V2.map((s) => s.key);
    expect(keys.indexOf(WARM_PROOF_FIRMA[0].key)).toBe(keys.indexOf("w2_edna_ot_devet") + 1);
    expect(keys.indexOf(WARM_PROOF_FIRMA[1].key)).toBe(keys.indexOf("w4_smetkata_telefon") + 1);
    expect(TRACKS_FIRMI.neyavil).toBe(TRACK_NEYAVIL_FIRMA);
  });
});

describe("стоп правилата (и с, и без флага)", () => {
  for (const opts of [{}, V2]) {
    const label = "v2" in opts ? "v2" : "v1";
    it(`${label}: записан час напред → нищо`, () => {
      expect(nextWarmStep(contact(), touches({ futureBooking: true }), THU, opts)).toEqual({ skip: "booked" });
    });
    it(`${label}: отговорил преди 5 дни → пауза 14 дни`, () => {
      expect(nextWarmStep(contact(), touches({ lastReplyAt: THU - 5 * DAY }), THU, opts)).toEqual({ skip: "replied_pause" });
    });
    it(`${label}: днес вече има автоматично писмо (< 20 ч) → нищо`, () => {
      expect(nextWarmStep(contact(), touches({ lastEmail: THU - 10 * HOUR }), THU, opts)).toEqual({ skip: "today_has_email" });
    });
    it(`${label}: събота и неделя топлият кръг мълчи`, () => {
      expect(isWeekendSofia(SAT)).toBe(true);
      expect(isWeekendSofia(THU)).toBe(false);
      expect(nextWarmStep(contact(), touches({ lastEmail: SAT - 8 * DAY }), SAT, opts)).toEqual({ skip: "weekend" });
    });
  }
});

describe("9-те думи (D) и залезът", () => {
  it("45–180 дни без допир, без проведена среща → 9-те думи веднъж", () => {
    const t = touches({ lastTouch: THU - 60 * DAY, lastEmail: THU - 60 * DAY });
    expect(nextWarmStep(contact({ created_at: iso(THU - 90 * DAY) }), t, THU, V2)).toEqual({ step: NINE_WORDS.ai_avtomatizacii, track: "obshta" });
    // без флага — архив
    expect(nextWarmStep(contact({ created_at: iso(THU - 90 * DAY) }), t, THU)).toEqual({ skip: "too_cold" });
  });

  it("проведена среща, над 180 дни или вече пратено → не", () => {
    const old = contact({ created_at: iso(THU - 300 * DAY) });
    expect(nextWarmStep(old, touches({ lastTouch: THU - 60 * DAY, heldMeeting: true }), THU, V2)).toEqual({ skip: "too_cold" });
    expect(nextWarmStep(old, touches({ lastTouch: THU - 200 * DAY, lastEmail: THU - 200 * DAY }), THU, V2)).toEqual({ skip: "too_cold" });
    const sent = touches({ lastTouch: THU - 60 * DAY, sentKeys: new Set([NINE_WORDS.ai_avtomatizacii.key]), sentAt: new Map([[NINE_WORDS.ai_avtomatizacii.key, THU - 70 * DAY]]) });
    expect(nextWarmStep(old, sent, THU, V2)).toEqual({ skip: "after_9dumi" });
  });

  it("след D без реакция — нищо; реагирал след него → кръгът продължава", () => {
    const key = NINE_WORDS.ai_avtomatizacii.key;
    const base = { sentKeys: new Set([key]), sentAt: new Map([[key, THU - 10 * DAY]]), lastTouch: THU - 10 * DAY, lastEmail: THU - 10 * DAY };
    expect(nextWarmStep(contact(), touches(base), THU, V2)).toEqual({ skip: "after_9dumi" });
    expect("step" in nextWarmStep(contact({ created_at: iso(THU - 60 * DAY) }), touches({ ...base, lastReactionAt: THU - 4 * DAY }), THU, V2)).toBe(true);
  });

  it("120 дни в кръга без никаква реакция → залезът, веднъж", () => {
    const c = contact({ created_at: iso(THU - 200 * DAY) });
    const t = touches({ lastTouch: THU - 8 * DAY, lastEmail: THU - 8 * DAY });
    expect(nextWarmStep(c, t, THU, V2)).toEqual({ step: SUNSET_STEP.ai_avtomatizacii, track: "obshta" });
    const done = touches({ lastTouch: THU - 8 * DAY, lastEmail: THU - 8 * DAY, sentKeys: new Set([SUNSET_STEP.ai_avtomatizacii.key]) });
    expect(nextWarmStep(c, done, THU, V2)).toEqual({ skip: "sunset_done" });
  });
});

describe("🎓 и съгласието", () => {
  const P = { v2: true, audience: "programa" } as const;

  it("линкът „Да, пращай ми“ — само в 🎓, само без съгласие, само в студената и пътеките, не в 9-те думи", () => {
    expect(wantsConsentLink({ audience: "programa", consent: false, flow: "studena", step: PROGRAMA_COLD[0] })).toBe(true);
    expect(wantsConsentLink({ audience: "programa", consent: false, flow: "pateka" })).toBe(true);
    expect(wantsConsentLink({ audience: "programa", consent: true, flow: "studena" })).toBe(false);
    expect(wantsConsentLink({ audience: "ai_avtomatizacii", consent: false, flow: "studena" })).toBe(false);
    expect(wantsConsentLink({ audience: "programa", consent: false, flow: "krag" })).toBe(false);
    const g5 = PROGRAMA_COLD.find((s) => s.key === "g5_9dumi")!;
    expect(isNineWordStep(g5)).toBe(true);
    expect(wantsConsentLink({ audience: "programa", consent: false, flow: "studena", step: g5 })).toBe(false);
    expect(ALL_NINE_WORD_KEYS.has(TRACK_NE_VDIGNA_PROGRAMA[TRACK_NE_VDIGNA_PROGRAMA.length - 1].key)).toBe(true);
  });

  it("със съгласие → седмичните (PROGRAMA_WARM); без съгласие → не", () => {
    const c = contact({ created_at: iso(THU - 40 * DAY) });
    const t = touches({ sentKeys: new Set(PROGRAMA_COLD.map((s) => s.key)) });
    expect(nextWarmStep(c, { ...t, consent: true }, THU, P)).toEqual({ step: PROGRAMA_WARM[0], track: "obshta" });
    // без съгласие, g5 вече е тръгнало → нищо повече
    expect(nextWarmStep(c, { ...t, consent: false }, THU, P)).toEqual({ skip: "programa_no_consent" });
  });

  it("без съгласие след 30-ия ден и без g5 → 9-те думи веднъж", () => {
    const c = contact({ created_at: iso(THU - 40 * DAY) });
    const t = touches({ sentKeys: new Set(["g1_dobre_doshal", "g2_istoriya"]) });
    expect(nextWarmStep(c, t, THU, P)).toEqual({ step: NINE_WORDS.programa, track: "obshta" });
  });

  it("🎓 оферта / презентация — без автоматични писма (води ги клоузърът)", () => {
    expect(nextWarmStep(contact({ stage: "offer_sent" }), touches(), THU, P)).toEqual({ skip: "programa_late_stage" });
  });

  it("🎓 не вдигна → своята пътека", () => {
    expect(nextWarmStep(contact(), touches({ calls: 2 }), THU, P)).toEqual({ step: TRACK_NE_VDIGNA_PROGRAMA[0], track: "ne_vdigna" });
  });
});

describe("ключът на писмото от ?v=", () => {
  it("взима само кратък ключ, иначе null", () => {
    expect(emailKeyFromParam("s1_lichno")).toBe("s1_lichno");
    expect(emailKeyFromParam(" g1_dobre_doshal ")).toBe("g1_dobre_doshal");
    expect(emailKeyFromParam("<script>")).toBeNull();
    expect(emailKeyFromParam("x".repeat(65))).toBeNull();
    expect(emailKeyFromParam(undefined)).toBeNull();
  });
});
