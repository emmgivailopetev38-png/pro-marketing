import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import type { ZatoplyashtLink } from "@/lib/team/zatoplyane-rules";
import { ZatopliBtn, ZatoplyaneDobavi, ZatoplyaneSpisak, zabraviZatoplyane } from "./Zatoplyane";

const LINKOVE: ZatoplyashtLink[] = [
  { id: "a1", ime: "🎥 Кати · психолог", url: "https://promarketing.pw/otzivi/video/kati.mp4", koga: "„Ще стане ли при мен?“", kategoriya: "otzivi", red: 1, dobavil: null },
  { id: "b2", ime: "📄 Доказателствата", url: "https://promarketing.pw/bezplatno/dokazatelstvata.pdf", koga: "„Кой е Ивайло?“", kategoriya: "dokazatelstva", red: 1, dobavil: "Сезер" },
];

const box = vi.hoisted(() => ({ list: vi.fn(), dobavi: vi.fn() }));
vi.mock("@/app/ekip/materiali/actions", () => ({
  zatoplyaneListAction: box.list,
  zatoplyaneDobaviAction: box.dobavi,
  zatoplyaneSkriiAction: vi.fn(async () => ({ ok: true, message: "Скрито" })),
}));

const writeText = vi.fn<(t: string) => Promise<void>>(async () => {});

beforeEach(() => {
  zabraviZatoplyane();
  writeText.mockClear();
  box.list.mockReset();
  box.list.mockResolvedValue({ ok: true, linkove: LINKOVE });
  box.dobavi.mockReset();
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
});

describe("списъкът с затоплящи материали", () => {
  it("„💬 Копирай със съобщение“ — малкото име, линкът на отделен ред и подписът", async () => {
    render(<ZatoplyaneSpisak linkove={LINKOVE} ime="Иван Петров" kompakten />);
    fireEvent.click(screen.getByRole("button", { name: "„ти“" }));
    fireEvent.click(screen.getByRole("button", { name: /Копирай със съобщение: 🎥 Кати/ }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    const lines = writeText.mock.calls[0][0].split("\n");
    expect(lines[0]).toMatch(/^Здравей, Иван! /);
    expect(lines[1]).toBe("https://promarketing.pw/otzivi/video/kati.mp4");
    expect(lines[2]).toBe("🌐 promarketing.pw");
    expect(await screen.findByText("✓ Копирано")).toBeInTheDocument();
  });

  it("„📋 Копирай линка“ копира само линка; „Вие“ сменя съобщението", async () => {
    render(<ZatoplyaneSpisak linkove={LINKOVE} ime="мария" kompakten />);
    fireEvent.click(screen.getByRole("button", { name: /Копирай линка: 📄 Доказателствата/ }));
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith("https://promarketing.pw/bezplatno/dokazatelstvata.pdf"));
    fireEvent.click(screen.getByRole("button", { name: "„Вие“" }));
    fireEvent.click(screen.getByRole("button", { name: /Копирай със съобщение: 📄 Доказателствата/ }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(2));
    expect(writeText.mock.calls[1][0]).toMatch(/^Здравейте, Мария! Пращам Ви/);
    fireEvent.click(screen.getByRole("button", { name: "„ти“" }));
  });

  it("името се поправя на ръка (галеното)", async () => {
    render(<ZatoplyaneSpisak linkove={LINKOVE} ime="Тодор Иванов" kompakten />);
    fireEvent.change(screen.getByLabelText("Името на човека в съобщението"), { target: { value: "Тошо" } });
    fireEvent.click(screen.getByRole("button", { name: /Копирай със съобщение: 🎥 Кати/ }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0][0]).toMatch(/^Здравей(те)?, Тошо! /);
  });

  it("филтърът по категория", () => {
    render(<ZatoplyaneSpisak linkove={LINKOVE} kompakten />);
    expect(screen.getByText("🎥 Кати · психолог")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /📊 Доказателства · 1/ }));
    expect(screen.queryByText("🎥 Кати · психолог")).not.toBeInTheDocument();
    expect(screen.getByText("📄 Доказателствата")).toBeInTheDocument();
  });

  it("в „Материали“: празните категории канят да се добави линк; „Скрий“ — само с право", () => {
    const { rerender } = render(<ZatoplyaneSpisak linkove={LINKOVE} />);
    expect(screen.getAllByText(/Добави първия/).length).toBe(3);
    expect(screen.getByText("добави Сезер")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Скрий/ })).not.toBeInTheDocument();
    rerender(<ZatoplyaneSpisak linkove={LINKOVE} mozheDaSkriva />);
    expect(screen.getAllByRole("button", { name: /Скрий/ })).toHaveLength(2);
  });
});

