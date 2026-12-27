/* Пробата в админа с ИСТИНСКАТА база и обвивка: вижда се същото, което би видял посетителят. */
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chat } from "@/lib/chatbot/gotovi";
import { KLUCH_OTKAZ } from "@/lib/chatbot/gotovi/sled-otkaz";
import { ProbvaiVapros } from "./ProbvaiVapros";

const fetchMock = vi.fn();
beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  window.sessionStorage.clear();
  window.localStorage.clear();
  render(<ProbvaiVapros />);
});
afterEach(() => {
  // без мрежа и без следа в браузъра: истинският чат на същия компютър не бива да се променя
  expect(fetchMock).not.toHaveBeenCalled();
  expect(window.sessionStorage.length + window.localStorage.length).toBe(0);
  cleanup();
  vi.unstubAllGlobals();
});

function pitai(tekst: string) {
  fireEvent.change(screen.getByLabelText("Въпрос към чата"), { target: { value: tekst } });
  fireEvent.click(screen.getByRole("button", { name: "Провери" }));
}
const otgovor = () => screen.getByTestId("otgovor");
/** Обяснението на последния въпрос е първото на страницата. */
const red = (ime: string) => screen.getAllByText(ime, { selector: "dt" })[0].nextElementSibling;

describe("„Пробвай въпрос“", () => {
  it("показва отговора, бутоните, пътя, победителя с точките и ядрото", () => {
    pitai("гласов агент");
    expect(otgovor()).toHaveTextContent("Гласовият агент вдига телефона");
    expect(within(otgovor()).getByRole("button", { name: "Колко струва?" })).toBeInTheDocument();
    expect(red("Път")).toHaveTextContent("готов отговор");
    expect(red("Печели")).toHaveTextContent(/glasov-agent, [\d,]+ точки, сигурно/);
    expect(red("Ядрото казва")).toHaveTextContent("Същото.");
    expect(red("Законът спря ли слоевете")).toHaveTextContent("Не.");
    expect(screen.getByLabelText("Въпрос към чата")).toHaveValue("");
  });

  it("помни темата между въпросите, а „Нов разговор“ я забравя", () => {
    pitai("гласов агент");
    pitai("за колко време");
    expect(red("Отговор")).toHaveTextContent("glasov-agent:srok");
    expect(red("Ядрото казва")).toHaveTextContent(chat.otgovori({ kam: "srok" }).tekst.split("\n")[0]);
    expect(screen.getByText("По-рано в разговора")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Нов разговор" }));
    expect(screen.queryByTestId("otgovor")).toBeNull();
    pitai("за колко време");
    expect(red("Отговор")).not.toHaveTextContent("glasov-agent");
  });

  it("бутон с ключ продължава разговора, бутон с действие само казва какво прави", () => {
    pitai("гласов агент");
    expect(within(otgovor()).queryByRole("button", { name: /Безплатна консултация/ })).toBeNull();
    expect(otgovor()).toHaveTextContent("отваря записването на час");
    fireEvent.click(within(otgovor()).getByRole("button", { name: "Колко струва?" }));
    expect(otgovor()).toHaveTextContent("Ти: Колко струва?");
    expect(red("Път")).toHaveTextContent("натиснат бутон");
    expect(red("Законът спря ли слоевете")).toHaveTextContent("Не: натиснат е бутон");
  });

  it("отказът: законът спира слоевете, а голият номер след него не отваря формата", () => {
    pitai("спрете да ми пишете");
    expect(red("Законът спря ли слоевете")).toHaveTextContent("Да: човекът иска да спрем");
    const otkaz = chat.otgovori({ kam: KLUCH_OTKAZ }).tekst;
    pitai("0888 123 456");
    expect(red("Внимание")).toHaveTextContent("не отваря формата");
    expect(red("Законът спря ли слоевете")).toHaveTextContent("вече е отказал");
    expect(otgovor()).toHaveTextContent(otkaz.split("\n")[0]);
  });

  it("неразбран въпрос: казва, че нищо не съвпада", () => {
    pitai("ъъъ ззз");
    expect(red("Печели")).toHaveTextContent("Нито едно намерение не съвпадна");
    expect(red("Път")).toHaveTextContent("без готов отговор");
  });

  it("празно поле не пита", () => {
    pitai("   ");
    expect(screen.queryByTestId("otgovor")).toBeNull();
  });
});
