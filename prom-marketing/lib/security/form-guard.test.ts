import { describe, expect, it } from "vitest";
import { confirmationAllowed, hasLink, isOwnOrigin, safeForMail } from "./form-guard";

const req = (h: Record<string, string>) => new Request("https://promarketing.pw/api/order", { method: "POST", headers: h });

// Подменен клиент: връща броя по реда на заявките (адрес, маршрут).
function fakeSupabase(byAddress: number, byRoute: number) {
  let call = 0;
  const q = () => {
    const n = call++ === 0 ? byAddress : byRoute;
    const chain: Record<string, unknown> = {};
    for (const m of ["select", "eq", "gte"]) chain[m] = () => chain;
    (chain as { then: unknown }).then = (r: (v: unknown) => void) => r({ count: n, error: null });
    return chain;
  };
  return { from: q } as never;
}

describe("form-guard", () => {
  it("пуска само нашия произход", () => {
    expect(isOwnOrigin(req({ origin: "https://promarketing.pw" }))).toBe(true);
    expect(isOwnOrigin(req({ referer: "https://www.promarketing.pw/ai-reshenia" }))).toBe(true);
    expect(isOwnOrigin(req({ origin: "https://ivailopetev.com" }))).toBe(true);
    expect(isOwnOrigin(req({ referer: "https://www.ivailopetev.com/na-zhivo" }))).toBe(true);
    expect(isOwnOrigin(req({ origin: "https://ivaylopetev.com" }))).toBe(false);
    expect(isOwnOrigin(req({ origin: "https://evil.example" }))).toBe(false);
    expect(isOwnOrigin(req({}))).toBe(false);
  });
  it("от vercel.app пуска само пробните деплои на нашия екип", () => {
    expect(isOwnOrigin(req({ origin: "https://pro-marketing-qqz7640ks-petur-s-projects1.vercel.app" }))).toBe(true);
    expect(isOwnOrigin(req({ origin: "https://pro-marketing-git-main-petur-s-projects1.vercel.app" }))).toBe(true);
    expect(isOwnOrigin(req({ origin: "https://prom-marketing-evil.vercel.app" }))).toBe(false);
    expect(isOwnOrigin(req({ origin: "https://pro-marketing-evil.vercel.app" }))).toBe(false);
    expect(isOwnOrigin(req({ origin: "https://pro-marketing-x-petur-s-projects1.vercel.app.evil.example" }))).toBe(false);
  });
  it("реже връзките от текста към непознат адрес", () => {
    expect(hasLink("Иван Петров")).toBe(false);
    expect(hasLink("Win $$$ http://spam.xyz")).toBe(true);
    expect(safeForMail("visit www.x.ru now", 60, "приятелю")).toBe("приятелю");
    expect(safeForMail("  Мария   Иванова ", 60, "x")).toBe("Мария Иванова");
  });
  it("едно писмо на адрес на денонощие и таван на час", async () => {
    expect(await confirmationAllowed(fakeSupabase(1, 3), "store_order", "a@b.bg")).toBe(true);
    expect(await confirmationAllowed(fakeSupabase(2, 3), "store_order", "a@b.bg")).toBe(false);
    expect(await confirmationAllowed(fakeSupabase(1, 21), "store_order", "a@b.bg")).toBe(false);
  });
});
