// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import { IVAILO_PAGE_ID } from "@/lib/meta/pages";

const h = vi.hoisted(() => ({ sabitia: [] as Array<Record<string, unknown>>, token: vi.fn(async (_s: string) => ({ ok: false as const, error: "тест" })) }));
vi.mock("@/lib/crm/repository", () => ({
  recordAutomationEvent: async (e: Record<string, unknown>) => (h.sabitia.push(e), { id: "1", created: true }),
}));
vi.mock("@/lib/meta/page-token", () => ({ META_PAGE_ID: "106080979260944", getPageAccessToken: h.token }));
vi.mock("@/lib/supabase/service", () => {
  const q = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: null }) };
  return { createServiceClient: () => ({ from: () => q }) };
});

import { POST } from "./route";

const PARTNYOR = "555000111222333";
function lead(pageId: string | undefined) {
  const raw = JSON.stringify({ object: "page", entry: [{ id: pageId, changes: [{ field: "leadgen", value: { leadgen_id: "9001", form_id: "77" } }] }] });
  const sig = createHmac("sha256", "app-secret").update(raw, "utf8").digest("hex");
  return new Request("https://promarketing.pw/api/webhooks/meta-leads", { method: "POST", body: raw, headers: { "x-hub-signature-256": `sha256=${sig}` } });
}
const otgovori = async (r: Response) => ((await r.json()) as { results: Array<Record<string, unknown>> }).results;

describe("webhooks/meta-leads: чия е страницата", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    h.sabitia.length = 0;
    h.token.mockClear();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("META_APP_SECRET", "app-secret");
    vi.stubEnv("META_PAGE_ACCESS_TOKEN", "sistemen");
    vi.stubEnv("PARTNYOR_TOKEN", "t");
    vi.stubEnv("META_PARTNER_FORWARD", JSON.stringify({ [PARTNYOR]: { url: "https://partner.example/api/leads", token_env: "PARTNYOR_TOKEN", label: "Партньор" } }));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("непозната → не се чете, остава само ред в дневника", async () => {
    const r = await otgovori(await POST(lead("999888777666")));
    expect(r).toEqual([{ ok: true, leadgen_id: "9001", skipped: "unknown_page" }]);
    expect(h.token).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(h.sabitia).toHaveLength(1);
    expect(h.sabitia[0]).toMatchObject({ event_type: "meta_nepoznata_stranica", status: "skipped", detail: { leadgen_id: "9001", page_id: "999888777666" } });
  });

  it("наша и липсваща страница → по стария път", async () => {
    await POST(lead(IVAILO_PAGE_ID));
    expect(h.token).toHaveBeenLastCalledWith(IVAILO_PAGE_ID);
    await POST(lead(undefined));
    expect(h.token).toHaveBeenLastCalledWith("106080979260944");
    expect(h.token).toHaveBeenCalledTimes(2);
    expect(h.sabitia).toEqual([]);
  });

  it("партньорска → препраща се цялата, в дневника няма име и телефон", async () => {
    const poleta = [{ name: "full_name", values: ["Мария Тестова"] }, { name: "phone_number", values: ["+359888123456"] }];
    fetchMock.mockImplementation(async (url: string) => {
      if (url.startsWith("https://partner.example")) return Response.json({ ok: true, contact_id: "p-1", deal_id: "d-1" });
      if (url.includes("fields=access_token")) return Response.json({ access_token: "stranica" });
      return Response.json({ id: "9001", created_time: "2026-12-01T10:00:00+0000", field_data: poleta });
    });
    await POST(lead(PARTNYOR));
    const kamPartnyora = fetchMock.mock.calls.find(([u]) => String(u).startsWith("https://partner.example"));
    expect(JSON.parse(kamPartnyora![1].body)).toMatchObject({ full_name: "Мария Тестова", phone: "+359888123456" });
    expect(h.sabitia).toHaveLength(1);
    expect(h.sabitia[0]).toMatchObject({ status: "success", detail: { leadgen_id: "9001", partner_contact_id: "p-1" } });
    expect(JSON.stringify(h.sabitia)).not.toMatch(/Тестова|888123456|full_name/);
  });

  it("неуспешно препращане → също без име", async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url.startsWith("https://partner.example")) return Response.json({ ok: false, error: "down" }, { status: 500 });
      if (url.includes("fields=access_token")) return Response.json({ access_token: "stranica" });
      return Response.json({ id: "9001", field_data: [{ name: "full_name", values: ["Мария Тестова"] }, { name: "phone_number", values: ["+359888123456"] }] });
    });
    await POST(lead(PARTNYOR));
    expect(h.sabitia[0]).toMatchObject({ status: "failed" });
    expect(JSON.stringify(h.sabitia)).not.toMatch(/Тестова|888123456/);
  });
});
