// Екраните: превключвателят на класа сменя марките, сметката и таблото.

import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import { InteriorDemo } from "./InteriorDemo";

beforeAll(() => {
  // jsdom няма тези; демото само ги пита.
  window.matchMedia ??= ((q: string) => ({
    matches: false,
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  window.scrollTo = () => {};
  Element.prototype.scrollTo ??= function () {};
});

function kam(ime: string) {
  const nav = screen.getByRole("navigation", { name: "Екраните на агента" });
  fireEvent.click(within(nav).getByText(ime));
}

describe("демо Илиян: екраните", () => {
  it("класът сменя марките, сметката и таблото", () => {
    render(<InteriorDemo />);

    kam("Марки");
    expect(screen.getByText("Toni Bart")).toBeTruthy();
    expect(screen.getByText("Подреждането по клас и съответствието с нивата ти са примерни. В системата ги задаваш ти.")).toBeTruthy();
    const kronospan = screen.getByText("Kronospan").closest("div") as HTMLElement;
    expect(within(kronospan).getByText("✓ в проекта сега")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Premium/ }));
    const egger = screen.getByText("Egger").closest("div") as HTMLElement;
    expect(within(egger).getByText("✓ в проекта сега")).toBeTruthy();

    kam("Табло");
    expect(screen.getByText("Цветова палитра")).toBeTruthy();
    expect(screen.getByText("по индивидуален проект")).toBeTruthy();
    const tablo = () => within(screen.getByRole("article"));
    expect(tablo().getByText("Blum")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Essential/ }));
    expect(tablo().getByText("Балкан Юг")).toBeTruthy();

    // „Organic Modern“: артикулите от таблото му в Premium
    fireEvent.click(screen.getAllByRole("button", { name: /Organic Modern/ })[0]);
    fireEvent.click(screen.getByRole("button", { name: /Premium/ }));
    expect(screen.getAllByText(/Cotton Beige/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Nature Travertino Cream/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Linea 1/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/сглобен по таблото ти STYLE 06/).length).toBeGreaterThan(0);

    expect(tablo().getByText(/Natural Plaster/)).toBeTruthy();

    kam("Сметка");
    expect(screen.getByText(/Общо за „Organic Modern“ · Premium/)).toBeTruthy();
  });
});
