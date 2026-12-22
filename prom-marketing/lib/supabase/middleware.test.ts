// @vitest-environment node
import { beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { ADMIN_COOKIE, issueMemberSession, issueSession } from "@/lib/admin/session";
import { updateSession } from "./middleware";

const MEMBER = "6f1a2b3c-4d5e-4f60-8a71-9b8c7d6e5f40";

beforeAll(() => {
  process.env.ADMIN_SESSION_SECRET = "test-taen-klyuch-za-sesiite-pone-32-znaka-dulug";
});

async function kade(path: string, token?: string): Promise<string> {
  const headers = new Headers(token ? { cookie: `${ADMIN_COOKIE}=${token}` } : {});
  const r = await updateSession(new NextRequest(`https://promarketing.pw${path}`, { headers }));
  const l = r.headers.get("location");
  if (!l) return "минава";
  const u = new URL(l);
  return u.pathname + u.search;
}

describe("достъпът до /puls", () => {
  it("собственикът влиза", async () => {
    expect(await kade("/puls", issueSession())).toBe("минава");
    expect(await kade("/puls/nastroiki", issueSession())).toBe("минава");
  });
  it("без сесия → входът, с връщане на същото място", async () => {
    expect(await kade("/puls")).toBe("/admin/login?next=%2Fpuls");
    expect(await kade("/puls?s=abc")).toBe("/admin/login?next=%2Fpuls%3Fs%3Dabc");
    expect(await kade("/puls", "123.bоklук".replace(/[^\x20-\x7e]/g, "x"))).toBe("/admin/login?next=%2Fpuls");
  });
  it("човек от екипа → неговата зона", async () => {
    expect(await kade("/puls", issueMemberSession(MEMBER))).toBe("/ekip");
  });
  it("демото, манифестът и работникът са отворени", async () => {
    for (const p of ["/puls/demo", "/puls/demo/nastroiki", "/puls/manifest.webmanifest", "/puls-sw.js"]) {
      expect(await kade(p)).toBe("минава");
    }
  });
  it("подобен адрес до демото не се промъква", async () => {
    expect(await kade("/puls/demoto")).toBe("/admin/login?next=%2Fpuls%2Fdemoto");
  });
});

describe("старите зони не са пипнати", () => {
  it("/admin и /ekip", async () => {
    expect(await kade("/admin")).toBe("/admin/login?next=%2Fadmin");
    expect(await kade("/admin", issueMemberSession(MEMBER))).toBe("/ekip");
    expect(await kade("/admin", issueSession())).toBe("минава");
    expect(await kade("/ekip")).toBe("/ekip/login?next=%2Fekip");
    expect(await kade("/admin/login")).toBe("минава");
    expect(await kade("/")).toBe("минава");
  });
});
