import { describe, expect, it, vi } from "vitest";
import {
  SENT_TO_WEBINAR,
  etiketIzdanie,
  kakvoKazvash,
  pratiNaUebinara,
  sledUebinaraProverka,
  tabloPrateni,
  type PratiDeps,
  type PratiKontakt,
  type Izprateno,
} from "./prati-na-uebinara-rules";
import { callStats, dailyRows } from "./napredak-rules";
import { pravoNa } from "./prava";
import { sastaviSpisaka } from "./napomnyaniya-rules";
import { summarizeLeadActivities } from "./liidove-rules";
import { nevalidenImeil } from "@/lib/uebinar/zapis";

const IZDANIE = { slug: "test-dekemvri", dateISO: "2026-12-03T19:00:00+02:00", dayShort: "в четвъртък от 19:00" } as unknown as Parameters<typeof pratiNaUebinara>[2] & { dateISO: string };
const SEGA = new Date("2026-12-01T15:00:00Z"); // вторник, 17:00 в София

const KONTAKT: PratiKontakt = { id: "c1", full_name: "Мария", email: "maria@example.com", phone: "+359888123456", stage: "contacted" };

/** Фалшива база: помни записа и обажданията, броим какво е тръгнало. */
function fake(opts: { kontakt?: Partial<PratiKontakt> | null; izprateno?: Izprateno | null; vecheZapisan?: boolean } = {}) {
  const state = {
    zapisan: !!opts.vecheZapisan,
    obazhdaniya: [] as Array<{ type: string; metadata: Record<string, unknown>; createdBy: string; patch: Record<string, unknown> }>,
  };
  const deps: PratiDeps = {
    now: () => SEGA,
    kontakt: vi.fn(async () => (opts.kontakt === null ? null : { ...KONTAKT, ...opts.kontakt })),
    zapaziImeil: vi.fn(async () => {}),
    vechePraten: vi.fn(async () => state.obazhdaniya.some((o) => o.metadata.outcome === SENT_TO_WEBINAR)),
    zapishi: vi.fn(async () => {
      if (state.zapisan) return { already: true, error: null };
      state.zapisan = true;
      return { already: false, error: null };
    }),
    sledZapisvane: vi.fn(async (): Promise<Izprateno | null> => (opts.izprateno === undefined ? { imeil: "prateno", sms: "spryano", zashto: null } : opts.izprateno)),
    zapishiObazhdane: vi.fn(async ({ activity, createdBy, patch }) => {
      if (activity) state.obazhdaniya.push({ type: activity.type, metadata: activity.metadata, createdBy, patch });
      return null;
    }),
  };
  return { deps, state };
}

const VHOD = {
  contactId: "c1",
  actorName: "Сезер",
  actorMemberId: "m1",
  actorSlug: "sezer",
  note: "",
  typedEmail: "",
  otkade: "karta" as const,
};

