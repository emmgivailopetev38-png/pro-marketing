import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obrazec } from "@/lib/dogovori/obrazci";
import { PRIMEREN_KONTEKST, primerDanni } from "@/lib/dogovori/obrazci/primer";
import { sglobiDogovor } from "@/lib/dogovori/podgotovka-rules";
import { DogovorTekst } from "./DogovorTekst";
import { OtkazForma } from "./OtkazForma";
import { OtvorenMayak } from "./OtvorenMayak";
import { PodpisForma } from "./PodpisForma";
import { greshkiPodpis } from "./podpis-rules";
import { vazhnotoNakratko } from "./tekst-rules";

const d = vi.hoisted(() => ({ kod: vi.fn(), podpis: vi.fn(), otkaz: vi.fn() }));
vi.mock("@/app/dogovor/[token]/actions", () => ({ poiskaiKodAction: d.kod, podpishiAction: d.podpis, otkazhiAction: d.otkaz, nePodpisvamAction: vi.fn() }));

const g = sglobiDogovor(obrazec("akademia_fl"), primerDanni(obrazec("akademia_fl"), "fizichesko_lice"), PRIMEREN_KONTEKST);
const S = [
  { klyuch: "tekst", tekst: "Прочетох договора", zadalzhitelno: true },
  { klyuch: "referencia", tekst: "Може да ме посочите", zadalzhitelno: false },
];
const forma = (organizacia = true) => render(<PodpisForma token="t" tekst_sha256="s" saglasia={S} organizacia={organizacia} predlozhi={{ ime: "Иван Примеров", dlazhnost: "управител" }} imeil="i***@example.com" buton="Подписвам договора" danni="Какво се записва" />);
const klik = (ime: string | RegExp) => act(async () => void fireEvent.click(screen.getByRole("button", { name: ime })));

beforeEach(() => {
  d.kod.mockReset().mockResolvedValue({ ok: true, imeil: "i***@example.com", minuti: 10 });
  d.podpis.mockReset().mockResolvedValue({ ok: true });
  d.otkaz.mockReset().mockResolvedValue({ ok: true, chaka: false });
});
afterEach(() => void vi.useRealTimers());

