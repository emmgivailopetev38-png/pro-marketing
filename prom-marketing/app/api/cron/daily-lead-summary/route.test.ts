// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";

/* Само чистенето на въпросите към помощника: върви всяка сутрин и не събаря отчета. */
const h = vi.hoisted(() => ({
  pochisti: vi.fn(),
  imeil: vi.fn(),
  ne: async () => {
    throw new Error("не е за този тест");
  },
}));
vi.mock("@/lib/afiliat/pomoshtnik/zapis", () => ({ pochistiVaprosi: h.pochisti }));
vi.mock("@/lib/email/resend", () => ({ sendEmail: h.imeil }));
vi.mock("@/lib/email/lead-sequence", () => ({ runLeadSequence: h.ne }));
vi.mock("@/lib/email/warm-sequence", () => ({ runWarmSequence: h.ne }));
vi.mock("@/lib/email/warm-steps", () => ({ TRACK_LABEL: {} }));
vi.mock("@/lib/email/nurture-rules", () => ({ AUDIENCE_LABEL: {}, FLOW_LABEL: {} }));
vi.mock("@/lib/crm/consistency", () => ({ runCrmConsistency: h.ne, consistencySummary: () => ({ html: "", text: "" }) }));
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => ({}) }));
vi.mock("@/lib/leads/import", () => ({ syncAllSources: async () => ({ totalNewLeads: 0, mirroredToContacts: 0 }) }));
vi.mock("@/lib/email/daily-crm-report", () => ({ buildDailyCrmReport: async () => ({ subject: "Отчет", html: "", text: "", stats: {} }) }));
vi.mock("@/lib/puls/zapis", () => ({ zapishiPuls: vi.fn() }));
vi.mock("@/lib/team/dashboard", () => ({ loadDashboard: h.ne }));
vi.mock("@/lib/crm/email-replies", () => ({ loadEngagement: h.ne, engagementSummary: vi.fn() }));

import { GET } from "./route";

const vikni = (klyuch = "taina") => GET(new Request("https://promarketing.pw/api/cron/daily-lead-summary", { headers: { authorization: `Bearer ${klyuch}` } }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("CRON_SECRET", "taina");
  h.imeil.mockResolvedValue({ id: "1" });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.unstubAllEnvs());

it("чисти въпросите веднъж, след писмото", async () => {
  expect((await vikni()).status).toBe(200);
  expect(h.pochisti).toHaveBeenCalledTimes(1);
  expect(h.imeil.mock.invocationCallOrder[0]).toBeLessThan(h.pochisti.mock.invocationCallOrder[0]);
});

it("падне ли чистенето, отчетът пак е тръгнал; без ключ нищо не се пипа", async () => {
  h.pochisti.mockRejectedValue(new Error("базата"));
  expect(await (await vikni()).json()).toMatchObject({ ok: true });
  h.pochisti.mockClear();
  expect((await vikni("greshen")).status).toBe(401);
  expect(h.pochisti).not.toHaveBeenCalled();
});
