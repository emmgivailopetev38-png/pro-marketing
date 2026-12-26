import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { OTZIVI_KARTI, tekstZaKopirane, type OtzivKarta } from "@/lib/site/otzivi-karti";
import { OtziviKarti } from "./OtziviKarti";

const KARTI: OtzivKarta[] = [
  { ...OTZIVI_KARTI[0], id: "a", vazrazhenie: "skapo", usluga: "crm", zaglavie: "под две минути", tekst: "Сведено до под две минути.", video: "stroitel-00-otziv" },
  { ...OTZIVI_KARTI[0], id: "b", vazrazhenie: "shte_pomislya", usluga: "video", vid: "reakcia", zaglavie: "трябва ми", tekst: "Супер, трябва ми.", video: null },
];
const writeText = vi.fn<(t: string) => Promise<void>>(async () => {});

beforeEach(() => {
  writeText.mockClear();
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
});

describe("⭐ Отзиви по възражение", () => {
  it("тръгва от „Топ 10“; бутони само за възражения с карта", () => {
    render(<OtziviKarti karti={KARTI} />);
    expect(screen.getByRole("button", { name: "⭐ Топ 10" })).toHaveAttribute("aria-pressed", "true");
    const red = within(screen.getByRole("group", { name: "Какво каза човекът" }));
    expect(red.getAllByRole("button").map((b) => b.textContent)).toEqual(["⭐ Топ 10", "Скъпо е · 1", "Ще помисля · 1"]);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("бутонът по възражение, услугата и търсенето стесняват; празното състояние подсказва", () => {
    render(<OtziviKarti karti={KARTI} />);
    fireEvent.click(screen.getByRole("button", { name: "Скъпо е · 1" }));
    expect(screen.getByText("под две минути")).toBeInTheDocument();
    expect(screen.queryByText("трябва ми")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Видео и мрежи · 1" }));
    expect(screen.getByText("Няма карта за това. Пробвай „Топ 10“.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Видео и мрежи · 1" }));
    fireEvent.click(screen.getByRole("button", { name: "⭐ Топ 10" }));
    fireEvent.change(screen.getByLabelText("Търси по дума"), { target: { value: "ТРЯБВА" } });
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("копира готовото съобщение; линк към клипа само когато има клип", async () => {
    render(<OtziviKarti karti={KARTI} />);
    fireEvent.click(screen.getByRole("button", { name: "Копирай отзива: под две минути" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(tekstZaKopirane(KARTI[0])));
    expect(await screen.findByText("Копирано ✓")).toBeInTheDocument();
    const linkove = screen.getAllByRole("link", { name: "▶ Виж клипа" });
    expect(linkove).toHaveLength(1);
    expect(linkove[0]).toHaveAttribute("href", "/otzivi/sreshti/stroitel-00-otziv");
    expect(linkove[0]).toHaveAttribute("target", "_blank");
  });
});