describe("текстът", () => {
  it("„Важното накратко“ е от договора и стига до чл. 1", () => {
    const t = JSON.stringify(vazhnotoNakratko(g.blokove));
    for (const x of ["Какво купувате", "Колко струва", "Право на отказ"]) expect(t).toContain(x);
    expect(vazhnotoNakratko(g.blokove).every((b) => b.vid === "tochka" || b.vid === "abzac")).toBe(true);
    expect(vazhnotoNakratko([])).toEqual([]);
  });
  it("написаното от човек излиза като текст, не като HTML", () => {
    const { container } = render(<DogovorTekst blokove={[{ vid: "abzac", tekst: "<img src=x onerror=alert(1)>" }]} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain("<img src=x");
  });
});

describe("подписът", () => {
  it("никоя отметка не е отметната и без задължителната не тръгва код", async () => {
    forma();
    for (const x of screen.getAllByRole("checkbox")) expect(x).not.toBeChecked();
    await klik("Пратете ми код");
    expect(d.kod).not.toHaveBeenCalled();
    expect(screen.getByRole("checkbox", { name: /Прочетох/ })).toHaveFocus();
    expect(screen.getByText("Отбележете, за да продължите")).toBeInTheDocument();
  });
  it("код → подпис; „прати пак“ чака 60 s", async () => {
    vi.useFakeTimers();
    forma();
    expect(screen.getByRole("button", { name: "Подписвам договора" })).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: /Прочетох/ }));
    await klik("Пратете ми код");
    expect(screen.getByRole("button", { name: /Нов код след/ })).toBeDisabled();
    await act(async () => void vi.advanceTimersByTime(61_000));
    expect(screen.getByRole("button", { name: "Пратете ми нов код" })).toBeEnabled();
    fireEvent.change(screen.getByLabelText("Кодът от имейла"), { target: { value: "12 34-56" } });
    await klik("Подписвам договора");
    expect(d.podpis).toHaveBeenCalledWith({ token: "t", tekst_sha256: "s", ime: "Иван Примеров", dlazhnost: "управител", saglasia: { tekst: true, referencia: false }, kod: "123456" });
    expect(screen.getByRole("button", { name: "Подписано" })).toBeDisabled();
  });
  it("промяна след кода иска нов код; друг човек избира качество", async () => {
    vi.useFakeTimers();
    forma();
    fireEvent.click(screen.getByRole("checkbox", { name: /Прочетох/ }));
    await klik("Пратете ми код");
    expect(d.kod).toHaveBeenCalledWith({ token: "t", tekst_sha256: "s", ime: "Иван Примеров", dlazhnost: "управител", saglasia: { tekst: true, referencia: false }, kachestvo: null });
    fireEvent.change(screen.getByDisplayValue("Иван Примеров"), { target: { value: "Петър Другов" } });
    expect(screen.getByRole("button", { name: "Подписвам договора" })).toBeDisabled();
    expect(screen.getByText(/затова е нужен нов код/)).toBeInTheDocument();
    await act(async () => void vi.advanceTimersByTime(61_000));
    await klik(/Пратете ми/);
    expect(d.kod).toHaveBeenCalledTimes(1);
    fireEvent.change(screen.getByLabelText("Подписвам като"), { target: { value: "palnomoshtnik" } });
    fireEvent.change(screen.getByLabelText("Дата на пълномощното"), { target: { value: "2026-12-01" } });
    await klik(/Пратете ми/);
    expect(d.kod).toHaveBeenLastCalledWith(expect.objectContaining({ ime: "Петър Другов", kachestvo: { vid: "palnomoshtnik", data: "2026-12-01" } }));
  });
  it("грешният код се показва под полето и формата остава", async () => {
    d.podpis.mockResolvedValue({ ok: false, greshka: "Кодът не е верен.", poleta: { kod: "Грешен код" } });
    forma(false);
    expect(screen.queryByLabelText("Длъжност")).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: /Прочетох/ }));
    await klik("Вече имам код");
    fireEvent.change(screen.getByLabelText("Кодът от имейла"), { target: { value: "111111" } });
    await klik("Подписвам договора");
    expect(screen.getByLabelText("Кодът от имейла")).toHaveAccessibleDescription("Грешен код");
    expect(screen.getByRole("alert")).toHaveTextContent("Кодът не е верен.");
  });
  it("правилата: име и фамилия, длъжност само за организация", () => {
    expect(greshkiPodpis({ ime: "Иван", dlazhnost: "", saglasia: { tekst: true } }, { organizacia: true, saglasia: S })).toEqual({ ime: expect.any(String), dlazhnost: expect.any(String) });
    expect(greshkiPodpis({ ime: "Иван Петров", dlazhnost: "", saglasia: { tekst: true } }, { organizacia: false, saglasia: S })).toEqual({});
  });
});

it("отказът на потребителя минава през екран за потвърждение", async () => {
  render(<OtkazForma token="t" nomer="Д-2026-001" posleden_den="07.01.2027 г." ime="Иван Примеров" butoni={{ otvori: "Откажете се от договора тук", potvardi: "Потвърждавам отказа" }} />);
  await klik("Откажете се от договора тук");
  expect(d.otkaz).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Имейл за потвърждението"), { target: { value: "a@example.com" } });
  await klik("Потвърждавам отказа");
  expect(d.otkaz).toHaveBeenCalledWith({ token: "t", ime: "Иван Примеров", imeil: "a@example.com" });
});

it("неприет отказ не изчезва: човекът вижда, че изявлението е получено", async () => {
  d.otkaz.mockResolvedValue({ ok: true, chaka: true });
  render(<OtkazForma token="t" nomer="Д-2026-001" posleden_den="07.01.2027 г." ime="Петър Другов" butoni={{ otvori: "Откажете се от договора тук", potvardi: "Потвърждавам отказа" }} />);
  await klik("Откажете се от договора тук");
  await klik("Потвърждавам отказа");
  expect(screen.getByRole("status")).toHaveTextContent("Получихме изявлението Ви");
});

it("маякът чака 2 s и не тръгва, ако страницата е затворена преди това", () => {
  vi.useFakeTimers();
  const f = vi.fn().mockResolvedValue(new Response());
  vi.stubGlobal("fetch", f);
  render(<OtvorenMayak token="t" />).unmount();
  vi.advanceTimersByTime(3000);
  expect(f).not.toHaveBeenCalled();
  render(<OtvorenMayak token="t" />);
  vi.advanceTimersByTime(2100);
  expect(f).toHaveBeenCalledTimes(1);
  vi.unstubAllGlobals();
});
