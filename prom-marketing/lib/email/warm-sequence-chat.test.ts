// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeSupabase, type FakeSupabase } from "@/lib/crm/fake-supabase";
import { CHAT_LIID } from "@/lib/leads/zvani-chovek";

/** Двете поредици върху база в паметта; Resend и клиентите са подменени. */
const h = vi.hoisted(() => ({ prateni: [] as string[] }));
vi.mock("./sequence-send", async (orig) => ({
  ...(await orig<typeof import("./sequence-send")>()),
  pause: async () => {},
  deliverSequenceEmail: async (a: { to: string }) => {
    h.prateni.push(a.to);
    return { id: "r1", error: null, sender: "promarketing" };
  },
}));
vi.mock("./klienti", () => ({ loadClientMap: async () => new Map() }));

import { runLeadSequence } from "./lead-sequence";
import { runWarmSequence } from "./warm-sequence";

const DEN = 86_400_000;
/** Четвъртък, 09:00 в София: събота и неделя кръгът мълчи. */
const SEGA = Date.UTC(2026, 11, 24, 7, 0, 0);
const predi = (dni: number) => new Date(SEGA - dni * DEN).toISOString();
let db: FakeSupabase;
const baza = () => db as unknown as Parameters<typeof runWarmSequence>[0];

const kontakt = (id: string, dni: number, over: Record<string, unknown> = {}) => ({
  id, source: "website_form", full_name: "Иван Петров", email: `${id}@firma.bg`, phone: "0888123456", stage: "lead", followup_status: null,
  source_ref: null, created_at: predi(dni), updated_at: predi(dni), last_heard_from_at: null, company: null, business: null, ...over,
});
const deynost = (contact_id: string, activity_type: string, dni: number, metadata: Record<string, unknown>) => ({
  id: `${activity_type}-${contact_id}-${dni}`, contact_id, activity_type, created_at: predi(dni), occurred_at: predi(dni), metadata,
});
const CHAT = `${CHAT_LIID} · остави телефон · / · Попита: "Колко струва?"`;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: SEGA });
  vi.stubEnv("LEAD_SEQUENCE_ENABLED", "");
  vi.stubEnv("WARM_SEQUENCE_ENABLED", "");
  vi.stubEnv("WARM_SEQUENCE_TEST_TO", "");
  vi.stubEnv("NURTURE_V2", "");
  h.prateni = [];
  db = createFakeSupabase();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("човек, оставил телефон в чата, не влиза и в топлия кръг", () => {
  it.each([
    [1, ""], [10, ""], [20, ""], [21, ""], [22, ""], [30, ""], [21, "on"], [30, "on"], [60, "on"],
  ])("ден %i, NURTURE_V2=„%s“ → нито едно писмо от двете поредици", async (dni, v2) => {
    vi.stubEnv("NURTURE_V2", v2);
    db.store.contacts = [kontakt("chat", dni)];
    db.store.contact_activities = [deynost("chat", "website_form", dni, { message: CHAT })];
    await runLeadSequence(baza());
    const topal = await runWarmSequence(baza());
    expect(h.prateni).toEqual([]);
    expect(topal).toMatchObject({ checked: 1, sent: 0, skipped: { chat_liid: 1 } });
  });

  it("обикновената форма от сайта и лийдът от Meta, писал после в чата, продължават да го получават", async () => {
    db.store.contacts = [kontakt("chat", 22), kontakt("sait", 22), kontakt("reklama", 22, { source: "meta_lead" })];
    db.store.contact_activities = [
      deynost("chat", "website_form", 22, { message: CHAT }),
      deynost("sait", "website_form", 22, { message: "Искам оферта" }),
      deynost("reklama", "website_form", 22, { message: CHAT }),
    ];
    const r = await runWarmSequence(baza());
    expect([...h.prateni].sort()).toEqual(["reklama@firma.bg", "sait@firma.bg"]);
    expect(r).toMatchObject({ checked: 3, sent: 2, skipped: { chat_liid: 1 } });
  });

  it("попълнил е реклама след чата → получава го, макар картонът да е от сайта", async () => {
    db.store.contacts = [kontakt("chat", 23)];
    db.store.contact_activities = [deynost("chat", "website_form", 23, { message: CHAT }), deynost("chat", "meta_lead", 22, { meta_lead_id: "1" })];
    const r = await runWarmSequence(baza());
    expect(r.skipped).toEqual({});
    expect(h.prateni).toEqual(["chat@firma.bg"]);
  });

  it("говорили сме с него → топлият кръг остава както преди", async () => {
    db.store.contacts = [kontakt("chat", 22)];
    db.store.contact_activities = [
      deynost("chat", "website_form", 22, { message: CHAT }),
      deynost("chat", "call", 15, { outcome: "talked" }),
    ];
    const r = await runWarmSequence(baza());
    expect(r.skipped).toEqual({});
    expect(h.prateni).toEqual(["chat@firma.bg"]);
  });
});
