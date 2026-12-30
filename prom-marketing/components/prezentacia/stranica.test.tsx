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

const { default: Stranica, metadata } = await import("@/app/prezentacia/page");
const RED = /ти я праща/;

beforeEach(() => Object.assign(h, { kod: "abc", test: false, pada: false, chasove: ["2027-01-05T14:00"] }));
afterEach(cleanup);

describe("/prezentacia", () => {
  it("показва само първото име на партньора", async () => {
    render(await Stranica());
    expect(screen.getByText(/^Тази презентация ти я праща Мария, партньор на Pro Marketing\./)).toBeInTheDocument();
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
  it("календарът стои горе и в края, без името на консултанта; под него може само да остави телефон", async () => {
    const { container } = render(await Stranica());
    expect(screen.getAllByRole("button", { name: "14:00" })).toHaveLength(2);
    expect(container.querySelector("#kalendar")?.textContent).toContain("Избери ден и час");
    expect(screen.getAllByText("Никой час не ти е удобен? Остави телефон")).toHaveLength(2);
    expect(container.textContent).not.toContain("Георги");
  });
  it("двата календара не си делят полетата; фирмата не е задължителна за човек без фирма", async () => {
    render(await Stranica());
    for (const b of screen.getAllByRole("button", { name: "14:00" })) fireEvent.click(b);
    const poleta = screen.getAllByLabelText(/^Фирма и дейност, или какво искаш да научиш/);
    expect(new Set(poleta.map((x) => x.id)).size).toBe(2);
    for (const x of poleta) expect(x).not.toBeRequired();
  });
  it.each([
    ["няма свободни часове", [] as string[], /се изчерпаха/],
    ["календарът е паднал", null, /Календарът не се зареди/],
  ])("%s: на мястото му е формата за телефон", async (_, chasove, tekst) => {
    h.chasove = chasove;
    render(await Stranica());
    expect(screen.getAllByText(tekst)).toHaveLength(2);
    expect(screen.getAllByRole("form", { name: "Остави телефон" })).toHaveLength(2);
    expect(screen.queryByText(/Никой час не ти е удобен/)).toBeNull();
  });
  it("без цена, гаранция, дълго тире и линк към /booking; не се индексира", async () => {
    const { container } = render(await Stranica());
    expect(container.innerHTML).not.toContain("/booking");
    expect(container.textContent).not.toMatch(/€|гаранц|30 дни|—/);
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
