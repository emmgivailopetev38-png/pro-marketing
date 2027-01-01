import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ chasove: ["2027-01-05T14:00"] as string[] | null }));
vi.mock("@/lib/team/public-booking", () => ({
  publicCloserSlots: async () => {
    if (!h.chasove) throw new Error("timeout");
    return [{ id: "c1", name: "Георги", slots: h.chasove }];
  },
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock("@/app/v2/pm", () => ({ PM_KLAS: "" }));
vi.mock("@/lib/afiliat/zakachi", () => ({ REF_COOKIE: "pm_ref" }));
vi.mock("@/lib/afiliat/baza", () => ({ linkPoKod: async () => null }));
Element.prototype.scrollIntoView = vi.fn();
vi.stubGlobal("matchMedia", () => ({ matches: true }));
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });

const { default: Kampania, metadata } = await import("@/app/kampania/page");

beforeEach(() => {
  h.chasove = ["2027-01-05T14:00"];
});
afterEach(cleanup);

describe("/kampania: календарът на кампанията", () => {
  it("един календар с общите часове; името на консултанта не се показва", async () => {
    render(await Kampania());
    expect(screen.getByRole("heading", { level: 1, name: "Избери час за разговора за твоя бизнес" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "14:00" }));
    expect(screen.getByLabelText("Име и фамилия")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Георги/);
  });
  it("записът носи адреса на страницата: по него се познава откъде е човекът", async () => {
    window.history.replaceState(null, "", "/kampania?ot=vsl-1&utm_source=facebook");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true, bookingId: "b1", when: "вт 05.01, 14:00", closer: "Георги", meetUrl: null }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    render(await Kampania());
    fireEvent.click(screen.getByRole("button", { name: "14:00" }));
    fireEvent.change(screen.getByLabelText("Име и фамилия"), { target: { value: "Мария Иванова" } });
    fireEvent.change(screen.getByLabelText(/Телефон/), { target: { value: "0888123456" } });
    fireEvent.change(screen.getByLabelText(/Имейл/), { target: { value: "maria@example.com" } });
    fireEvent.submit(screen.getByLabelText("Име и фамилия").closest("form")!);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [adres, zayavka] = fetchMock.mock.calls[0] as unknown as [string, { body: string }];
    expect(adres).toBe("/api/booking/kloozar");
    expect(JSON.parse(zayavka.body)).toMatchObject({ slot: "2027-01-05T14:00", source_url: expect.stringContaining("/kampania?ot=vsl-1&utm_source=facebook") });
    vi.unstubAllGlobals();
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
    window.history.replaceState(null, "", "/");
  });
  it.each([
    ["няма свободни часове", () => (h.chasove = []), /часове за следващите дни се изчерпаха/],
    ["паднал календар", () => (h.chasove = null), /Календарът не се зареди/],
  ])("%s: остава формата за телефон и номерът", async (_, nastroi, tekst) => {
    nastroi();
    render(await Kampania());
    expect(screen.getByText(tekst)).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Остави телефон" })).toBeInTheDocument();
    // номерът стои в шапката и под формата
    const nomera = screen.getAllByRole("link", { name: "0877 399 963" });
    expect(nomera).toHaveLength(2);
    for (const n of nomera) expect(n).toHaveAttribute("href", "tel:+359877399963");
  });
  it("без цена, гаранция, дълго тире и линк към /booking; не се индексира", async () => {
    const { container } = render(await Kampania());
    expect(container.innerHTML).not.toContain("/booking");
    expect(container.textContent).not.toMatch(/€|лв|гаранц|30 дни|—/);
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
