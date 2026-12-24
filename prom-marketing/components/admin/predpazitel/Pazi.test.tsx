import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { isValidElement, Suspense } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Pazi } from "./Pazi";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Pazi", () => {
  it("не вика функцията при създаването: смятането става вътре в предпазителя", () => {
    const napravi = vi.fn((): never => {
      throw new Error("счупено смятане");
    });

    const element = Pazi({ chast: "Проба", children: napravi });

    expect(isValidElement(element)).toBe(true);
    expect(napravi).not.toHaveBeenCalled();
  });

  it("приема и готови деца, без функция", () => {
    const element = Pazi({ chast: "Проба", children: "готово" });

    expect(isValidElement(element)).toBe(true);
  });

  it("рисува здравата част както е, без нито един елемент в повече", () => {
    const html = renderToStaticMarkup(<Pazi chast="Проба">{() => <p>вътре</p>}</Pazi>);

    expect(html).toBe("<p>вътре</p>");
  });

  it("в браузъра пада само счупената част: надпис на нейно място, съседите стоят", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <div>
        <p>преди</p>
        <Pazi chast="Фактури">
          {() => {
            throw new Error("счупено смятане");
          }}
        </Pazi>
        <Pazi chast="Здрава">{() => <p>здрава част</p>}</Pazi>
        <p>след</p>
      </div>,
    );

    expect(screen.getByRole("status").textContent).toContain("Частта „Фактури“ не се зареди.");
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByText("преди")).toBeTruthy();
    expect(screen.getByText("здрава част")).toBeTruthy();
    expect(screen.getByText("след")).toBeTruthy();
  });

  it("„Опитай пак“ рисува частта отново, когато причината е минала", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let schupeno = true;

    render(
      <Pazi chast="Фактури">
        {() => {
          if (schupeno) throw new Error("за малко");
          return <p>фактурите</p>;
        }}
      </Pazi>,
    );
    expect(screen.getByRole("status")).toBeTruthy();

    schupeno = false;
    fireEvent.click(screen.getByRole("button", { name: "Опитай пак" }));

    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByText("фактурите")).toBeTruthy();
  });

  it("на сървъра грешката стига до Suspense-а на страницата, не събаря отговора", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    const html = renderToStaticMarkup(
      <Suspense fallback={<p>зареждам</p>}>
        <p>старо</p>
        <Pazi chast="Фактури">
          {() => {
            throw new Error("счупено смятане");
          }}
        </Pazi>
      </Suspense>,
    );

    // Сървърът праща резервата на страницата, а браузърът я рисува сам (там хваща границата).
    expect(html).toContain("зареждам");
  });
});
