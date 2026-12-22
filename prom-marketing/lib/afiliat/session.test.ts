import { beforeEach, describe, expect, it } from "vitest";
import { readSession, issueMemberSession, issueSession } from "@/lib/admin/session";
import { AFILIAT_MAX_AGE, izdaiToken, podpisatVazhi, razcheti } from "./session";

const ID = "11111111-2222-4333-8444-555555555555";
beforeEach(() => {
  process.env.ADMIN_SESSION_SECRET = "x".repeat(40);
});

describe("сесията на афилиейта", () => {
  it("важи със същата парола и пада при смяна", () => {
    const t = razcheti(izdaiToken(ID, "h1"))!;
    expect(t.id).toBe(ID);
    expect(podpisatVazhi(t, "h1")).toBe(true);
    expect(podpisatVazhi(t, "h2")).toBe(false);
    expect(podpisatVazhi({ ...t, id: ID.replace("1", "2") }, "h1")).toBe(false);
  });
  it("не важи за админа и екипа, нито обратното", () => {
    expect(readSession(izdaiToken(ID, "h1"))).toBeNull();
    expect(razcheti(issueMemberSession(ID))).toBeNull();
    expect(razcheti(issueSession())).toBeNull();
  });
  it("изтича след 60 дни", () => {
    const t = izdaiToken(ID, "h", Date.now() - (AFILIAT_MAX_AGE + 5) * 1000);
    expect(razcheti(t)).toBeNull();
  });
});
