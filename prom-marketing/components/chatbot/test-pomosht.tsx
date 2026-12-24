/* Общото за тестовете на прозореца. Всеки тестов файл сам подменя базата, track и календара (vi.mock). */
import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { ChatWidget } from "./ChatWidget";

export const DNEVNIK = "/api/chatbot/message";
export const LIID = "/api/leads/submit";

export const fetchMock = vi.fn();
export const zayavki = (adres: string) =>
  fetchMock.mock.calls.filter(([a]) => a === adres).map(([, o]) => JSON.parse((o as RequestInit).body as string));

/** За beforeEach: празна памет и мрежа, която никога не отговаря (чатът не бива да зависи от нея). */
export function nachisto() {
  localStorage.clear();
  sessionStorage.clear();
  vi.clearAllMocks();
  // matchMedia от предишния тест не бива да остава
  vi.unstubAllGlobals();
  fetchMock.mockReset().mockImplementation(() => new Promise(() => {}));
  vi.stubGlobal("fetch", fetchMock);
}

export async function otvori() {
  render(<ChatWidget />);
  fireEvent.click(screen.getByRole("button", { name: "Отвори чата" }));
  return screen.findByRole("dialog", { name: /ProMarketing/ });
}
export function pitai(tekst: string) {
  fireEvent.change(screen.getByLabelText("Напиши въпрос"), { target: { value: tekst } });
  fireEvent.click(screen.getByRole("button", { name: "Изпрати" }));
}
export async function popalniForma(ime: string, telefon: string) {
  fireEvent.change(await screen.findByLabelText("Име"), { target: { value: ime } });
  fireEvent.change(screen.getByLabelText("Телефон"), { target: { value: telefon } });
  return screen.getByRole("button", { name: "Обадете ми се" });
}
/** Отворена форма от бутона под отговора. */
export async function doForma() {
  await otvori();
  pitai("цена");
  fireEvent.click(await screen.findByRole("button", { name: "Остави телефон" }));
}
/** Лийд, на който тестът отговаря, когато поиска. */
export function visyashtLiid(): (stana: boolean) => void {
  let potvardi: (r: unknown) => void = () => {};
  fetchMock.mockImplementation((a: string) => new Promise((r) => { if (a === LIID) potvardi = r; }));
  return (stana) => potvardi({ ok: stana, json: async () => ({ ok: stana }) });
}
