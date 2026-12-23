// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const m = vi.hoisted(() => ({ vsichkiProfili: vi.fn(), vsichkiLinkove: vi.fn(), zarediPregled: vi.fn() }));
vi.mock("@/lib/afiliat/baza", () => ({ vsichkiProfili: m.vsichkiProfili, vsichkiLinkove: m.vsichkiLinkove }));
vi.mock("@/lib/afiliat/pregled", () => ({ zarediPregled: m.zarediPregled }));

import { TabloAfiliati } from "./TabloAfiliati";

const prof = (id: string, o = {}) => ({ id, full_name: id, city: "Варна", enabled: true, test: false, last_seen_at: null, created_at: "2026-12-22T09:00:00Z", ...o });
const html = async () => renderToStaticMarkup(await TabloAfiliati());

afterEach(() => vi.restoreAllMocks());

describe("секцията „Афилиейти“ на /admin", () => {
  it("редовете, спреният и „не е влизал“", async () => {
    m.vsichkiProfili.mockResolvedValue([prof("Янчо"), prof("Георги", { enabled: false, last_seen_at: "2026-12-22T10:00:00Z" })]);
    m.vsichkiLinkove.mockResolvedValue([{ afiliat_id: "Янчо", clicks: 1 }]);
    m.zarediPregled.mockResolvedValue(new Map());
    const h = await html();
    expect(m.zarediPregled).toHaveBeenCalledWith(null);
    expect(h).toContain("Янчо");
    expect(h).toContain("не е влизал");
    expect(h).toContain("⏸");
    expect(h).toContain("22.12");
    expect(h).toContain('href="/admin/afiliati"');
  });

  it("без профили секцията стои", async () => {
    m.vsichkiProfili.mockResolvedValue([]);
    m.vsichkiLinkove.mockResolvedValue([]);
    m.zarediPregled.mockResolvedValue(new Map());
    expect(await html()).toContain("Още няма регистрирани афилиейти");
  });

  it("грешка → секцията стои с предупреждение и следа в лога (само текстът)", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    m.vsichkiProfili.mockResolvedValue([prof("Янчо")]);
    m.vsichkiLinkove.mockRejectedValue(new Error("няма таблица"));
    m.zarediPregled.mockResolvedValue(new Map());
    const h = await html();
    expect(h).toContain("⚠️ Данните за афилиейтите не се заредиха");
    expect(h).not.toContain("Янчо");
    expect(spy.mock.calls).toEqual([["[tablo] афилиейти:", "няма таблица"]]);
  });
});
