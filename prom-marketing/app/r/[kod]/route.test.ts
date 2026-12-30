// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const h = vi.hoisted(() => ({ cel: "/", after: vi.fn() }));
vi.mock("@/lib/afiliat/baza", () => ({
  CEL_PREZENTACIA: "/prezentacia",
  ePrezentacia: (c: string) => c === "/prezentacia" || c === "/booking",
  linkPoKod: async () => ({ link: { id: "1", kod: "abc", cel: h.cel }, afiliat: {} }),
}));
vi.mock("@/lib/afiliat/zakachi", () => ({ REF_COOKIE: "pm_ref", REF_MAX_AGE: 60 }));
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => ({}) }));
vi.mock("next/server", async (o) => ({ ...(await o<typeof import("next/server")>()), after: h.after }));

const { GET } = await import("./route");

describe("/r/<код>", () => {
  it("поканата за екипа води към регистрацията с кода и не слага бисквитка", async () => {
    h.cel = "/afiliat/registracia";
    const r = await GET(new NextRequest("https://promarketing.pw/r/abc", { headers: { "user-agent": "Mozilla/5.0 (iPhone)" } }), { params: Promise.resolve({ kod: "abc" }) });
    expect(r.status).toBe(302);
    expect(new URL(r.headers.get("location")!).pathname + new URL(r.headers.get("location")!).search).toBe("/afiliat/registracia?ot=abc");
    expect(r.cookies.get("pm_ref")).toBeUndefined();
    expect(h.after).toHaveBeenCalled();
  });

  it.each([
    ["/booking", "/prezentacia"],
    ["/prezentacia", "/prezentacia"],
    ["/chas", "/chas"],
    ["/otzivi", "/otzivi"],
    ["/nyama-takava", "/"],
  ])("%s води към %s и слага бисквитката", async (cel, kam) => {
    h.cel = cel;
    const r = await GET(new NextRequest("https://promarketing.pw/r/abc", { headers: { "user-agent": "Mozilla/5.0 (iPhone)" } }), { params: Promise.resolve({ kod: "abc" }) });
    expect(new URL(r.headers.get("location")!).pathname).toBe(kam);
    expect(r.cookies.get("pm_ref")?.value).toBe("abc");
  });
});
