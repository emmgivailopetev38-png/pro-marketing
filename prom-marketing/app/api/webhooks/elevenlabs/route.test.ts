// @vitest-environment node
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";

const upsert = vi.hoisted(() => vi.fn(async (_red: unknown) => ({ contact_id: "k1", activity_id: null, error: null })));
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: () => {} }));
vi.mock("@/lib/contacts/repository", () => ({ upsertContactAndLog: upsert }));
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => ({}) }));
vi.mock("@/lib/email/resend", () => ({ sendEmail: vi.fn() }));
vi.mock("@/lib/notifications/telegram", () => ({ sendTelegram: vi.fn() }));
vi.mock("@/lib/voice/quota", () => ({ closeVoiceSession: vi.fn(async () => null) }));
vi.mock("@/lib/trening/postcall", () => ({ closeTreningSession: vi.fn() }));

import { POST } from "./route";

const SECRET = "test-secret";
function zayavka(agentId: string) {
  const t = Math.floor(Date.now() / 1000);
  const raw = JSON.stringify({
    type: "post_call_transcription",
    data: {
      agent_id: agentId,
      conversation_id: "conv_1",
      transcript: [{ role: "user", message: "Здравейте" }],
      metadata: { start_time_unix_secs: t, call_duration_secs: 60 },
      conversation_initiation_client_data: { dynamic_variables: { ime: "Тест", imeil: "test@example.com" } },
    },
  });
  const v0 = createHmac("sha256", SECRET).update(`${t}.${raw}`).digest("hex");
  return new Request("https://promarketing.pw/api/webhooks/elevenlabs", { method: "POST", body: raw, headers: { "elevenlabs-signature": `t=${t},v0=${v0}` } });
}

describe("webhooks/elevenlabs: само нашите агенти влизат в CRM-а", () => {
  beforeEach(() => {
    upsert.mockClear();
    vi.stubEnv("ELEVENLABS_WEBHOOK_SECRET", SECRET);
    vi.stubEnv("ELEVENLABS_TRAINER_AGENT_ID", "");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("непознат агент → 200 ignored, нищо в CRM-а", async () => {
    vi.stubEnv("ELEVENLABS_NASHI_AGENTI", "agent_nash");
    const res = await POST(zayavka("agent_chuzhd"));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ignored: true });
    expect(upsert).not.toHaveBeenCalled();
  });
  it("наш агент → картон", async () => {
    vi.stubEnv("ELEVENLABS_NASHI_AGENTI", "agent_nash");
    expect((await POST(zayavka("agent_nash"))).status).toBe(200);
    expect(upsert).toHaveBeenCalledTimes(1);
  });
  it("празна променлива → всички агенти, както преди", async () => {
    vi.stubEnv("ELEVENLABS_NASHI_AGENTI", "");
    expect((await POST(zayavka("agent_chuzhd"))).status).toBe(200);
    expect(upsert).toHaveBeenCalledTimes(1);
  });
});
