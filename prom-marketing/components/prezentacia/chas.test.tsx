import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ kod: undefined as string | undefined, test: false, pada: false, chasove: ["2027-01-05T14:00"] as string[] | null }));
vi.mock("@/lib/team/public-booking", () => ({
  publicCloserSlots: async () => {
    if (!h.chasove) throw new Error("timeout");
    return [{ id: "c1", name: "Георги", slots: h.chasove }];
  },
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (h.kod ? { value: h.kod } : undefined) }) }));
vi.mock("@/app/v2/pm", () => ({ PM_KLAS: "" }));
vi.mock("@/lib/afiliat/zakachi", () => ({ REF_COOKIE: "pm_ref" }));
vi.mock("@/lib/afiliat/baza", () => ({
  linkPoKod: async () => {
    if (h.pada) throw new Error("timeout");
    return { afiliat: { full_name: "Мария Петрова", test: h.test } };
  },
}));
Element.prototype.scrollIntoView = vi.fn();
vi.stubGlobal("matchMedia", () => ({ matches: true }));
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });

const { default: Chas, metadata } = await import("@/app/chas/page");

beforeEach(() => Object.assign(h, { kod: "abc", test: false, pada: false, chasove: ["2027-01-05T14:00"] }));
afterEach(cleanup);

describe("/chas", () => {
  it("един календар, кой кани само с първото име, формата за телефон отдолу", async () => {
    render(await Chas());
    expect(screen.getByRole("heading", { level: 1, name: "Запази си час за безплатна консултация" })).toBeInTheDocument();
    expect(screen.getByText("Кани те Мария, партньор на Pro Marketing.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "14:00" }));
    expect(screen.getByLabelText("Име и фамилия")).toBeInTheDocument();
    expect(screen.getByText("Никой час не ти е удобен? Остави телефон")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Петрова|Георги/);
  });
  it.each([
    ["без бисквитка", () => (h.kod = undefined)],
    ["пробен профил", () => (h.test = true)],
    ["паднала база", () => (h.pada = true)],
  ])("%s: редът липсва, страницата работи", async (_, nastroi) => {
    nastroi();
    render(await Chas());
    expect(screen.queryByText(/Кани те/)).toBeNull();
    expect(screen.getByRole("button", { name: "14:00" })).toBeInTheDocument();
  });
  it("паднал календар: остава формата за телефон", async () => {
    h.chasove = null;
    render(await Chas());
    expect(screen.getByText(/Календарът не се зареди/)).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Остави телефон" })).toBeInTheDocument();
  });
  it("без цена, гаранция, дълго тире и линк към /booking; не се индексира", async () => {
    const { container } = render(await Chas());
    expect(container.innerHTML).not.toContain("/booking");
    expect(container.textContent).not.toMatch(/€|гаранц|30 дни|—/);
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
