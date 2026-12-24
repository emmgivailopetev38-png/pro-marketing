/* Човекът се отказва или се поправя, докато формата пътува. С ИСТИНСКАТА база: кое е отказ
   решава двигателят, а малката база на другите тестове няма такова намерение. */
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/analytics/track", () => ({ track: vi.fn() }));
vi.mock("@/lib/cal/embed", () => ({ openBookingPopup: vi.fn(), skokDoKalendara: () => false }));

import { FORMA_KEY, VISITOR_KEY } from "./chat-klyuchove";
import { DNEVNIK, LIID, nachisto, otvori, pitai, popalniForma, visyashtLiid, zayavki } from "./test-pomosht";

beforeEach(nachisto);

const balon = () => screen.getByRole("log").lastElementChild?.textContent ?? "";
const telefon = () => screen.queryByLabelText("Телефон");

/** Натиснато „Обадете ми се“ с 0888 111 111; сървърът още не е отговорил. */
async function prashta() {
  await otvori();
  pitai("0888 111 111");
  const otgovori = visyashtLiid();
  fireEvent.click(await popalniForma("Мария", "0888 111 111"));
  expect(zayavki(LIID)).toHaveLength(1);
  return otgovori;
}
const spriEkrana = () => waitFor(() => expect(screen.queryByTestId("pishe")).toBeNull());

describe("отказ, докато формата се изпраща", () => {
  const OTKAZI = ["спрете", "не ми звънете", "изтрийте ми данните", "отказвам се, не ме търсете", "ne mi zvanete"];

  it.each(OTKAZI)("лийдът е влязъл: без „Ще ти звъннем“, а екипът научава за отказа: %s", async (tekst) => {
    const otgovori = await prashta();
    pitai(tekst);
    await spriEkrana();
    expect(telefon()).toBeNull();
    const otgovorNaOtkaza = balon();
    await act(async () => otgovori(true));
    expect(balon()).toBe(otgovorNaOtkaza);
    expect(screen.queryByText(/Ще ти звъннем на/)).toBeNull();
    // „liid“ записва кой е човекът; отказът идва след него и носи същия номер, за да не зависи
    // от това коя от двете заявки сървърът ще запише първа
    const posledni = zayavki(DNEVNIK).slice(-2);
    expect(posledni[0]).toMatchObject({ sabitie: "liid", visitor: { phone: "0888 111 111" } });
    expect(posledni[1]).toMatchObject({ message: tekst, visitor: { phone: "0888 111 111" } });
    expect(posledni[1]).not.toHaveProperty("sabitie");
  });

  it.each(OTKAZI)("лийдът не е стигнал: формата не се връща и нищо не кани да опита пак: %s", async (tekst) => {
    const otgovori = await prashta();
    pitai(tekst);
    await spriEkrana();
    const otgovorNaOtkaza = balon();
    await act(async () => otgovori(false));
    expect(telefon()).toBeNull();
    expect(screen.queryByText(/Не се изпрати/)).toBeNull();
    expect(balon()).toBe(otgovorNaOtkaza);
    expect(sessionStorage.getItem(FORMA_KEY)).toBeNull();
  });

  it("важи и ако след отказа човекът попита друго", async () => {
    const otgovori = await prashta();
    pitai("спрете");
    pitai("колко струва");
    await spriEkrana();
    await act(async () => otgovori(true));
    expect(screen.queryByText(/Ще ти звъннем на/)).toBeNull();
    expect(zayavki(DNEVNIK).at(-1)).toMatchObject({ message: "спрете" });
  });

  it("размисли ли и остави нов номер, отказът вече не важи", async () => {
    const otgovori = await prashta();
    pitai("спрете");
    pitai("добре, звъннете ми на 0899 222 333");
    await spriEkrana();
    await act(async () => otgovori(true));
    expect(balon()).toContain("Получихме 0888 111 111.");
    expect(telefon()).toHaveValue("0899222333");
    expect(zayavki(DNEVNIK).at(-1)).toMatchObject({ sabitie: "liid" });
  });

  it("отказ от предишно изпращане не спира следващото", async () => {
    const otgovori = await prashta();
    pitai("спрете");
    await spriEkrana();
    await act(async () => otgovori(true));
    pitai("звъннете ми на 0888 111 111");
    const pak = visyashtLiid();
    fireEvent.click(await popalniForma("Мария", "0888 111 111"));
    await act(async () => pak(true));
    expect(balon()).toContain("Ще ти звъннем на 0888 111 111");
  });
});

