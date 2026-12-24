import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_FIRMA_KLUCH } from "@/lib/site/priziv";

const zapis = vi.hoisted(() => vi.fn());
vi.mock("@/lib/cal/embed", () => ({ trackBookingSuccess: zapis }));
vi.mock("@/lib/analytics/track", () => ({ track: vi.fn() }));

import { RazgovorPicker } from "./RazgovorPicker";

const SLOT = "2026-12-29T10:00";
const closers = [{ id: "c1", name: "Проба", slots: [SLOT, "2026-12-29T11:00"] }];
const zayavka = vi.fn();
const otgovor = (status: number, body: unknown) =>
  zayavka.mockResolvedValue({ ok: status < 400, status, json: async () => body });

const pole = (etiket: RegExp) => screen.getByLabelText(etiket) as HTMLInputElement;

function popalniIPrati() {
  render(<RazgovorPicker closers={closers} ti svetla nov za="salon" />);
  fireEvent.click(screen.getByRole("button", { name: "10:00" }));
  fireEvent.change(pole(/Име и фамилия/), { target: { value: "Проба Тестова" } });
  fireEvent.change(pole(/Телефон/), { target: { value: "0888000000" } });
  fireEvent.change(pole(/Имейл/), { target: { value: "proba@example.com" } });
  fireEvent.submit(screen.getByRole("form", { name: "Данни за консултацията" }));
}

beforeEach(() => {
  zayavka.mockReset();
  zapis.mockReset();
  vi.stubGlobal("fetch", zayavka);
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  Element.prototype.scrollIntoView = vi.fn();
  sessionStorage.setItem(DEMO_FIRMA_KLUCH, "Студио Проба");
});
afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe("записът от /booking", () => {
  it("праща часа, фирмата от демото и бележката, после показва потвърждението", async () => {
    otgovor(200, { ok: true, bookingId: "b1", when: "", meetUrl: null });
    popalniIPrati();
    await screen.findByText("Часът е твой");
    expect(zayavka).toHaveBeenCalledOnce();
    expect(zayavka.mock.calls[0][0]).toBe("/api/booking/kloozar");
    expect(JSON.parse(zayavka.mock.calls[0][1].body)).toMatchObject({
      closer_id: "c1",
      slot: SLOT,
      name: "Проба Тестова",
      phone: "0888000000",
      email: "proba@example.com",
      business: "Студио Проба",
      note: "Демо от началната: салон",
    });
    expect(zapis).toHaveBeenCalledWith({ data: { uid: "crm_b1" } });
  });

  it("зает час: маха часа, а написаното остава", async () => {
    otgovor(409, { ok: false, code: "taken", error: "зает" });
    popalniIPrati();
    await screen.findByText("Този час току-що беше зает. Избери друг.");
    expect(screen.queryByRole("button", { name: "10:00" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "11:00" }));
    expect(pole(/Име и фамилия/).value).toBe("Проба Тестова");
    expect(zapis).not.toHaveBeenCalled();
  });

  it("грешка в сървъра: часът и написаното остават", async () => {
    otgovor(500, { ok: false, code: "server", error: "Записът не мина." });
    popalniIPrati();
    await screen.findByText("Записът не мина.");
    expect(screen.getByRole("button", { name: "10:00" }).getAttribute("aria-pressed")).toBe("true");
    expect(pole(/Телефон/).value).toBe("0888000000");
    await waitFor(() => expect(screen.getByRole("button", { name: "Запази часа" })).toHaveProperty("disabled", false));
  });

  it("без часове различава „изчерпани“ от „не се зареди“", () => {
    const { rerender } = render(<RazgovorPicker closers={[]} ti svetla nov />);
    expect(screen.getByText(/се изчерпаха/)).toBeTruthy();
    rerender(<RazgovorPicker closers={[]} ti svetla nov greshka />);
    expect(screen.getByText(/Календарът не се зареди/)).toBeTruthy();
  });
});
