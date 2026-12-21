import { describe, it, expect, beforeEach, vi } from "vitest";
import { createFakeSupabase, resetFakeIds, type FakeSupabase } from "./fake-supabase";

const h = vi.hoisted(() => ({ fake: null as unknown as FakeSupabase, tg: [] as unknown[][] }));
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => h.fake }));
vi.mock("@/lib/notifications/telegram", () => ({
  tgNotify: {
    demoViewed: (...a: unknown[]) => {
      h.tg.push(a);
      return Promise.resolve(true);
    },
  },
}));

import { demoKeyRange, demoPageLabel, isDemoPath, isOtziviPath, recordDemoView } from "./demo-views";

const ID = "27b44907-5643-4674-bda0-93ebf7fdacdf";
const MORNING = new Date("2026-10-20T07:00:00Z");

beforeEach(() => {
  resetFakeIds();
  h.tg = [];
  h.fake = createFakeSupabase({ contacts: [{ id: ID, full_name: "Стефан Христов" }, { id: "9f000000-0000-0000-0000-000000000001" }] });
});

const views = () => h.fake.store.contact_activities?.filter((a) => a.activity_type === "demo_view") ?? [];

describe("ключът и страниците", () => {
  it("8 hex знака → граници на uuid-а; друго → нищо", () => {
    expect(demoKeyRange("27B44907")).toEqual({
      lo: "27b44907-0000-0000-0000-000000000000",
      hi: "27b44907-ffff-ffff-ffff-ffffffffffff",
    });
    expect(demoKeyRange("27b4490")).toBeNull();
    expect(demoKeyRange("27b4490g")).toBeNull();
  });

  it("имената на страниците", () => {
    expect(demoPageLabel("/demo")).toBe("голямото демо");
    expect(demoPageLabel("/demo/b2b")).toBe("B2B и фирми");
    expect(demoPageLabel("/demo/hotel")).toBe("Хотел / СПА");
    expect(isDemoPath("/demo/b2b")).toBe(true);
    expect(isDemoPath("/admin")).toBe(false);
    expect(isDemoPath("/demo/../admin")).toBe(false);
  });

  it("персонализираното демо с протоколите (/demo/protokol/<фирма>)", () => {
    expect(isDemoPath("/demo/protokol/tisoft")).toBe(true);
    // 15.12.2026: и подстраниците на личните демота (/demo/barber/grit/obuchenie) — до 3 нива.
    expect(isDemoPath("/demo/protokol/tisoft/x")).toBe(true);
    expect(isDemoPath("/demo/barber/grit/obuchenie")).toBe(true);
    expect(isDemoPath("/demo/a/b/c/d")).toBe(false);
    expect(isDemoPath("/demo/barber/grit/../x")).toBe(false);
    expect(demoPageLabel("/demo/interior/iliyan")).toBe("3D агент за интериора · Илиян Бериша");
    expect(demoPageLabel("/demo/barber/grit/obuchenie")).toBe("GRIT OS + обучение по AI · GRIT Barber Studio · Пловдив");
    expect(demoPageLabel("/demo/protokol/tisoft")).toBe("Протоколи · ТИСОФТ НЕТ");
    expect(demoPageLabel("/demo/protokol")).toBe("Протоколи (пожароизвестяване)");
  });
});

