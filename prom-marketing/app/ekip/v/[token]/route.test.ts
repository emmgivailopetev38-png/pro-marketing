import { beforeEach, describe, expect, it, vi } from "vitest";

const find = vi.fn();
const touch = vi.fn(async (id: string) => void id);
vi.mock("@/lib/team/lichen-link", () => ({ findMemberByLoginToken: (t: string) => find(t) }));
vi.mock("@/lib/team/repository", () => ({ touchLogin: (id: string) => touch(id) }));

import { GET } from "./route";
import { ADMIN_COOKIE, readSession } from "@/lib/admin/session";

const TOKEN = "A".repeat(43);
const ID = "11111111-2222-3333-4444-555555555555";
const call = (t = TOKEN) => GET(new Request(`https://promarketing.pw/ekip/v/${t}`), { params: Promise.resolve({ token: t }) });
const utre = () => new Date(Date.now() + 86_400_000).toISOString();

describe("/ekip/v/[token]", () => {
  beforeEach(() => {
    process.env.ADMIN_SESSION_SECRET = "s".repeat(40);
    find.mockReset();
    touch.mockClear();
  });

  it("верен линк → същата сесия като входа и към /ekip/napomnyaniya", async () => {
    find.mockResolvedValue({ id: ID, role: "napomnyane", active: true, login_token_expires_at: utre() });
    const res = await call();
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("https://promarketing.pw/ekip/napomnyaniya");
    const cookie = res.cookies.get(ADMIN_COOKIE);
    expect(cookie?.httpOnly).toBe(true);
    expect(readSession(cookie?.value)).toMatchObject({ kind: "member", memberId: ID });
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(res.headers.get("x-robots-tag")).toContain("noindex");
    expect(touch).toHaveBeenCalledWith(ID);
  });

  it("грешен токен → спокойна страница, без бисквитка", async () => {
    find.mockResolvedValue(null);
    const res = await call();
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("Линкът не е активен.");
    expect(res.cookies.get(ADMIN_COOKIE)).toBeUndefined();
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
  });

  it("изтекъл линк → отказ", async () => {
    find.mockResolvedValue({ id: ID, role: "napomnyane", active: true, login_token_expires_at: "2020-01-01T00:00:00Z" });
    const res = await call();
    expect(res.status).toBe(404);
    expect(res.cookies.get(ADMIN_COOKIE)).toBeUndefined();
  });

  it("друга роля с верен токен → отказ", async () => {
    find.mockResolvedValue({ id: ID, role: "manager", active: true, login_token_expires_at: utre() });
    const res = await call();
    expect(res.status).toBe(404);
    expect(res.cookies.get(ADMIN_COOKIE)).toBeUndefined();
    expect(touch).not.toHaveBeenCalled();
  });

  it("грешка в базата → отказ, не 500", async () => {
    find.mockRejectedValue(new Error("db"));
    expect((await call()).status).toBe(404);
  });
});
