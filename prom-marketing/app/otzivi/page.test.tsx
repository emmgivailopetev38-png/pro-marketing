import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// 22.12.2026: шрифтовете на темата (app/v2/shrift.ts) съществуват само в компилацията на Next
vi.mock("next/font/google", () => {
  const shrift = () => ({ variable: "", className: "" });
  return { Montserrat: shrift, Commissioner: shrift };
});
vi.mock("next/navigation", () => ({ usePathname: () => "/otzivi" }));
import OtziviPage from "./page";

async function render(q: Record<string, string>) {
  return renderToStaticMarkup(await OtziviPage({ searchParams: Promise.resolve(q) }));
}
const ids = (html: string) => [...html.matchAll(/<article id="([^"]+)"/g)].map((m) => m[1]);

describe("/otzivi — видео отзивите (11.12.2026)", () => {
  it("по подразбиране 🏢 е отгоре; котвите от писмата (stroitel, ivo, neli, kati) съществуват", async () => {
    const html = await render({ k: "27b44907" });
    expect(ids(html)).toEqual(["stroitel", "ivo", "neli", "kati", "neli-hora"]);
    expect(html).toContain('href="/booking?v=otzivi"');
    expect(html).toContain('href="/konsultacia?v=otzivi"');
  });

  it("?za=programa → 🎓 отгоре и котвата neli е на картата в 🎓; ?v= стига до двата бутона", async () => {
    const html = await render({ za: "programa", v: "f2_test" });
    expect(ids(html)).toEqual(["kati", "neli", "stroitel", "ivo", "neli-firmi"]);
    expect(html).toContain('href="/booking?v=f2_test"');
    expect(html).toContain('href="/konsultacia?v=f2_test"');
  });

  it("опасен v не минава", async () => {
    expect(await render({ v: "<x>" })).toContain('href="/booking?v=otzivi"');
  });

  it("строителят е само замъгленото видео и без име; магазинът го няма", async () => {
    const html = await render({});
    expect(html).toContain('src="/otzivi/video/stroitel.mp4"');
    expect(html).not.toMatch(/Homers|Йовчев|magazin/i);
    expect(html).toContain("petevai.com");
  });
});