describe("видео отзивите (/otzivi, 11.12.2026)", () => {
  it("пътят и името", () => {
    expect(isDemoPath("/otzivi")).toBe(true);
    expect(isOtziviPath("/otzivi/")).toBe(true);
    expect(isDemoPath("/otzivi/x")).toBe(false);
    expect(isDemoPath("/otzivi-x")).toBe(false);
    expect(demoPageLabel("/otzivi")).toBe("видео отзивите");
  });

  it("отзивите от срещите (15.12.2026): всички, група, един клип — ясна страница в записа", () => {
    expect(isOtziviPath("/otzivi/sreshti")).toBe(true);
    expect(isOtziviPath("/otzivi/sreshti/grupa/terapevt")).toBe(true);
    expect(isOtziviPath("/otzivi/sreshti/krediten-konsultant-00-otziv")).toBe(true);
    expect(isDemoPath("/otzivi/sreshti/a/b/c")).toBe(false);
    expect(demoPageLabel("/otzivi/sreshti")).toBe("отзивите от срещите (всички)");
    expect(demoPageLabel("/otzivi/sreshti/grupa/terapevt")).toBe("отзивите от срещите · група „Холистичен терапевт · клиент“");
    expect(demoPageLabel("/otzivi/sreshti/krediten-konsultant-00-otziv")).toMatch(/^отзив от среща · Кредитен консултант · „.+“$/);
    // Несъществуващ клип или група: не е страница с отзиви, в картона не влиза нищо.
    expect(isOtziviPath("/otzivi/sreshti/proizvolen-tekst")).toBe(false);
    expect(isDemoPath("/otzivi/sreshti/proizvolen-tekst")).toBe(false);
    expect(isDemoPath("/otzivi/sreshti/grupa/nyama-takava")).toBe(false);
    expect(isDemoPath("/otzivi/sreshti/media")).toBe(false);
  });

  it("„👀 Гледа отзивите“ в картона + Telegram; отделен ред от демото за същия ден", async () => {
    const r = await recordDemoView("27b44907", "/otzivi", MORNING);
    expect(r.logged).toBe(true);
    await recordDemoView("27b44907", "/demo", new Date("2026-10-20T08:00:00Z"));
    const again = await recordDemoView("27b44907", "/otzivi", new Date("2026-10-20T09:00:00Z"));
    expect(again.reason).toBe("already_today");
    expect(views()).toHaveLength(2);
    const [o, d] = views() as Array<Record<string, unknown>>;
    expect(o.contact_id).toBe(ID);
    expect(o.title).toBe("👀 Гледа отзивите");
    expect((o.metadata as Record<string, unknown>).kind).toBe("otzivi");
    expect((o.metadata as { pages: string[] }).pages).toEqual(["видео отзивите"]);
    expect(d.title).toBe("👀 Отвори демото от писмото (голямото демо)");
    expect(h.tg).toEqual([
      ["Стефан Христов", "видео отзивите", ID],
      ["Стефан Христов", "голямото демо", ID],
    ]);
  });
});

describe("recordDemoView", () => {
  it("първото влизане за деня → „👀 Отвори демото“ в картона + Telegram", async () => {
    const r = await recordDemoView("27b44907", "/demo", MORNING);
    expect(r.logged).toBe(true);
    expect(views()).toHaveLength(1);
    const v = views()[0] as Record<string, unknown>;
    expect(v.contact_id).toBe(ID);
    expect(v.title).toBe("👀 Отвори демото от писмото (голямото демо)");
    expect((v.metadata as Record<string, unknown>).day).toBe("2026-10-20");
    expect(h.tg).toEqual([["Стефан Христов", "голямото демо", ID]]);
  });

  it("същият ден: нова страница се добавя към същия ред, същата — нищо", async () => {
    await recordDemoView("27b44907", "/demo", MORNING);
    await recordDemoView("27b44907", "/demo/b2b", new Date("2026-10-20T09:00:00Z"));
    const again = await recordDemoView("27b44907", "/demo/b2b", new Date("2026-10-20T10:00:00Z"));
    expect(again.reason).toBe("already_today");
    expect(views()).toHaveLength(1);
    expect((views()[0].metadata as { pages: string[] }).pages).toEqual(["голямото демо", "B2B и фирми"]);
    expect(h.tg).toHaveLength(1);
  });

  it("на следващия ден — нов ред", async () => {
    await recordDemoView("27b44907", "/demo", MORNING);
    await recordDemoView("27b44907", "/demo", new Date("2026-10-21T07:00:00Z"));
    expect(views()).toHaveLength(2);
  });

  it("непознат ключ или два картона с едно начало — нищо не се пише", async () => {
    expect((await recordDemoView("deadbeef", "/demo", MORNING)).reason).toBe("unknown_key");
    h.fake.store.contacts.push({ id: "27b44907-0000-0000-0000-000000000002" });
    expect((await recordDemoView("27b44907", "/demo", MORNING)).reason).toBe("ambiguous");
    expect(views()).toHaveLength(0);
  });
});