describe("„🎓 Прати на уебинара“ — действието", () => {
  it("първото натискане: записва, праща веднага и пише обаждане sent_to_webinar от името на сетъра", async () => {
    const { deps, state } = fake();
    const r = await pratiNaUebinara(VHOD, deps, IZDANIE);
    expect(r.ok).toBe(true);
    expect(r.message).toContain("✓ Отбелязан: пратен на уебинара (чт 03.12)");
    expect(r.message).not.toContain("SMS с");
    expect(r.say).toBe("„Сега ще Ви пратя във Viber линка за канала ни. Влезте в него, там пускаме линка за влизане в четвъртък в 18:45.“");
    expect(r.viberTekst).toBe(
      "Здравейте! Сезер съм, от екипа на Ивайло Петев. Ето Viber канала за безплатното обучение в четвъртък от 19:00:\nhttps://ivailopetev.com/viber\nВлезте в него, там Ивайло ще пусне линка за влизане в 18:45."
    );
    expect(r.viberLink).toBe("viber://chat?number=%2B359888123456");
    expect(r.message).toContain("писмото тръгна");
    expect(r.say).toContain("в четвъртък в 18:45");
    expect(deps.zapishi).toHaveBeenCalledWith("c1", expect.objectContaining({ iztochnik: "setter", prati_ot: "Сезер" }), "Сезер");
    expect(deps.sledZapisvane).toHaveBeenCalledTimes(1);
    expect(state.obazhdaniya).toHaveLength(1);
    const o = state.obazhdaniya[0];
    expect(o.type).toBe("call");
    expect(o.createdBy).toBe("Сезер");
    expect(o.metadata).toMatchObject({ outcome: SENT_TO_WEBINAR, uebinar: "test-dekemvri", veche_zapisan: false });
    // излиза пак в деня след уебинара (петък 04.12, 10:00 София)
    expect(o.patch.next_followup_at).toBe(sledUebinaraProverka(IZDANIE.dateISO));
    expect(o.patch.next_followup_at).toBe("2026-12-04T08:00:00.000Z");
  });

  it("идемпотентно: второто натискане не праща нищо и не пише второ обаждане", async () => {
    const { deps, state } = fake();
    await pratiNaUebinara(VHOD, deps, IZDANIE);
    const r2 = await pratiNaUebinara(VHOD, deps, IZDANIE);
    expect(r2.ok).toBe(true);
    expect(r2.veche).toBe(true);
    expect(r2.message).toContain("Вече е отбелязан: пратен на уебинара (чт 03.12)");
    expect(r2.viberTekst).toContain("https://ivailopetev.com/viber");
    expect(deps.sledZapisvane).toHaveBeenCalledTimes(1);
    expect(state.obazhdaniya).toHaveLength(1);
  });

  it("сам се е записал преди: нищо не тръгва, но разговорът се брои", async () => {
    const { deps, state } = fake({ vecheZapisan: true });
    const r = await pratiNaUebinara(VHOD, deps, IZDANIE);
    expect(r.ok).toBe(true);
    expect(deps.sledZapisvane).not.toHaveBeenCalled();
    expect(state.obazhdaniya[0].metadata).toMatchObject({ outcome: SENT_TO_WEBINAR, veche_zapisan: true });
  });

  it("без телефон: отказ с ясен текст, нищо не се записва", async () => {
    const { deps } = fake({ kontakt: { phone: null } });
    const r = await pratiNaUebinara(VHOD, deps, IZDANIE);
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/Няма телефон/);
    expect(deps.zapishi).not.toHaveBeenCalled();
  });

  it("без имейл: „без писма (няма имейл)“; с написан имейл — пази се в картона", async () => {
    const bez = fake({ kontakt: { email: null }, izprateno: { imeil: "lipsva", sms: "spryano", zashto: null } });
    const r = await pratiNaUebinara(VHOD, bez.deps, IZDANIE);
    expect(r.ok).toBe(true);
    expect(r.message).toContain("без писма (няма имейл)");

    const s = fake({ kontakt: { email: null } });
    const r2 = await pratiNaUebinara({ ...VHOD, typedEmail: "Nov@Example.com" }, s.deps, IZDANIE);
    expect(r2.ok).toBe(true);
    expect(s.deps.zapaziImeil).toHaveBeenCalledWith("c1", "nov@example.com");
    expect(r2.message).toContain("писмото тръгна");

    const greshen = fake({ kontakt: { email: null } });
    const r3 = await pratiNaUebinara({ ...VHOD, typedEmail: "не-е-имейл" }, greshen.deps, IZDANIE);
    expect(r3.ok).toBe(false);
    expect(greshen.deps.zapishi).not.toHaveBeenCalled();
  });

  it("отписан от писмата: писма не", async () => {
    const { deps } = fake({ izprateno: { imeil: "spryano", sms: "spryano", zashto: "otpisan" } });
    const r = await pratiNaUebinara(VHOD, deps, IZDANIE);
    expect(r.ok).toBe(true);
    expect(r.message).toContain("без писма (отписал се е)");
  });

  it("истинските резултати, не обещания: писмо с грешка се казва", async () => {
    const { deps } = fake({ izprateno: { imeil: "greshka", sms: "spryano", zashto: null } });
    const r = await pratiNaUebinara(VHOD, deps, IZDANIE);
    expect(r.message).toContain("писмото не тръгна сега");
  });

  it("след началото на уебинара бутонът не записва", async () => {
    const { deps } = fake();
    const r = await pratiNaUebinara(VHOD, { ...deps, now: () => new Date("2026-12-03T17:05:00Z") }, IZDANIE);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/^Още няма обявена дата за следващия уебинар/);
    expect(deps.zapishi).not.toHaveBeenCalled();
  });

  it("етикетът и думите за казване", () => {
    expect(etiketIzdanie("2026-12-03T19:00:00+02:00")).toBe("чт 03.12");
    const s = kakvoKazvash({ dateISO: "2026-12-03T19:00:00+02:00", dayShort: "в четвъртък от 19:00" });
    expect(s).toContain("в четвъртък в 18:45");
    expect(s).not.toContain("—");
  });
});

describe("правата", () => {
  const chlen = (role: string) => ({ kind: "member", member: { role, org: null, permissions: null } }) as never;
  it("сетър, клоузър, мениджър и собственик — да; „напомняне“ и консултантът — не", () => {
    expect(pravoNa(chlen("setter"), "zvanene")).toBeNull();
    expect(pravoNa(chlen("sales"), "zvanene")).toBeNull();
    expect(pravoNa(chlen("manager"), "zvanene")).toBeNull();
    expect(pravoNa({ kind: "owner" }, "zvanene")).toBeNull();
    expect(pravoNa(chlen("napomnyane"), "zvanene")).toMatch(/напомнянията/);
    expect(pravoNa({ kind: "member", member: { role: "manager", org: "konsultant", permissions: null } } as never, "zvanene")).toMatch(/преглед/);
  });
});