describe("„🔥 Затопли“ в картата", () => {
  it("зарежда списъка при първото отваряне и пише името от картата", async () => {
    render(<ZatopliBtn ime="Hristo Hristov" />);
    expect(box.list).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Затопли/ }));
    expect(await screen.findByText("🎥 Кати · психолог")).toBeInTheDocument();
    expect(box.list).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Името на човека в съобщението")).toHaveValue("Hristo");
  });

  it("второ отваряне — от паметта, без ново четене", async () => {
    const first = render(<ZatopliBtn ime="Ана" />);
    fireEvent.click(screen.getByRole("button", { name: /Затопли/ }));
    await screen.findByText("🎥 Кати · психолог");
    first.unmount();
    render(<ZatopliBtn ime="Ана" />);
    fireEvent.click(screen.getByRole("button", { name: /Затопли/ }));
    expect(screen.getByText("🎥 Кати · психолог")).toBeInTheDocument();
    expect(box.list).toHaveBeenCalledTimes(1);
  });

  it("без право или грешка — казва го и дава „Опитай пак“", async () => {
    box.list.mockResolvedValueOnce({ ok: false, error: "Затоплящите материали са за екипа по продажбите." });
    render(<ZatopliBtn ime="Ана" />);
    fireEvent.click(screen.getByRole("button", { name: /Затопли/ }));
    expect(await screen.findByText(/за екипа по продажбите/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Опитай пак/ }));
    expect(await screen.findByText("🎥 Кати · психолог")).toBeInTheDocument();
    expect(box.list).toHaveBeenCalledTimes(2);
  });

  it("празен списък — подсказва къде се добавя", async () => {
    box.list.mockResolvedValueOnce({ ok: true, linkove: [] });
    render(<ZatopliBtn ime="Ана" />);
    fireEvent.click(screen.getByRole("button", { name: /Затопли/ }));
    expect(await screen.findByText(/Още няма затоплящи материали/)).toBeInTheDocument();
  });
});

describe("„➕ Добави линк“", () => {
  function popalni() {
    fireEvent.click(screen.getByRole("button", { name: /Добави линк/ }));
    fireEvent.change(screen.getByLabelText(/Заглавие/), { target: { value: "🎥 Отзив · Мария" } });
    fireEvent.change(screen.getByLabelText(/Линкът/), { target: { value: "https://example.com/v.mp4" } });
    fireEvent.change(screen.getByLabelText(/Категория/), { target: { value: "otzivi" } });
    fireEvent.change(screen.getByLabelText(/Кога да го пратиш/), { target: { value: "„Ще стане ли при мен?“" } });
  }

  it("при грешка написаното остава в полетата", async () => {
    box.dobavi.mockResolvedValueOnce({ ok: false, error: "Този линк вече е в списъка." });
    render(<ZatoplyaneDobavi />);
    popalni();
    fireEvent.click(screen.getByRole("button", { name: "➕ Добави" }));
    expect(await screen.findByText("Този линк вече е в списъка.")).toBeInTheDocument();
    const fd = box.dobavi.mock.calls[0][1] as FormData;
    expect(Object.fromEntries(fd)).toEqual({ ime: "🎥 Отзив · Мария", url: "https://example.com/v.mp4", kategoriya: "otzivi", koga: "„Ще стане ли при мен?“" });
    expect(screen.getByLabelText(/Линкът/)).toHaveValue("https://example.com/v.mp4");
  });

  it("при успех — съобщението и празни полета", async () => {
    box.dobavi.mockResolvedValueOnce({ ok: true, message: "Добавено в „⭐ Отзиви“." });
    render(<ZatoplyaneDobavi />);
    popalni();
    fireEvent.click(screen.getByRole("button", { name: "➕ Добави" }));
    expect(await screen.findByText(/Добавено в „⭐ Отзиви“/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText(/Линкът/)).toHaveValue(""));
  });
});
