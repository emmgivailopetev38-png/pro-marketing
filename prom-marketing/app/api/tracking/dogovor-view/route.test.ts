// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ otvori: vi.fn() }));
vi.mock("@/lib/dogovori/za-stranicite", () => ({ otvori: h.otvori }));
const { POST } = await import("./route");

const TOKEN = "abcdefghjkmnpqrstuvwxyz2";
const zayavka = (tyalo: string, zagl: Record<string, string> = {}) =>
  POST(new Request("https://promarketing.pw/api/tracking/dogovor-view", { method: "POST", body: tyalo, headers: { origin: "https://promarketing.pw", "user-agent": "Mozilla/5.0 (iPhone)", "x-forwarded-for": "203.0.113.9", ...zagl } }));
beforeEach(() => void h.otvori.mockReset().mockResolvedValue(true));

it("човек от нашата страница: отбелязва се", async () => {
  expect(await (await zayavka(JSON.stringify({ token: TOKEN }))).json()).toEqual({ ok: true });
  expect(h.otvori).toHaveBeenCalledWith(TOKEN, { ip: "203.0.113.9", ua: "Mozilla/5.0 (iPhone)" });
});
it("бот, чужд сайт, лош вход и паднала база: същият отговор", async () => {
  for (const r of [
    await zayavka(JSON.stringify({ token: TOKEN }), { "user-agent": "WhatsApp/2.23" }),
    await zayavka(JSON.stringify({ token: TOKEN }), { origin: "https://example.com" }),
    await zayavka("не е json"),
    await zayavka(JSON.stringify({ token: ["x"] })),
  ])
    expect(await r.json()).toEqual({ ok: true });
  expect(h.otvori).not.toHaveBeenCalled();
  h.otvori.mockRejectedValue(new Error("база"));
  expect((await zayavka(JSON.stringify({ token: TOKEN }))).status).toBe(200);
});
