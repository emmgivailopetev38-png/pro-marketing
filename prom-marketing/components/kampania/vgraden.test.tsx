import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VGRADI } from "@/lib/team/vgradi-rules";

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

const { default: Vgraden, metadata } = await import("@/app/kampania/vgradi/page");

/** Страницата отвън: каквото рамката ѝ казва, се събира тук. */
const stranica = { postMessage: vi.fn() };
const kazano = (tip: string) => stranica.postMessage.mock.calls.map((c) => c[0] as Record<string, unknown>).filter((s) => s.tip === tip);
const otStranicata = (data: unknown, source: unknown = stranica) =>
  act(() => {
    const sabitie = new MessageEvent("message", { data });
    Object.defineProperty(sabitie, "source", { value: source });
    window.dispatchEvent(sabitie);
  });

beforeEach(() => {
  h.chasove = ["2027-01-05T14:00"];
  stranica.postMessage.mockClear();
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("parent", stranica);
  window.history.replaceState(null, "", "/kampania/vgradi?ot=vsl&utm_source=facebook&str=ivaylo-vsl.vercel.app%2F");
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

describe("/kampania/vgradi: календарът в рамка на чужда страница", () => {
  it("само календарът: без шапка, заглавие от първо ниво, долен край и линк към сайта", async () => {
    const { container } = render(await Vgraden());
    expect(screen.getByRole("button", { name: "14:00" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(container.querySelector("header, footer, nav")).toBeNull();
    expect(container.innerHTML).not.toContain("/booking");
    expect(container.textContent).not.toMatch(/€|лв|гаранц|30 дни|—|Георги/);
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
  it("казва на страницата, че е готов, и колко е висок", async () => {
    render(await Vgraden());
    expect(kazano(VGRADI.gotov)).toHaveLength(1);
    expect(kazano(VGRADI.visochina)[0]).toEqual({ tip: VGRADI.visochina, visochina: expect.any(Number) });
    for (const [, kam] of stranica.postMessage.mock.calls) expect(kam).toBe("*");
  });
  it("вече написаното на страницата стои във формата и тръгва със записа; написаното тук печели", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true, bookingId: "b1", when: "вт 05.01, 14:00", closer: "Георги", meetUrl: null }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    render(await Vgraden());
    otStranicata({ tip: VGRADI.popalni, poleta: { ime: "Мария Иванова", telefon: "0888123456", imeil: "maria@example.com", firma: "Мария ЕООД" } });
    fireEvent.click(screen.getByRole("button", { name: "14:00" }));
    expect(screen.getByLabelText("Име и фамилия")).toHaveValue("Мария Иванова");
    expect(screen.getByLabelText(/Телефон/)).toHaveValue("0888123456");
    expect(screen.getByLabelText(/Имейл/)).toHaveValue("maria@example.com");
    fireEvent.change(screen.getByLabelText(/Телефон/), { target: { value: "0899000111" } });
    // ново съобщение не трие написаното от човека
    otStranicata({ tip: VGRADI.popalni, poleta: { ime: "Мария Иванова", telefon: "0888123456", imeil: "maria@example.com" } });
    expect(screen.getByLabelText(/Телефон/)).toHaveValue("0899000111");
    fireEvent.submit(screen.getByLabelText("Име и фамилия").closest("form")!);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [adres, zayavka] = fetchMock.mock.calls[0] as unknown as [string, { body: string }];
    expect(adres).toBe("/api/booking/kloozar");
    expect(JSON.parse(zayavka.body)).toMatchObject({
      slot: "2027-01-05T14:00",
      name: "Мария Иванова",
      phone: "0899000111",
      email: "maria@example.com",
      business: "Мария ЕООД",
      source_url: expect.stringContaining("/kampania/vgradi?ot=vsl&utm_source=facebook"),
    });
    // страницата научава часа и номерата на събитията; името, телефонът и имейлът не излизат от рамката
    await vi.waitFor(() => expect(kazano(VGRADI.zapisan)).toHaveLength(1));
    expect(kazano(VGRADI.zapisan)[0]).toEqual({
      tip: VGRADI.zapisan,
      chas: "2027-01-05T14:00",
      sabitia: { schedule: "cal_sched_crm_b1", lead: "cal_lead_crm_b1", registraciya: "cal_crm_b1" },
    });
    expect(JSON.stringify(stranica.postMessage.mock.calls)).not.toMatch(/Мария|0899000111|0888123456|maria@/);
    expect(await screen.findByRole("heading", { name: "Часът е твой" })).toBeInTheDocument();
  });
  it("съобщение от друг прозорец не попълва нищо", async () => {
    render(await Vgraden());
    otStranicata({ tip: VGRADI.popalni, poleta: { ime: "Чужд Човек" } }, { postMessage() {} });
    fireEvent.click(screen.getByRole("button", { name: "14:00" }));
    expect(screen.getByLabelText("Име и фамилия")).toHaveValue("");
  });
  it("избран час: страницата научава къде е формата, за да я докара в кадър", async () => {
    render(await Vgraden());
    fireEvent.click(screen.getByRole("button", { name: "14:00" }));
    expect(kazano(VGRADI.pokazhi).at(-1)).toEqual({ tip: VGRADI.pokazhi, otgore: expect.any(Number) });
  });
  it("новата височина тръгва преди „покажи“: иначе страницата скролира до старото дъно на рамката", async () => {
    render(await Vgraden());
    stranica.postMessage.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "14:00" }));
    const red = stranica.postMessage.mock.calls.map((c) => (c[0] as { tip: string }).tip);
    expect(red.indexOf(VGRADI.pokazhi)).toBeGreaterThan(-1);
    expect(red[red.indexOf(VGRADI.pokazhi) - 1]).toBe(VGRADI.visochina);
  });
  it("линк към друга страница се отваря в нов раздел, не вътре в рамката", async () => {
    h.chasove = [];
    const otvori = vi.fn();
    vi.stubGlobal("open", otvori);
    const { container } = render(await Vgraden());
    const link = document.createElement("a");
    link.href = "https://promarketing.pw/privacy";
    link.textContent = "Поверителност";
    container.querySelector("main")!.firstElementChild!.appendChild(link);
    expect(fireEvent.click(link)).toBe(false);
    expect(otvori).toHaveBeenCalledWith("https://promarketing.pw/privacy", "_blank", "noopener,noreferrer");
    // телефонът остава обикновен линк
    const tel = screen.getByRole("link", { name: "0877 399 963" });
    expect(tel).toHaveAttribute("href", "tel:+359877399963");
    expect(fireEvent.click(tel)).toBe(true);
    expect(otvori).toHaveBeenCalledTimes(1);
  });
  it.each([
    ["няма свободни часове", () => (h.chasove = []), /часове за следващите дни се изчерпаха/],
    ["паднал календар", () => (h.chasove = null), /Календарът не се зареди/],
  ])("%s: остава формата за телефон и номерът", async (_, nastroi, tekst) => {
    nastroi();
    render(await Vgraden());
    expect(screen.getByText(tekst)).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Остави телефон" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "0877 399 963" })).toHaveAttribute("href", "tel:+359877399963");
  });
  it("в рамка не скролира сам: това прави страницата отвън; отворен направо, скролира както /kampania", async () => {
    const skrol = vi.mocked(Element.prototype.scrollIntoView);
    skrol.mockClear();
    const { unmount } = render(await Vgraden());
    fireEvent.click(screen.getByRole("button", { name: "14:00" }));
    expect(skrol).not.toHaveBeenCalled();
    expect(kazano(VGRADI.pokazhi)).not.toHaveLength(0);
    unmount();
    vi.stubGlobal("parent", window);
    render(await Vgraden());
    fireEvent.click(screen.getByRole("button", { name: "14:00" }));
    expect(skrol).toHaveBeenCalled();
  });
  it("отворен направо (не в рамка) не праща нищо навън", async () => {
    vi.stubGlobal("parent", window);
    render(await Vgraden());
    fireEvent.click(screen.getByRole("button", { name: "14:00" }));
    expect(stranica.postMessage).not.toHaveBeenCalled();
  });
});
