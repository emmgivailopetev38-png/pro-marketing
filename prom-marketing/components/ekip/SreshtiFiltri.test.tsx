import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { SreshtiFiltri } from "./SreshtiFiltri";
import { chipove, type SreshtaZaFiltar } from "@/lib/team/sreshti-filtar-rules";

const sezer = { vid: "chovek", param: "sezer-durmush", ime: "Сезер Дурмуш", memberId: "afaa6e3d" } as const;
const sam = { vid: "sam", param: "sam", ime: "Сам", memberId: null } as const;
const red = (buker: SreshtaZaFiltar["buker"], produkt: SreshtaZaFiltar["produkt"]): SreshtaZaFiltar => ({
  buker,
  produkt,
  izhod: null,
  predstoi: true,
  neVdigna: false,
});

describe("SreshtiFiltri · чиповете в „💜 Срещите“ (Сезер, 09.12.2026)", () => {
  const rows = [red(sezer, "ai_avtomatizacii"), red(sezer, "programa"), red(sam, "programa")];
  const chips = chipove(rows, { bk: "moi", pr: null, st: "predstoyashti" }, { moi: "sezer-durmush", as: null });

  it("три реда, всеки чип е линк с броя си; избраният е отбелязан", () => {
    render(<SreshtiFiltri chips={chips} pokazani={2} izchisti="/ekip?vid=sreshti" />);
    expect(screen.getByRole("group", { name: "Кой я букна" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "За какво е" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Как е минала" })).toBeTruthy();
    const moi = screen.getByRole("link", { name: /👤 Букнати от мен/ });
    expect(moi.getAttribute("aria-current")).toBe("true");
    expect(moi.textContent).toContain("2");
    const b2b = screen.getByRole("link", { name: /🏢 AI автоматизации/ });
    expect(b2b.getAttribute("href")).toBe("/ekip?vid=sreshti&bk=moi&pr=b2b");
    expect(b2b.textContent).toContain("1");
    expect(b2b.className).toContain("min-h-11"); // пръст на телефона
  });

  it("„✕ изчисти филтрите“ — само когато има избрани филтри", () => {
    const { rerender } = render(<SreshtiFiltri chips={chips} pokazani={2} izchisti="/ekip?vid=sreshti" />);
    expect(screen.getByRole("link", { name: /изчисти филтрите/ }).getAttribute("href")).toBe("/ekip?vid=sreshti");
    rerender(<SreshtiFiltri chips={chips} pokazani={2} izchisti={null} />);
    expect(screen.queryByRole("link", { name: /изчисти филтрите/ })).toBeNull();
  });
});
