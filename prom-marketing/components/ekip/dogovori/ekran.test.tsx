import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { nachalniDanni } from "@/lib/dogovori/podgotovka-rules";
import { obrazec } from "@/lib/dogovori/obrazci";
import { pratiHarti } from "./Deistvia";
import { Forma } from "./Forma";
import { Izprashtane } from "./Izprashtane";
import { type RedSpisak, Spisak } from "./Spisak";

const d = vi.hoisted(() => ({ izprati: vi.fn(), predai: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }) }));
vi.mock("@/app/ekip/dogovori/actions", () => ({ izpratiAction: d.izprati, predaiAction: d.predai, anuliraiAction: vi.fn(), udalzhiAction: vi.fn(), zameniAction: vi.fn(), zapaziChernovaAction: vi.fn(), tarsiKartoniAction: vi.fn() }));
const klik = (ime: string | RegExp) => act(async () => void fireEvent.click(screen.getByRole("button", { name: ime })));
beforeEach(() => {
  d.izprati.mockReset().mockResolvedValue({ ok: true });
  d.predai.mockReset().mockResolvedValue({ ok: true });
});
const IZPR = { id: "x", versia: "v1", prechka: null, predstavlyavasht: "Иван Примеров", imeil: "k@example.com", sverka: "savpada", dnes: "2026-12-24", eSobstvenik: false, predaden_na: null } as const;
const zaedno = () => fireEvent.change(screen.getByLabelText("Начин на представляване"), { target: { value: "zaedno" } });

describe("„Готов за подпис“", () => {
  it("натиснат рано, казва какво остава и отваря първото поле; каналът е по желание", async () => {
    render(<Izprashtane {...IZPR} />);
    await klik("Готов за подпис");
    expect(d.izprati).not.toHaveBeenCalled();
    expect(screen.getByText(/^Остава: прочети договора/)).toHaveTextContent("проверката в регистъра, начин на представляване");
    const [prochetoh, registar] = screen.getAllByRole("checkbox");
    expect(prochetoh).toHaveFocus();
    fireEvent.click(prochetoh);
    fireEvent.click(registar);
    fireEvent.change(screen.getByLabelText("Начин на представляване"), { target: { value: "podelno" } });
    await klik("Готов за подпис");
    expect(d.izprati).toHaveBeenCalledWith("x", 14, { registar: { data: "2026-12-24", nachin: "podelno" }, adres: null, kanal_link: null }, "v1");
  });
  it("„само заедно“: търговецът предава на Ивайло, а Ивайло го изпраща за подпис на хартия", async () => {
    const { unmount } = render(<Izprashtane {...IZPR} />);
    zaedno();
    expect(screen.queryByRole("button", { name: "Готов за подпис" })).toBeNull();
    await klik("Предай на Ивайло");
    expect(d.predai).toHaveBeenCalledWith("x", "zaedno");
    unmount();
    render(<Izprashtane {...IZPR} eSobstvenik />);
    for (const x of screen.getAllByRole("checkbox")) fireEvent.click(x);
    zaedno();
    expect(screen.getByText(/само за подпис на хартия/)).toBeInTheDocument();
    await klik("Готов за подпис");
    expect(d.izprati).toHaveBeenCalledWith("x", 14, expect.objectContaining({ registar: { data: "2026-12-24", nachin: "zaedno" } }), "v1");
  });
});

it("скан: 413 е „над 4 MB“, страница за грешка не е „няма връзка“, а прекъсната мрежа хвърля", async () => {
  const f = vi.fn();
  vi.stubGlobal("fetch", f);
  const forma = document.createElement("form");
  f.mockResolvedValueOnce(new Response("x", { status: 413 }));
  expect(await pratiHarti("x", forma)).toMatchObject({ greshka: expect.stringContaining("4 MB") });
  f.mockResolvedValueOnce(new Response("<html>", { status: 500 }));
  expect(await pratiHarti("x", forma)).toEqual({ ok: false, greshka: "Не стана, опитай пак след минута." });
  f.mockResolvedValueOnce(Response.json({ ok: false, greshka: "Вече е отбелязан" }, { status: 409 }));
  expect(await pratiHarti("x", forma)).toEqual({ ok: false, greshka: "Вече е отбелязан" });
  f.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  await expect(pratiHarti("x", forma)).rejects.toThrow();
  vi.unstubAllGlobals();
});

it("списъкът: анулираните са скрити, търсенето намира и тях", () => {
  const r = (id: string, klient: string, status: RedSpisak["status"]): RedSpisak => ({ id, nomer: `Д-${id}`, obrazec: "Договор", klient, status, zamenen: false, cena_kraina: null, cena_mesechno: null, gotova: false, chaka_ivailo: false, otkaz_chaka: false, adres: null, smenen: false, data: "", chiy: null, moga: false });
  render(<Spisak dnes="2026-12-24" eSobstvenik redove={[r("1", "Алфа ООД", "izpraten"), r("2", "Бета ООД", "anuliran")]} />);
  expect(screen.queryByText("Бета ООД")).toBeNull();
  fireEvent.click(screen.getByRole("checkbox", { name: /Покажи и анулираните/ }));
  expect(screen.getByText("Бета ООД")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: /Покажи и анулираните/ }));
  fireEvent.change(screen.getByLabelText("Търси по клиент или номер"), { target: { value: "бета" } });
  expect(screen.getByText("Бета ООД")).toBeInTheDocument();
  expect(screen.queryByText("Алфа ООД")).toBeNull();
});

it("предаден договор: търговецът само го отваря, Ивайло го изпраща", () => {
  const r: RedSpisak = { id: "1", nomer: "Д-1", obrazec: "Договор", klient: "Алфа ООД", status: "chernova", zamenen: false, cena_kraina: null, cena_mesechno: null, gotova: true, chaka_ivailo: true, otkaz_chaka: false, adres: null, smenen: false, data: "", chiy: null, moga: true };
  const { rerender } = render(<Spisak dnes="2026-12-24" eSobstvenik={false} redove={[r]} />);
  expect(screen.getByRole("link", { name: "Отвори" })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Изпрати" })).toBeNull();
  rerender(<Spisak dnes="2026-12-24" eSobstvenik redove={[r]} />);
  expect(screen.getByRole("link", { name: "Изпрати" })).toBeInTheDocument();
});

it("формата пита преди затваряне само при незаписани промени", () => {
  render(<Forma vid="sistema" id={null} nachalo={nachalniDanni(obrazec("sistema"))} karton={null} offer_id={null} eSobstvenik={false} />);
  const zatvori = () => {
    const e = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(e);
    return e.defaultPrevented;
  };
  expect(zatvori()).toBe(false);
  fireEvent.change(document.querySelector('[data-pole="klient_ime"]')!, { target: { value: "Примерна фирма" } });
  expect(zatvori()).toBe(true);
});
