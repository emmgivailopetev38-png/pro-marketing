import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

vi.mock("@/lib/analytics/track", () => ({ track: vi.fn() }));
// стар раздел след нов деплой: файлът на прозореца вече го няма
vi.mock("./ChatProzorec", () => {
  throw new Error("Failed to fetch dynamically imported module");
});

import { ChatWidget } from "./ChatWidget";

it("не се ли зареди прозорецът, човек вижда телефона", async () => {
  render(<ChatWidget />);
  fireEvent.click(screen.getByRole("button", { name: "Отвори чата" }));
  expect(await screen.findByText(/Чатът не се зареди/)).toBeInTheDocument();
  expect(screen.getByRole("link")).toHaveAttribute("href", expect.stringMatching(/^tel:/));
  fireEvent.click(screen.getByRole("button", { name: "Затвори чата" }));
  expect(screen.queryByText(/Чатът не се зареди/)).toBeNull();
});
