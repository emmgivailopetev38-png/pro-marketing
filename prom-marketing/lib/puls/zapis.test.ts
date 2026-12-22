// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  insertErr: null as null | { code?: string; message: string },
  abon: [] as { id: string; endpoint: string; p256dh: string; auth: string; greshki: number }[],
  nastroiki: null as null | Record<string, unknown>,
  dnevnik: [] as unknown[][],
  send: vi.fn(),
  hvarli: false,
  sashto: [] as { id: string }[],
}));

vi.mock("web-push", () => ({ setVapidDetails: vi.fn(), sendNotification: h.send }));
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => {
    if (h.hvarli) throw new Error("няма база");
    return {
      from: (t: string) => ({
        insert: (red: unknown) => {
          h.dnevnik.push([t, "insert", red]);
          return { select: () => ({ single: async () => (h.insertErr ? { data: null, error: h.insertErr } : { data: { id: "s1" }, error: null }) }) };
        },
        select: () => ({
          in: () => ({ gte: () => ({ limit: async () => ({ data: [], error: null }) }) }),
          contains: () => ({ gte: () => ({ limit: async () => ({ data: h.sashto, error: null }) }) }),
          eq: () => ({ maybeSingle: async () => ({ data: h.nastroiki, error: null }) }),
          is: async () => ({ count: 4, error: null }),
          then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: h.abon, error: null }).then(ok),
        }),
        update: (p: unknown) => ({ eq: async (_: string, id: string) => (h.dnevnik.push([t, "update", id, p]), { error: null }) }),
        delete: () => ({ eq: async (_: string, id: string) => (h.dnevnik.push([t, "delete", id]), { error: null }) }),
      }),
    };
  },
}));

import { zapishiPuls } from "./zapis";

const ab = (id: string) => ({ id, endpoint: `https://push.example/${id}`, p256dh: "p", auth: "a", greshki: 1 });

beforeEach(() => {
  Object.assign(h, { insertErr: null, abon: [ab("u1")], nastroiki: null, dnevnik: [], hvarli: false, sashto: [] });
  h.send.mockReset().mockResolvedValue({});
  process.env.VAPID_PUBLIC_KEY = "pub";
  process.env.VAPID_PRIVATE_KEY = "priv";
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const vazhno = { tema: "pari", vazhnost: "vazhno", zaglavie: "Плащане", dedupe_key: "k" } as const;

describe("zapishiPuls", () => {
  it("същата среща с друг ключ (имейл вместо телефон) не влиза и не известява втори път", async () => {
    h.sashto = [{ id: "staro" }];
    const r = await zapishiPuls({ tema: "sreshta", vazhnost: "vazhno", zaglavie: "Записана среща", dedupe_key: "sreshta:zapisana:ivan@example.com:2026-12-23T12:00", danni: { klyuchove: ["sreshta:zapisana:ivan@example.com:2026-12-23T12:00"] } });
    expect(r).toEqual({ id: null, dublirano: true, prateni: 0 });
    expect(h.dnevnik.some((d) => d[1] === "insert")).toBe(false);
    expect(h.send).not.toHaveBeenCalled();
  });

  it("среща без съвпадение по ключовете се записва", async () => {
    const r = await zapishiPuls({ tema: "sreshta", vazhnost: "vazhno", zaglavie: "Записана среща", dedupe_key: "k1", danni: { klyuchove: ["k1", "k2"] } });
    expect(r).toMatchObject({ id: "s1", dublirano: false });
  });

  it("записва и праща с висока спешност", async () => {
    expect(await zapishiPuls(vazhno)).toEqual({ id: "s1", dublirano: false, prateni: 1 });
    const [, telo, opts] = h.send.mock.calls[0];
    expect(JSON.parse(telo)).toMatchObject({ id: "s1", zaglavie: "💰 Плащане", neprocheteni: 4 });
    expect(opts).toMatchObject({ TTL: 43200, urgency: "high" });
    expect(h.dnevnik).toContainEqual(["puls_abonamenti", "update", "u1", expect.objectContaining({ greshki: 0 })]);
  });

  it("повторено събитие не известява", async () => {
    h.insertErr = { code: "23505", message: "duplicate" };
    expect(await zapishiPuls(vazhno)).toEqual({ id: null, dublirano: true, prateni: 0 });
    expect(h.send).not.toHaveBeenCalled();
  });

  it("мъртвият абонамент се маха, другата грешка се брои, останалите получават", async () => {
    h.abon = [ab("mrtav"), ab("bolen"), ab("zdrav")];
    h.send.mockImplementation(async (s: { endpoint: string }) => {
      if (s.endpoint.endsWith("mrtav")) throw Object.assign(new Error("x"), { statusCode: 410 });
      if (s.endpoint.endsWith("bolen")) throw Object.assign(new Error("x"), { statusCode: 500 });
      return {};
    });
    expect((await zapishiPuls(vazhno)).prateni).toBe(1);
    expect(h.dnevnik).toContainEqual(["puls_abonamenti", "delete", "mrtav"]);
    expect(h.dnevnik).toContainEqual(["puls_abonamenti", "update", "bolen", { greshki: 2 }]);
    // Адресът на абонамента е таен — не влиза в лога.
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("push.example");
  });

  it("изключена тема и „тихо“ влизат в лентата без известие", async () => {
    h.nastroiki = { temi: { pari: false }, tih_ot: 22, tih_do: 8 };
    expect(await zapishiPuls(vazhno)).toEqual({ id: "s1", dublirano: false, prateni: 0 });
    expect((await zapishiPuls({ tema: "sistema", vazhnost: "tiho", zaglavie: "x" })).prateni).toBe(0);
    expect(h.send).not.toHaveBeenCalled();
  });

  it("без ключове записва и мълчи", async () => {
    delete process.env.VAPID_PRIVATE_KEY;
    expect(await zapishiPuls(vazhno)).toEqual({ id: "s1", dublirano: false, prateni: 0 });
  });

  it("никога не хвърля", async () => {
    const nishto = { id: null, dublirano: false, prateni: 0 };
    expect(await zapishiPuls({ ...vazhno, zaglavie: "" })).toEqual(nishto);
    h.insertErr = { message: "няма таблица" };
    expect(await zapishiPuls(vazhno)).toEqual(nishto);
    h.hvarli = true;
    expect(await zapishiPuls(vazhno)).toEqual(nishto);
  });
});
