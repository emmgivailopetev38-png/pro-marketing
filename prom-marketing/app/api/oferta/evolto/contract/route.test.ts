// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { Readable } from "node:stream";

const actor = vi.hoisted(() => vi.fn());
vi.mock("@/lib/team/session", () => ({ getTeamActor: actor }));
vi.mock("@/lib/pdf/evolto-contract-document", () => ({ EvoltoContractDocument: () => null }));
vi.mock("@react-pdf/renderer", () => ({ renderToStream: async () => Readable.from([Buffer.from("%PDF")]) }));

import { GET } from "./route";

describe("договорът е само след вход", () => {
  it("без вход → 401", async () => {
    actor.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
  });
  it("с вход → PDF", async () => {
    actor.mockResolvedValue({ kind: "owner" });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
  });
});