describe("броенето", () => {
  const call = (outcome: string, at = "2026-12-01T13:00:00Z") => ({
    contact_id: "c1",
    activity_type: "call",
    occurred_at: at,
    created_by: "Сезер",
    metadata: { outcome, team_member_id: "m1" },
  });

  it("„Пратен на уебинара“ е обаждане и вдигнал, не отказ", () => {
    const s = callStats([call(SENT_TO_WEBINAR), call("no_answer")]);
    expect(s.calls).toBe(2);
    expect(s.sentToWebinar).toBe(1);
    expect(s.talked).toBe(1);
    expect(s.reached).toBe(1);
    expect(s.notInterested).toBe(0);
  });

  it("„⚡ Днес“: денят брои пратените", () => {
    const rows = dailyRows({
      mine: [call(SENT_TO_WEBINAR), call(SENT_TO_WEBINAR, "2026-11-30T10:00:00Z")],
      bookings: [],
      person: { memberId: "m1", name: "Сезер", slug: "sezer" } as never,
      teamNames: ["Сезер"],
      now: SEGA,
      days: 3,
    });
    expect(rows[0].sent).toBe(1);
    expect(rows[1].sent).toBe(1);
  });

  it("„Лийдове“: пратеният е вдигнал и има белег за филтъра", () => {
    const m = summarizeLeadActivities([{ ...call(SENT_TO_WEBINAR), title: "🎓 Пратен на уебинара (чт 03.12)" }]);
    expect(m.get("c1")).toMatchObject({ reached: true, sentToWebinar: true });
  });

  it("блокът „🎓 Пратени на уебинара“: по сетър, писмото по истинския ключ, дошли — „—“ до присъствието", () => {
    const regs = [
      { contact_id: "a", occurred_at: "2026-12-01T13:00:00Z", prati_ot: "Сезер" },
      { contact_id: "b", occurred_at: "2026-11-30T13:00:00Z", prati_ot: "Сезер" },
      { contact_id: "c", occurred_at: "2026-12-01T14:00:00Z", prati_ot: "Тео" },
      { contact_id: "a", occurred_at: "2026-12-01T15:00:00Z", prati_ot: "Тео" }, // втори ред за същия — брои се първият
    ];
    const t = tabloPrateni({ regs, pismoOk: ["a"], prisastvie: null, now: SEGA });
    expect(t).toMatchObject({ prateni: 3, pismo: 1, doshli: null });
    expect(t).not.toHaveProperty("vNotifier");
    expect(t.hora).toEqual([
      { ime: "Сезер", dnes: 1, obshto: 2, doshli: null },
      { ime: "Тео", dnes: 1, obshto: 1, doshli: null },
    ]);
    const sled = tabloPrateni({ regs, pismoOk: [], prisastvie: new Map([["a", true], ["b", false]]), now: SEGA });
    expect(sled.doshli).toBe(1);
    expect(sled.hora.find((h) => h.ime === "Сезер")?.doshli).toBe(1);
  });
});

describe("„Напомняния“ на Росенка", () => {
  it("пратеният от сетъра е в новите и личи кой го е пратил", () => {
    const s = sastaviSpisaka({
      novSlug: "nov",
      starSlug: "star",
      regs: [
        { contact_id: "x", occurred_at: "2026-11-25T10:00:00Z", uebinar: "star" },
        { contact_id: "x", occurred_at: "2026-12-01T13:00:00Z", uebinar: "nov", prati_ot: "Сезер" },
      ],
      kontakti: [{ id: "x", full_name: "Иван", phone: "+359888000111", stage: "contacted", followup_status: "needs_call", email: null }],
      prisastvie: [{ contact_id: "x", segment: "ne_doshal", zapisal_chas_at: null }],
      otpisani: [],
      obazhdaniya: [],
    });
    expect(s.izpusnali).toHaveLength(0);
    expect(s.novi).toHaveLength(1);
    expect(s.novi[0]).toMatchObject({ id: "x", pratenOt: "Сезер", imaImeil: false });
  });
});

describe("Notifier без имейл", () => {
  it("разпознава отказа заради имейла", () => {
    expect(nevalidenImeil('400: {"issues":[{"path":["email"],"message":"Required"}]}')).toBe(true);
    expect(nevalidenImeil('400: {"issues":[{"path":["phone"],"message":"Invalid recipient phone number"}]}')).toBe(false);
    expect(nevalidenImeil("500: oops email")).toBe(false);
  });
});
