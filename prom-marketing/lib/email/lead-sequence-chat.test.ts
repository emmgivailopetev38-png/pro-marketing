// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeSupabase, type FakeSupabase } from "@/lib/crm/fake-supabase";
import { CHAT_LIID, BOOKING_BEZ_CHASOVE, IZHOD_LIID } from "@/lib/leads/zvani-chovek";

/** Студената поредица върху база в паметта; Resend и клиентите са подменени. */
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

const predi = (dni: number) => new Date(Date.now() - dni * 86_400_000).toISOString();
let db: FakeSupabase;
const pusni = () => runLeadSequence(db as unknown as Parameters<typeof runLeadSequence>[0]);

const kontakt = (id: string, source = "website_form") => ({
  id, source, full_name: "Иван Петров", email: `${id}@firma.bg`, phone: "0888123456", stage: "lead",
  source_ref: null, created_at: predi(1), last_heard_from_at: null, company: null, business: null,
});
const forma = (contact_id: string, message: string | null, dni = 1) => ({
  id: `f-${contact_id}-${dni}`, contact_id, activity_type: "website_form", created_at: predi(dni), occurred_at: predi(dni), metadata: { message },
});
const CHAT = `${CHAT_LIID} · остави телефон · / · Попита: "Колко струва?"`;

beforeEach(() => {
  // NURTURE_V2 и спирачката да не идват от средата
  vi.stubEnv("LEAD_SEQUENCE_ENABLED", "");
  vi.stubEnv("NURTURE_V2", "");
  h.prateni = [];
  db = createFakeSupabase();
});
afterEach(() => vi.unstubAllEnvs());

describe("човек, оставил телефон в чата, не влиза в поредицата", () => {
  it("чатът се прескача, обикновената форма от сайта получава първото писмо", async () => {
    db.store.contacts = [kontakt("chat"), kontakt("sait")];
    db.store.contact_activities = [forma("chat", CHAT), forma("sait", "Искам оферта")];
    const r = await pusni();
    expect(h.prateni).toEqual(["sait@firma.bg"]);
    expect(r).toMatchObject({ checked: 2, sent: 1, skippedBy: { chat_liid: 1 } });
    expect(db.store.contact_activities.filter((a) => a.activity_type === "email_sent").map((a) => a.contact_id)).toEqual(["sait"]);
  });

  it.each(["meta_lead", "voice_web"])("лийд от %s, писал после в чата, НЕ се прескача", async (source) => {
    db.store.contacts = [kontakt("reklama", source)];
    db.store.contact_activities = [forma("reklama", CHAT)];
    expect((await pusni()).skippedBy).toEqual({});
    expect(h.prateni).toEqual(["reklama@firma.bg"]);
  });

  it.each([
    ["exit-intent", `${IZHOD_LIID} · /ceni`],
    ["/booking без часове", BOOKING_BEZ_CHASOVE],
    ["въпрос, който споменава чата", `Питах в „${CHAT_LIID}“ и чакам`],
    ["форма без съобщение", null],
  ])("%s продължава да получава поредицата", async (_, message) => {
    db.store.contacts = [kontakt("k")];
    db.store.contact_activities = [forma("k", message)];
    await pusni();
    expect(h.prateni).toEqual(["k@firma.bg"]);
  });

  it("важи последната форма, независимо от реда в базата", async () => {
    db.store.contacts = [kontakt("a"), kontakt("b"), kontakt("c")];
    db.store.contact_activities = [
      forma("a", CHAT, 0.5), forma("a", "Искам оферта", 3), // последно: чатът
      forma("b", "Искам оферта", 0.5), forma("b", CHAT, 3), // последно: формата
      forma("c", CHAT, 10), forma("c", "Искам оферта", 2), // същото, но по id чатът е първи
    ];
    await pusni();
    expect(h.prateni).toEqual(["b@firma.bg", "c@firma.bg"]);
  });

  it.each([
    ["реклама след чата → получава поредицата", 1, ["chat@firma.bg"]],
    ["чат след рекламата → не я получава", 3, []],
  ])("%s", async (_, reklamaPredi, ochakvani) => {
    db.store.contacts = [kontakt("chat")];
    db.store.contact_activities = [
      forma("chat", CHAT, 2),
      { ...forma("chat", null, reklamaPredi), id: "m1", activity_type: "meta_lead", metadata: { meta_lead_id: "1", form_name: "AI автоматизации" } },
    ];
    await pusni();
    expect(h.prateni).toEqual(ochakvani);
  });

  it("формите не се четат → днес не тръгва нищо, вместо писмо до човек от чата", async () => {
    db.store.contacts = [kontakt("chat")];
    db.store.contact_activities = [forma("chat", CHAT)];
    const from = db.from.bind(db);
    db.from = (t) => {
      const q = from(t);
      const vhod = q.in.bind(q);
      q.in = (kol, v) => {
        if (kol === "activity_type" && v.includes("website_form")) {
          q.then = ((ok: (x: unknown) => unknown) => Promise.resolve({ data: null, error: { message: "прекъсна" } }).then(ok)) as typeof q.then;
        }
        return vhod(kol, v);
      };
      return q;
    };
    await expect(pusni()).rejects.toThrow("формите от сайта");
    expect(h.prateni).toEqual([]);
  });
});
