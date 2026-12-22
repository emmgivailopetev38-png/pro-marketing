import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { buildTelegramPayload, sendTelegram, isTelegramConfigured, pulsOtTelegram, tgNotify } from "./telegram";

const puls = vi.hoisted(() => ({ zapishi: vi.fn(async () => ({ id: "s1", dublirano: false, prateni: 0 })) }));
vi.mock("@/lib/puls/zapis", () => ({ zapishiPuls: puls.zapishi }));

const ENV_KEYS = ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID"] as const;
const saved: Record<string, string | undefined> = {};

beforeEach(() => {
  puls.zapishi.mockClear();
  for (const k of ENV_KEYS) saved[k] = process.env[k];
});
afterEach(() => {
  for (const k of ENV_KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
  vi.unstubAllGlobals();
});

describe("telegram мост", () => {
  it("е безшумен no-op без конфигурация (нищо не чупи)", async () => {
    delete process.env.TELEGRAM_BOT_TOKEN;
    delete process.env.TELEGRAM_CHAT_ID;
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    expect(isTelegramConfigured()).toBe(false);
    expect(await sendTelegram("здрасти")).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("строи payload с HTML режим и url бутони на един ред", () => {
    process.env.TELEGRAM_CHAT_ID = "123";
    const p = buildTelegramPayload("текст", {
      buttons: [
        { text: "Профил", url: "https://x/admin/clients/1" },
        { text: "Фактури", url: "https://x/admin/invoices" },
      ],
    });
    expect(p.chat_id).toBe("123");
    expect(p.parse_mode).toBe("HTML");
    const kb = (p.reply_markup as { inline_keyboard: Array<Array<{ text: string; url: string }>> }).inline_keyboard;
    expect(kb).toHaveLength(1);
    expect(kb[0].map((b) => b.text)).toEqual(["Профил", "Фактури"]);
  });

  it("праща и докладва успех при конфигуриран бот", async () => {
    process.env.TELEGRAM_BOT_TOKEN = "t0k";
    process.env.TELEGRAM_CHAT_ID = "123";
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchSpy);
    expect(await sendTelegram("тест")).toBe(true);
    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(String(fetchSpy.mock.calls[0][0])).toContain("api.telegram.org/bott0k/sendMessage");
  });

  it("никога не хвърля при мрежова грешка", async () => {
    process.env.TELEGRAM_BOT_TOKEN = "t0k";
    process.env.TELEGRAM_CHAT_ID = "123";
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await sendTelegram("тест")).toBe(false);
  });
});

describe("огледалото в Пулс", () => {
  it("записва и без настроен Telegram", async () => {
    delete process.env.TELEGRAM_BOT_TOKEN;
    delete process.env.TELEGRAM_CHAT_ID;
    expect(await sendTelegram("⏰ <b>Проверка</b>\nред две", { puls: { tema: "ekip" } })).toBe(false);
    expect(puls.zapishi).toHaveBeenCalledWith(
      expect.objectContaining({ tema: "ekip", vazhnost: "normalno", zaglavie: "⏰ Проверка", tekst: "ред две", izvor: "telegram" })
    );
  });

  it("puls: false не влиза в лентата", async () => {
    await sendTelegram("тест", { puls: false });
    expect(puls.zapishi).not.toHaveBeenCalled();
  });

  it("счупен Пулс не проваля Telegram, счупен Telegram не спира Пулс", async () => {
    process.env.TELEGRAM_BOT_TOKEN = "t0k";
    process.env.TELEGRAM_CHAT_ID = "123";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    puls.zapishi.mockRejectedValueOnce(new Error("база"));
    expect(await sendTelegram("тест")).toBe(true);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await sendTelegram("тест")).toBe(false);
    expect(puls.zapishi).toHaveBeenCalledTimes(2);
  });

  it("подаденото печели, undefined не затрива извлеченото", () => {
    const s = pulsOtTelegram("Нова оферта", { buttons: [{ text: "x", url: "https://promarketing.pw/admin/offers" }], puls: { tema: "pari", url: undefined } });
    expect(s).toMatchObject({ tema: "pari", url: "/admin/offers", zaglavie: "Нова оферта" });
  });

  it("готовите известия носят своята тема и път към картона", async () => {
    await tgNotify.offerViewed("CRM", "Иван", "c1");
    await tgNotify.paymentMatched("100 EUR", "42");
    await tgNotify.emailReply("Иван", "Тема", "текст", "c1", null);
    const vikania = (puls.zapishi.mock.calls as unknown as [{ tema: string; vazhnost: string; url: string }][]).map(([x]) => [x.tema, x.vazhnost, x.url]);
    expect(vikania).toEqual([
      ["prodazhba", "vazhno", "/admin/clients/c1"],
      ["pari", "vazhno", "/admin/pari"],
      ["imeil", "vazhno", "/admin/clients/c1"],
    ]);
  });
});
