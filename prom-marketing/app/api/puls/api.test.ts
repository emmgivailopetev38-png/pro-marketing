// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ vlyazal: true, calls: [] as unknown[][], zapishi: vi.fn(), push: vi.fn(), spisak: vi.fn() }));
vi.mock("@/lib/admin/require-admin", () => ({
  requireAdmin: async () => {
    if (!h.vlyazal) throw new Error("Unauthorized");
    return "Ивайло";
  },
}));
vi.mock("@/lib/puls/zapis", () => ({ zapishiPuls: h.zapishi }));
vi.mock("@/lib/puls/push", () => ({ pratiPush: h.push }));
vi.mock("@/lib/puls/chetene", () => ({
  spisakPuls: h.spisak,
  pulsNastroiki: async () => ({ temi: {}, tih_ot: 22, tih_do: 8 }),
  pulsUstroistva: async () => [],
}));
vi.mock("@/lib/puls/baza", async (orig) => ({ ...(await orig<typeof import("@/lib/puls/baza")>()), broiNeprocheteni: async () => 2 }));
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({
    from: (t: string) => {
      const q: Record<string, unknown> = {};
      for (const m of ["upsert", "update", "delete", "eq", "is"]) q[m] = (...a: unknown[]) => (h.calls.push([t, m, ...a]), q);
      q.then = (ok: (v: unknown) => unknown) => Promise.resolve({ error: null }).then(ok);
      return q;
    },
  }),
}));

import * as lenta from "./lenta/route";
import * as procheteno from "./procheteno/route";
import * as abonament from "./abonament/route";
import * as nastroiki from "./nastroiki/route";
import * as test from "./test/route";
import * as sabitie from "./sabitie/route";

const zayavka = (telo?: unknown, headers: Record<string, string> = {}, method = "POST") =>
  new Request("https://promarketing.pw/api/puls/x", { method, headers, body: telo === undefined ? undefined : typeof telo === "string" ? telo : JSON.stringify(telo) });
const get = (q = "") => new Request(`https://promarketing.pw/api/puls/lenta${q}`);
const UID = "6f1a2b3c-4d5e-4f60-8a71-9b8c7d6e5f40";
const AB = { endpoint: "https://web.push.apple.com/abc", keys: { p256dh: "p", auth: "a" } };

beforeEach(() => {
  h.vlyazal = true;
  h.calls = [];
  h.zapishi.mockReset().mockResolvedValue({ id: "s1", dublirano: false, prateni: 1 });
  h.push.mockReset().mockResolvedValue(3);
  h.spisak.mockReset().mockResolvedValue([]);
  process.env.HERMES_API_TOKEN = "proben-token";
});

describe("API на Пулс", () => {
  it("без вход всичко на собственика е 401 и нищо не се пипа", async () => {
    h.vlyazal = false;
    const o = await Promise.all([
      lenta.GET(get()),
      procheteno.POST(zayavka({})),
      abonament.POST(zayavka(AB)),
      abonament.DELETE(zayavka({ id: UID }, {}, "DELETE")),
      nastroiki.GET(),
      nastroiki.POST(zayavka({ temi: {}, tih_ot: 1, tih_do: 2 })),
      test.POST(),
    ]);
    expect(o.map((r) => r.status)).toEqual([401, 401, 401, 401, 401, 401, 401]);
    expect(h.calls).toEqual([]);
    expect(h.push).not.toHaveBeenCalled();
  });

  it("lenta: филтърът стига до четенето, боклукът е 400", async () => {
    const r = await lenta.GET(get("?tema=pari&limit=10&predi=2026-12-22T10:00:00Z"));
    expect(await r.json()).toEqual({ sabitia: [], neprocheteni: 2 });
    expect(h.spisak).toHaveBeenCalledWith({ tema: "pari", predi: "2026-12-22T10:00:00Z", limit: 10 });
    for (const q of ["?tema=x", "?predi=vchera", "?limit=abc"]) expect((await lenta.GET(get(q))).status).toBe(400);
  });

  it("procheteno: едно, всички, а счупеното id НЕ значи всички", async () => {
    expect(await (await procheteno.POST(zayavka({ id: UID }))).json()).toEqual({ ok: true, neprocheteni: 2 });
    expect(h.calls).toContainEqual(["puls_sabitia", "eq", "id", UID]);
    h.calls = [];
    expect((await procheteno.POST(zayavka())).status).toBe(200);
    expect(h.calls.some((c) => c[1] === "eq")).toBe(false);
    h.calls = [];
    expect((await procheteno.POST(zayavka({ id: "x" }))).status).toBe(400);
    expect((await procheteno.POST(zayavka("{счупено"))).status).toBe(400);
    expect(h.calls).toEqual([]);
  });

  it("abonament: записва с името на устройството, маха по endpoint или id", async () => {
    expect((await abonament.POST(zayavka(AB, { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1)" }))).status).toBe(200);
    expect(h.calls[0]).toMatchObject(["puls_abonamenti", "upsert", { endpoint: AB.endpoint, p256dh: "p", auth: "a", ustroistvo: "iPhone" }, { onConflict: "endpoint" }]);
    expect((await abonament.POST(zayavka({ ...AB, endpoint: "http://x.com" }))).status).toBe(400);
    expect((await abonament.DELETE(zayavka({ endpoint: AB.endpoint }, {}, "DELETE"))).status).toBe(200);
    h.calls = [];
    expect((await abonament.DELETE(zayavka({}, {}, "DELETE"))).status).toBe(400);
    expect(h.calls).toEqual([]);
  });

  it("nastroiki: чете, записва само познатите теми, отказва час 24", async () => {
    expect(await (await nastroiki.GET()).json()).toMatchObject({ nastroiki: { tih_ot: 22 }, ustroistva: [] });
    await nastroiki.POST(zayavka({ temi: { pari: false, chuzhda: true }, tih_ot: 23, tih_do: 7 }));
    expect(h.calls[0][2]).toMatchObject({ id: 1, temi: { pari: false }, tih_ot: 23, tih_do: 7 });
    expect((await nastroiki.POST(zayavka({ temi: {}, tih_ot: 24, tih_do: 7 }))).status).toBe(400);
  });

  it("test: пробно известие без запис в лентата", async () => {
    expect(await (await test.POST()).json()).toEqual({ ok: true, prateni: 3 });
    expect(h.push.mock.calls[0][0].zaglavie).toBe("✅ Известията работят");
    expect(h.zapishi).not.toHaveBeenCalled();
  });

  it("sabitie: само с токена; бисквитката на собственика не стига", async () => {
    const s = { tema: "seo", zaglavie: "Нова позиция" };
    const t = { authorization: "Bearer proben-token" };
    expect((await sabitie.POST(zayavka(s))).status).toBe(403);
    expect((await sabitie.POST(zayavka({ tema: "seo" }, t))).status).toBe(400);
    expect(await (await sabitie.POST(zayavka(s, t))).json()).toEqual({ ok: true, id: "s1", dublirano: false, prateni: 1 });
    h.zapishi.mockResolvedValue({ id: null, dublirano: true, prateni: 0 });
    expect((await sabitie.POST(zayavka(s, t))).status).toBe(200);
    h.zapishi.mockResolvedValue({ id: null, dublirano: false, prateni: 0 });
    expect((await sabitie.POST(zayavka(s, t))).status).toBe(500);
  });
});
