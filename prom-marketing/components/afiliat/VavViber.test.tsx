import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GOST, NACHALO, pomoshtnik, type Kontekst } from "@/lib/afiliat/pomoshtnik";
import { kakVavViber, VIBER_NAI_DALAG } from "@/lib/afiliat/link";
import { VavViber } from "./VavViber";

const DALAG = `${"а".repeat(VIBER_NAI_DALAG)}\nhttps://promarketing.pw/r/abc`;
const s = (x: object) => vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { share: undefined, ...x }));
const klik = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  klik.mockClear();
});

describe("Viber не реже готовия текст", () => {
  it("къс: предава се направо", () => {
    s({});
    render(<VavViber tekst="Здравей!" klas="x" nadpis="Viber" />);
    expect(screen.getByRole("link", { name: "Viber" })).toHaveAttribute("href", expect.stringMatching(/^viber:\/\/forward/));
    expect(kakVavViber("а".repeat(VIBER_NAI_DALAG), true)).toBe("napravo");
  });

  it("дълъг на телефон: през менюто, с целия текст", () => {
    const share = vi.fn().mockResolvedValue(undefined);
    s({ share });
    render(<VavViber tekst={DALAG} klas="x" nadpis="Viber" />);
    fireEvent.click(screen.getByRole("button", { name: "Прати във Viber" }));
    expect(share).toHaveBeenCalledWith({ text: DALAG });
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("дълъг на компютър: копира целия и чак тогава отваря Viber", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    s({ clipboard: { writeText } });
    render(<VavViber tekst={DALAG} klas="x" nadpis="Viber" />);
    fireEvent.click(screen.getByRole("button", { name: "Копирай и отвори Viber" }));
    expect(await screen.findByText("Текстът е копиран, постави го в чата")).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(DALAG);
    expect(klik).toHaveBeenCalledTimes(1);
  });

  it("не се ли копира, Viber не се отваря", async () => {
    s({ clipboard: { writeText: vi.fn().mockRejectedValue(new Error("не")) } });
    render(<VavViber tekst={DALAG} klas="x" nadpis="Viber" />);
    fireEvent.click(screen.getByRole("button", { name: "Копирай и отвори Viber" }));
    expect(await screen.findByText("Маркирай го и го копирай")).toBeInTheDocument();
    expect(klik).not.toHaveBeenCalled();
  });

  it("нито една дълга карта от темите не минава през viber://forward", () => {
    s({});
    const k: Kontekst = { ...GOST, vlyazal: true, ime: "Мария", linkPrezentacia: "https://promarketing.pw/r/abc", linkNachalo: "https://promarketing.pw/r/abd" };
    const karti = pomoshtnik.vsichkiTemi.flatMap((g) => g.temi).flatMap((t) => pomoshtnik.otgovori({ kam: t.kluch }, NACHALO, k).blokove).filter((b) => b.vid === "gotov" && b.kanal === "chat");
    let dalgi = 0;
    for (const b of karti) {
      if (b.vid !== "gotov" || b.tekst.length <= VIBER_NAI_DALAG) continue;
      dalgi += 1;
      const { container } = render(<VavViber tekst={b.tekst} klas="x" nadpis="Viber" />);
      expect(container.querySelector('a[href^="viber://forward"]'), b.ime).toBeNull();
    }
    expect(dalgi).toBeGreaterThan(3);
  });
});
