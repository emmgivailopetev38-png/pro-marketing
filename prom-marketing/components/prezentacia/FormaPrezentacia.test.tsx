import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isAkademiaMessage } from "@/lib/team/ivailo-rules";
import { FormaPrezentacia, SAOBSHTENIE } from "./FormaPrezentacia";
import { parvoIme } from "./ime";

const f = vi.fn();
const pole = (n: RegExp, v: string) => fireEvent.change(screen.getByLabelText(n), { target: { value: v } });
const izprati = () => fireEvent.click(screen.getByRole("button", { name: "Обадете ми се" }));

beforeEach(() => {
  f.mockReset().mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
  vi.stubGlobal("fetch", f);
  render(<FormaPrezentacia myasto="gore" />);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("формата на презентацията", () => {
  it("праща верните полета и казва кога звъним", async () => {
    pole(/^Име/, " Мария ");
    pole(/^Телефон/, "0888 123 456");
    pole(/^С какво се занимаваш/, "Салон");
    izprati();
    expect(await screen.findByText("Прието. Звъним ти в работен ден между 12 и 18 ч.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "0877 399 963" })).toHaveAttribute("href", "tel:+359877399963");
    expect(f).toHaveBeenCalledTimes(1);
    expect(f.mock.calls[0][0]).toBe("/api/leads/submit");
    expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({ full_name: "Мария", phone: "0888 123 456", company_activity: "Салон", message: "Презентация · има фирма" });
  });

  it("само телефон стига; без фирма: само консултацията за AI обучението", async () => {
    fireEvent.click(screen.getByRole("button", { name: /^Нямам фирма/ }));
    expect(screen.queryByText(/демо|тестов/)).toBeNull();
    pole(/^Телефон/, "0888123456");
    izprati();
    await screen.findByText(/^Прието/);
    expect(JSON.parse(f.mock.calls[0][1].body)).toMatchObject({ phone: "0888123456", message: "Презентация · без фирма, иска AI обучение" });
  });

  it("къс телефон не тръгва", () => {
    pole(/^Телефон/, "0888");
    izprati();
    expect(screen.getByText(/поне 8 цифри/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Телефон/)).toHaveAttribute("aria-invalid", "true");
    expect(f).not.toHaveBeenCalled();
  });

  it("паднал сървър: написаното остава и има телефон за обаждане", async () => {
    f.mockResolvedValue({ ok: false, json: async () => ({}) });
    pole(/^Телефон/, "0888123456");
    izprati();
    expect(await screen.findByText(/Не се изпрати/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Телефон/)).toHaveValue("0888123456");
  });

  it("съобщението не се бърка със заявка от Академията", () => {
    for (const m of Object.values(SAOBSHTENIE)) expect(isAkademiaMessage(m)).toBe(false);
  });
});

it("редът отгоре носи само първото име", () => {
  expect(parvoIme(" Мария Петрова ")).toBe("Мария");
  for (const x of ["", null, "0888123456", "sait.bg", "А"]) expect(parvoIme(x)).toBeNull();
});
