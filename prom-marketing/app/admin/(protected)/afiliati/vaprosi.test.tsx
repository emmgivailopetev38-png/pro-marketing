// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { VaprosiZaAdmina } from "@/lib/afiliat/pomoshtnik/zapis";

const h = vi.hoisted(() => ({ admin: vi.fn(), otgovori: vi.fn(), otmetni: vi.fn(), mahni: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/admin/require-admin", () => ({ requireAdmin: h.admin }));
vi.mock("@/lib/afiliat/pomoshtnik/zapis", () => ({ otgovoriNaVapros: h.otgovori, otmetniVapros: h.otmetni, mahniDopalnenie: h.mahni }));

const d = await import("./vaprosi-deistvia");
const { VaprosiPomoshtnik } = await import("./VaprosiPomoshtnik");
const forma = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

beforeEach(() => {
  vi.clearAllMocks();
  h.admin.mockResolvedValue("Ивайло");
});

describe("въпросите към помощника в админа", () => {
  it("без вход за админ нищо не се пипа", async () => {
    h.admin.mockRejectedValue(new Error("Unauthorized"));
    for (const f of [d.otgovori, d.otmetni, d.mahni]) await expect(f(null, forma({ id: "1" }))).rejects.toThrow("Unauthorized");
    expect(h.otgovori).not.toHaveBeenCalled();
    expect(h.otmetni).not.toHaveBeenCalled();
    expect(h.mahni).not.toHaveBeenCalled();
  });

  it("отметката стига до записа, грешката стига до екрана", async () => {
    h.otgovori.mockResolvedValueOnce({ ok: true }).mockResolvedValueOnce({ ok: false, greshka: "Напиши отговора." });
    expect(await d.otgovori(null, forma({ id: "1", otgovor: "Да", zaVsichki: "on", oshte: "а", tekst: "без имена" }))).toMatchObject({ ok: true });
    expect(h.otgovori).toHaveBeenCalledWith("1", { otgovor: "Да", zaVsichki: true, oshte: "а", tekst: "без имена" });
    expect(await d.otgovori(null, forma({ id: "1" }))).toEqual({ ok: false, tekst: "Напиши отговора." });
  });

  it("разделът: котвата, отметката и екранирането", () => {
    const x = (id: string) => ({ id, tekst: "<b>може ли</b>", tema: "x", koi: "Мария · Пловдив", created_at: "2026-12-27T10:00:00Z" });
    const v: VaprosiZaAdmina = { chakashti: [x("a1")], nerazbrani: [x("b1")], temi: [{ tema: "ceni", broi: 3 }], dopalnenia: [{ id: "c1", tekst: "въпрос", otgovor: "Отговорът", oshte: "" }], zaredeni: true };
    const html = renderToStaticMarkup(<VaprosiPomoshtnik v={v} />);
    expect(html).toContain('id="vapros-a1"');
    expect(html).toContain("&lt;b&gt;може ли");
    expect(html).toContain("Мария · Пловдив · 27.12");
    // пратеният до Ивайло въпрос е личен: отметката му е изключена; неразбраният влиза само „за всички“
    expect(html.match(/type="checkbox"/g)).toHaveLength(2);
    expect(html.match(/type="checkbox"[^>]*checked/g)).toHaveLength(1);
    expect(html).toContain("Отговорът");
    // въпросът се чисти там, където важи за всички: неразбраният и допълнението, не личният
    expect(html.match(/name="tekst"/g)).toHaveLength(2);
    expect(html).toMatch(/<textarea name="tekst"[^>]*>въпрос<\/textarea>/);
    expect(html).toContain("махни ги от въпроса");
    expect(renderToStaticMarkup(<VaprosiPomoshtnik v={{ ...v, zaredeni: false }} />)).toContain("не се заредиха");
  });
});
