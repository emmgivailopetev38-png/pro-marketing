import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const findMemberForLogin = vi.hoisted(() => vi.fn());
vi.mock("@/lib/team/repository", () => ({ findMemberForLogin, touchLogin: vi.fn(async () => {}) }));
vi.mock("@/lib/team/password", () => ({ verifyPassword: (p: string) => p === "vyarna" }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "10.9.9.9" }),
  cookies: async () => ({ set: vi.fn() }),
}));

import { POST as admin } from "@/app/api/admin/auth/route";
import { POST as ekip } from "@/app/api/ekip/auth/route";
import { unlockShare } from "@/app/razgovorat/[token]/actions";
import { codeFingerprint, createShareToken } from "@/lib/share/link";
import { VHOD_MAX, VHOD_MAX_IP, VHOD_MNOGO } from "./vhod-limit";

const zayavka = (ip: string, body: object) =>
  new Request("https://promarketing.pw/x", { method: "POST", headers: { "x-forwarded-for": ip }, body: JSON.stringify(body) });

/** Пуска заявката и превърта забавянето от 500 ms. */
async function pusni<T>(p: Promise<T>): Promise<T> {
  await vi.advanceTimersByTimeAsync(600);
  return p;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("ADMIN_PASSWORD", "vyarna");
  vi.stubEnv("ADMIN_SESSION_SECRET", "s".repeat(40));
  vi.stubEnv("SHARE_LINK_SECRET", "s".repeat(40));
  findMemberForLogin.mockResolvedValue({ id: "11111111-2222-3333-4444-555555555555", full_name: "Т", role: "sales", password_hash: "h" });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("/api/admin/auth", () => {
  const opit = (ip: string, password: string) => pusni(admin(zayavka(ip, { password })));

  it("след 8 грешни пароли: 429 на български, дори с вярна; друг адрес влиза; след 15 минути пак може", async () => {
    for (let i = 0; i < VHOD_MAX; i++) expect((await opit("10.0.0.1", "greshna")).status).toBe(401);
    const r = await opit("10.0.0.1", "vyarna");
    expect(r.status).toBe(429);
    expect(await r.json()).toEqual({ error: VHOD_MNOGO });
    expect(r.headers.get("set-cookie")).toBeNull();
    expect((await opit("10.0.0.2", "vyarna")).status).toBe(200);
    vi.advanceTimersByTime(15 * 60_000);
    expect((await opit("10.0.0.1", "vyarna")).status).toBe(200);
  });

  it("паралелните опити също се броят", async () => {
    const vsichki = Array.from({ length: 20 }, () => admin(zayavka("10.0.0.3", { password: "greshna" })));
    const kodove = (await pusni(Promise.all(vsichki))).map((r) => r.status);
    expect(kodove.filter((k) => k === 401)).toHaveLength(VHOD_MAX);
  });

  it("верният вход е както преди (бисквитка) и нулира брояча", async () => {
    for (let i = 0; i < 50; i++) {
      const r = await opit("10.0.0.4", "vyarna");
      expect(r.status).toBe(200);
      expect(r.headers.get("set-cookie")).toContain("pm_admin=");
    }
  });
});

describe("/api/ekip/auth", () => {
  const opit = (ip: string, email: string, password: string) => pusni(ekip(zayavka(ip, { email, password })));

  it("спира акаунта от този адрес, колегата зад същия адрес влиза", async () => {
    for (let i = 0; i < VHOD_MAX; i++) expect((await opit("10.1.0.1", "a@x.bg", "greshna")).status).toBe(401);
    expect((await opit("10.1.0.1", "A@x.bg ", "vyarna")).status).toBe(429);
    expect((await opit("10.1.0.1", "b@x.bg", "vyarna")).status).toBe(200);
  });

  it("една парола по много имейли от един адрес също спира", async () => {
    for (let i = 0; i < VHOD_MAX_IP; i++) expect((await opit("10.1.0.2", `u${i}@x.bg`, "greshna")).status).toBe(401);
    expect((await opit("10.1.0.2", "nov@x.bg", "greshna")).status).toBe(429);
  });
});

it("/razgovorat: след 8 грешни кода връща ясно съобщение", async () => {
  const token = createShareToken({ n: "Т", s: "skript", e: 0, p: codeFingerprint("1234") });
  expect(await pusni(unlockShare(token, "1234"))).toEqual({ ok: true });
  for (let i = 0; i < VHOD_MAX; i++) expect(await pusni(unlockShare(token, "0000"))).toEqual({ ok: false });
  expect(await pusni(unlockShare(token, "1234"))).toEqual({ ok: false, greshka: VHOD_MNOGO });
});
