import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ kod: undefined as string | undefined, test: false, pada: false }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (h.kod ? { value: h.kod } : undefined) }) }));
vi.mock("@/app/v2/pm", () => ({ PM_KLAS: "" }));
vi.mock("@/lib/afiliat/zakachi", () => ({ REF_COOKIE: "pm_ref" }));
vi.mock("@/lib/afiliat/baza", () => ({
  linkPoKod: async () => {
    if (h.pada) throw new Error("timeout");
    return { afiliat: { full_name: "Мария Петрова", test: h.test } };
  },
}));
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });

const { default: Stranica, metadata } = await import("@/app/prezentacia/page");
const RED = /ти я праща/;

beforeEach(() => Object.assign(h, { kod: "abc", test: false, pada: false }));
afterEach(cleanup);

describe("/prezentacia", () => {
  it("показва само първото име на партньора", async () => {
    render(await Stranica());
    expect(screen.getByText("Тази презентация ти я праща Мария, партньор на Pro Marketing.")).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("Петрова");
  });
  it.each([
    ["без бисквитка", () => (h.kod = undefined)],
    ["пробен профил", () => (h.test = true)],
    ["паднала база", () => (h.pada = true)],
  ])("%s: редът липсва, страницата работи", async (_, nastroi) => {
    nastroi();
    render(await Stranica());
    expect(screen.queryByText(RED)).toBeNull();
    expect(screen.getAllByRole("form", { name: "Остави телефон" })).toHaveLength(2);
  });
  it("без календар, цена, гаранция и дълго тире; не се индексира", async () => {
    const { container } = render(await Stranica());
    expect(container.innerHTML).not.toContain("/booking");
    expect(container.textContent).not.toMatch(/€|гаранц|30 дни|—/);
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
