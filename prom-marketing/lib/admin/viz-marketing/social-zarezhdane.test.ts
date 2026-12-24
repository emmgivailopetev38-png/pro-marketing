import { afterEach, describe, expect, it, vi } from "vitest";

const kesh = vi.hoisted(() => ({ opcii: null as unknown, klyuchove: [] as unknown[][], zapis: new Map<string, unknown>() }));
vi.mock("server-only", () => ({}));
/* Като истинския: пази резултата по аргументите, а при грешка не пази нищо. */
vi.mock("next/cache", () => ({
  unstable_cache: (f: (...a: unknown[]) => Promise<unknown>, _k: string[], opcii: unknown) => {
    kesh.opcii = opcii;
    return async (...a: unknown[]) => {
      kesh.klyuchove.push(a);
      const k = JSON.stringify(a);
      if (!kesh.zapis.has(k)) kesh.zapis.set(k, await f(...a));
      return kesh.zapis.get(k);
    };
  },
}));

import { nasrocheniPostove } from "./social-zarezhdane";

const otgovor = (data: unknown[], next: string | null) => ({ ok: true, json: async () => ({ data, meta: { next } }) });
const PRAZNO = { postove: [], vsichki: true };
afterEach(() => {
  kesh.zapis.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("nasrocheniPostove", () => {
  it("обхожда страниците, само чете и взима само номерата на акаунтите", async () => {
    vi.stubEnv("POSTFORME_API_KEY", "proben");
    const f = vi
      .fn()
      .mockResolvedValueOnce(otgovor([{ status: "scheduled", scheduled_at: "2026-12-25T08:00:00Z", social_accounts: [{ id: "a", access_token: "x" }, "b"] }], "още"))
      .mockResolvedValueOnce(otgovor([{ status: "processed", social_accounts: [] }], null));
    vi.stubGlobal("fetch", f);
    expect(await nasrocheniPostove()).toEqual({ postove: [{ scheduled_at: "2026-12-25T08:00:00Z", social_accounts: ["a", "b"] }], vsichki: true });
    expect(f.mock.calls.map((c) => String(c[0]).split("offset=")[1])).toEqual(["0", "100"]);
    expect(f.mock.calls.every((c) => !c[1].method)).toBe(true);
    /* един и същ срок за всички страници */
    expect(f.mock.calls[0][1].signal).toBe(f.mock.calls[1][1].signal);
    expect(JSON.stringify([...kesh.zapis.values()])).not.toContain("access_token");
  });

  it("най-много 3 страници и тогава казва, че не е всичко", async () => {
    vi.stubEnv("POSTFORME_API_KEY", "proben");
    const f = vi.fn().mockResolvedValue(otgovor([], "още"));
    vi.stubGlobal("fetch", f);
    expect(await nasrocheniPostove()).toEqual({ postove: [], vsichki: false });
    expect(f).toHaveBeenCalledTimes(3);
  });

  it("пази отговора до 5 минути, после чете наново", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-24T10:00:00Z"), toFake: ["Date"] });
    vi.stubEnv("POSTFORME_API_KEY", "proben");
    const f = vi.fn().mockResolvedValue(otgovor([], null));
    vi.stubGlobal("fetch", f);
    await nasrocheniPostove();
    vi.setSystemTime(new Date("2026-12-24T10:04:59Z"));
    expect(await nasrocheniPostove()).toEqual(PRAZNO);
    expect(f).toHaveBeenCalledTimes(1);
    vi.setSystemTime(new Date("2026-12-24T10:05:00Z"));
    await nasrocheniPostove();
    expect(f).toHaveBeenCalledTimes(2);
    expect(kesh.opcii).toEqual({ revalidate: 300 });
  });

  it("без ключ или при грешка връща null, не празен списък, и грешката не остава в кеша", async () => {
    vi.stubEnv("POSTFORME_API_KEY", "");
    expect(await nasrocheniPostove()).toBeNull();
    vi.stubEnv("POSTFORME_API_KEY", "proben");
    const f = vi.fn().mockResolvedValueOnce({ ok: false, status: 500 }).mockRejectedValueOnce(new DOMException("бавно", "TimeoutError")).mockResolvedValue(otgovor([], null));
    vi.stubGlobal("fetch", f);
    expect(await nasrocheniPostove()).toBeNull();
    expect(await nasrocheniPostove()).toBeNull();
    expect(await nasrocheniPostove()).toEqual(PRAZNO);
  });
});
