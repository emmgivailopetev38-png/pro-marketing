import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ otgovori: vi.fn() }));
vi.mock("@/app/admin/(protected)/afiliati/vaprosi-deistvia", () => ({ otgovori: h.otgovori, otmetni: vi.fn(), mahni: vi.fn() }));

import { OtgovorForma } from "./AdminVaprosi";

it("„Важи за всички“ отваря въпроса за чистене и праща изчистеното", async () => {
  h.otgovori.mockResolvedValue({ ok: true, tekst: "Записано." });
  render(<OtgovorForma id="a1" tekst="Иван даде 3 000 €, колко взимам" liche />);
  expect(screen.queryByLabelText(/Въпросът, както ще го помни/)).toBeNull();
  fireEvent.click(screen.getByRole("checkbox"));
  const pole = screen.getByLabelText(/Въпросът, както ще го помни/);
  expect(pole).toHaveValue("Иван даде 3 000 €, колко взимам");
  fireEvent.change(pole, { target: { value: "Колко взимам" } });
  fireEvent.change(screen.getByLabelText("Отговор"), { target: { value: "10 %" } });
  fireEvent.click(screen.getByRole("button", { name: "Запази отговора" }));
  await waitFor(() => expect(h.otgovori).toHaveBeenCalled());
  expect(Object.fromEntries(h.otgovori.mock.calls[0][1] as FormData)).toMatchObject({ id: "a1", zaVsichki: "on", tekst: "Колко взимам", otgovor: "10 %" });
});
