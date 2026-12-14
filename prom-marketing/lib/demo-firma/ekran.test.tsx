import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FirmaDemo } from "@/app/demo/firma/FirmaDemo";
import { linkZapisvane, namiFirma } from "./firmi";

/* Рендер на страницата в jsdom: общ и личен вид, „уау“-то с едно натискане,
   второ натискане докато тече не пуска второ действие, числото в отчета се сменя навсякъде. */

function matchMedia(namaleno: boolean) {
  return (q: string) => ({
    matches: namaleno && q.includes("reduce"),
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  Object.defineProperty(window, "matchMedia", { configurable: true, value: matchMedia(false) });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  vi.useRealTimers();
});

const pusni = async (ms: number) => {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
};

describe("страницата", () => {
  it("общият вид има превключвател и сменя лицето", async () => {
    render(<FirmaDemo firma={null} link={linkZapisvane(null)} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Вашата кантора");
    fireEvent.click(screen.getByRole("tab", { name: "Магазин" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Вашият магазин");
    expect(screen.getByRole("link", { name: "Запишете си 15 минути" }).getAttribute("href")).toBe(
      "/booking?utm_source=demo-firma",
    );
  });

  it("личният вид: името от файла, без превключвател, линк с k", () => {
    const f = namiFirma("test-advokat")!;
    render(<FirmaDemo firma={{ ime: f.ime, grad: f.grad, bransh: f.bransh }} link={linkZapisvane(f)} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Примерна адвокатска кантора");
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.getByRole("link", { name: "Запишете си 15 минути" }).getAttribute("href")).toContain("&k=test-advokat");
  });

  it("отчетът тръгва сам, „уау“-то с едно натискане сменя числото навсякъде", async () => {
    const f = namiFirma("test-schetovodstvo")!;
    render(<FirmaDemo firma={{ ime: f.ime, grad: f.grad, bransh: f.bransh }} link={linkZapisvane(f)} />);
    await pusni(5000);
    expect(screen.getAllByText(/Документи за месеца: 31 от 38 фирми/).length).toBe(2);

    const buton = screen.getByRole("button", { name: "▶ Пусни" });
    fireEvent.click(buton);
    fireEvent.click(buton);
    expect(buton).toBeDisabled();
    await pusni(500);
    await pusni(2100);
    const rez = screen.getByText("Нов ред в документите").parentElement!;
    expect(within(rez).getByText("0000004127")).toBeTruthy();
    expect(within(rez).getByText(/за проверка/)).toBeTruthy();
    expect(screen.getAllByText(/Документи за месеца: 32 от 38 фирми/).length).toBe(2);
    expect(screen.getAllByText("Здравейте, аз съм AI асистентът на кантората. Получих фактурата и я записах при документите Ви за месеца. Счетоводителят ще я провери.")).toHaveLength(1);
  });

  it("при намалено движение всичко е готово веднага", () => {
    Object.defineProperty(window, "matchMedia", { configurable: true, value: matchMedia(true) });
    render(<FirmaDemo firma={null} link={linkZapisvane(null)} />);
    expect(screen.getAllByText(/Документи за месеца: 31 от 38 фирми/).length).toBe(2);
    fireEvent.click(screen.getByRole("button", { name: "▶ Пусни" }));
    expect(screen.getByText("0000004127")).toBeTruthy();
  });

  it("въпрос с Enter докато AI пише не пуска втори", async () => {
    render(<FirmaDemo firma={null} link={linkZapisvane(null)} />);
    const pole = screen.getByLabelText("Вашият въпрос");
    fireEvent.change(pole, { target: { value: "До кога е срокът?" } });
    fireEvent.submit(pole.closest("form")!);
    fireEvent.change(pole, { target: { value: "Получихте ли фактурата?" } });
    fireEvent.submit(pole.closest("form")!);
    await pusni(1200);
    expect(screen.queryAllByText("Получихте ли фактурата?").filter((e) => e.tagName === "P")).toHaveLength(0);
    expect(screen.getByText(/ДДС декларацията за/)).toBeTruthy();
  });
});