describe("поправка, докато формата се изпраща", () => {
  it.each(["сгреших, номерът е 0899 222 333", "ОПА 0899 222 333", "greshka 0899222333", "ползвайте +359899222333"])(
    "не обещава обаждане на сгрешения номер и казва как да тръгне новият: %s",
    async (tekst) => {
      const otgovori = await prashta();
      pitai(tekst);
      await spriEkrana();
      await act(async () => otgovori(true));
      expect(balon()).toContain(
        "Благодаря, Мария! Получихме 0888 111 111. За новите данни натисни „Обадете ми се“ още веднъж.",
      );
      expect(screen.queryByText(/Ще ти звъннем на/)).toBeNull();
      const pak = visyashtLiid();
      fireEvent.click(screen.getByRole("button", { name: "Обадете ми се" }));
      await act(async () => pak(true));
      expect(balon()).toMatch(/Ще ти звъннем на (0|\+359)899222333/);
      expect(telefon()).toBeNull();
    },
  );

  it("полетата са само за четене, докато пише „Изпращам…“: промяна там би се изгубила", async () => {
    await otvori();
    pitai("0888 111 111 ivan@firma.bg");
    const poleta = ["Име", "Телефон", "Имейл (по желание)"];
    const buton = await popalniForma("Мария", "0888 111 111");
    for (const p of poleta) expect(screen.getByLabelText(p)).not.toHaveAttribute("readonly");
    const otgovori = visyashtLiid();
    screen.getByLabelText("Телефон").focus();
    fireEvent.click(buton);
    for (const p of poleta) expect(screen.getByLabelText(p)).toHaveAttribute("readonly");
    expect(screen.getByLabelText("Телефон")).toHaveFocus();
    await act(async () => otgovori(false));
    // не е стигнало: човекът може да поправи и да опита пак
    for (const p of poleta) expect(screen.getByLabelText(p)).not.toHaveAttribute("readonly");
  });
});

/* „Не, звъннете на 0888…“ поправя номера. Преди се четеше като „не звънете на…“: формата се затваряше
   и номерът се губеше. */
describe("поправен номер в чата при отворена форма", () => {
  it.each([
    "не, звъннете на 0888 111 111", "НЕ, ЗВЪННЕТЕ НА 0888 111 111", "не, звънете на 0888 111 111", "не. звъннете на 0888 111 111",
    "ne, zvannete na 0888 111 111", "не, пишете на ivan@firma.bg",
  ])("формата остава отворена: %s", async (tekst) => {
    await otvori();
    pitai("0888 111 111");
    await popalniForma("Мария", "0899 222 222");
    pitai(tekst);
    await spriEkrana();
    expect(telefon()).not.toBeNull();
    expect(balon()).not.toMatch(/да спрем да те търсим/);
  });

  it("а „не ми звънете на 0888…“ я затваря", async () => {
    await otvori();
    pitai("0888 111 111");
    await popalniForma("Мария", "0899 222 222");
    pitai("не ми звънете на 0888 111 111");
    await spriEkrana();
    expect(telefon()).toBeNull();
    expect(balon()).toMatch(/да спрем да те търсим/);
  });
});

/* „Спрете“ = спира всичко: и каквото този браузър помни за човека. */
describe("отказът чисти запомненото в браузъра", () => {
  const zapomnen = () => localStorage.setItem(VISITOR_KEY, JSON.stringify({ name: "Мария", phone: "0888 111 111", email: "m@firma.bg" }));

  it.each(["не ми звънете повече", "изтрийте ми данните", "ne mi zvunete", "спрете да ми пишете на m@firma.bg"])("името, номерът и започнатата форма се махат: %s", async (tekst) => {
    zapomnen();
    await otvori();
    pitai("0899 222 333");
    await popalniForma("Мария", "0899 222 333");
    expect(sessionStorage.getItem(FORMA_KEY)).not.toBeNull();
    pitai(tekst);
    await spriEkrana();
    expect(telefon()).toBeNull();
    expect(localStorage.getItem(VISITOR_KEY)).toBeNull();
    expect(sessionStorage.getItem(FORMA_KEY)).toBeNull();
  });

  it.each(["не сега", "не, благодаря", "колко струва", "не ми се обаждат клиенти"])("„%s“ не ги пипа", async (tekst) => {
    zapomnen();
    await otvori();
    pitai(tekst);
    await spriEkrana();
    expect(JSON.parse(localStorage.getItem(VISITOR_KEY) ?? "null")).toMatchObject({ phone: "0888 111 111" });
  });

  it("отказ, докато формата се изпраща: изпратеното не се запомня", async () => {
    const otgovori = await prashta();
    pitai("спрете");
    await spriEkrana();
    await act(async () => otgovori(true));
    expect(localStorage.getItem(VISITOR_KEY)).toBeNull();
  });

  it("без отказ изпратеното се запомня, за да идва формата попълнена", async () => {
    const otgovori = await prashta();
    await act(async () => otgovori(true));
    expect(JSON.parse(localStorage.getItem(VISITOR_KEY) ?? "null")).toMatchObject({ name: "Мария", phone: "0888 111 111" });
  });
});
