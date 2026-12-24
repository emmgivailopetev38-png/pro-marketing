/* След „спрете“: какво помни прозорецът и кога контактът пак е лийд. С ИСТИНСКАТА база. */
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/analytics/track", () => ({ track: vi.fn() }));
vi.mock("@/lib/cal/embed", () => ({ openBookingPopup: vi.fn(), skokDoKalendara: () => false }));

import { eOtkaz } from "@/app/api/chatbot/message/razgovor";
import { chat, NACHALO } from "@/lib/chatbot/gotovi";
import { eOtkazSledOtkaz } from "@/lib/chatbot/gotovi/sled-otkaz";
import { FORMA_KEY, VISITOR_KEY } from "./chat-klyuchove";
import { ChatWidget } from "./ChatWidget";
import { DNEVNIK, LIID, nachisto, otvori, pitai, popalniForma, visyashtLiid, zayavki } from "./test-pomosht";

beforeEach(nachisto);

const IMEIL = "Имейл (по желание)";
const balon = () => screen.getByRole("log").lastElementChild?.textContent ?? "";
const telefon = () => screen.queryByLabelText("Телефон");
const chernova = () => JSON.parse(sessionStorage.getItem(FORMA_KEY) ?? "null");
const spriEkrana = () => waitFor(() => expect(screen.queryByTestId("pishe")).toBeNull());
async function kazhi(tekst: string) {
  pitai(tekst);
  await spriEkrana();
}

/** Натиснато „Обадете ми се“; сървърът още не е отговорил. */
async function prashta() {
  await otvori();
  await kazhi("0888 111 111 maria@firma.bg");
  const otgovori = visyashtLiid();
  fireEvent.click(await popalniForma("Мария", "0888 111 111"));
  expect(zayavki(LIID)).toHaveLength(1);
  return otgovori;
}

const OTKAZI = ["изтрийте ми данните", "спрете", "не ми звънете повече", "ne me tarsete"];

describe("отказът чисти и написаното във формата", () => {
  const prazna = () => {
    expect(screen.getByLabelText("Име")).toHaveValue("");
    expect(telefon()).toHaveValue("0899222333");
    expect(screen.queryByLabelText(IMEIL)).toBeNull();
    expect(chernova()).toEqual({ ime: "", telefon: "0899222333", imeil: "" });
  };

  it.each(OTKAZI)("поиска ли пак обаждане, старите име и имейл ги няма: %s", async (tekst) => {
    await otvori();
    await kazhi("0888 111 111 maria@firma.bg");
    await popalniForma("Мария", "0888 111 111");
    expect(screen.getByLabelText(IMEIL)).toHaveValue("maria@firma.bg");
    await kazhi(tekst);
    await kazhi("звъннете ми на 0899 222 333");
    prazna();
    fireEvent.click(await popalniForma("Ива", "0899222333"));
    expect(zayavki(LIID)[0]).toMatchObject({ full_name: "Ива", phone: "0899222333" });
    expect(zayavki(LIID)[0]).not.toHaveProperty("email");
  });

  it("същото е и когато отказът идва след изпратена форма", async () => {
    const otgovori = await prashta();
    await act(async () => otgovori(true));
    await kazhi("изтрийте ми данните");
    await kazhi("звъннете ми на 0899 222 333");
    prazna();
    expect(localStorage.getItem(VISITOR_KEY)).toBeNull();
  });

  it("отказ и нова покана, докато се изпраща: изтритото не се запомня в браузъра", async () => {
    const otgovori = await prashta();
    await kazhi("изтрийте ми данните");
    await kazhi("звъннете ми на 0899 222 333");
    await act(async () => otgovori(true));
    expect(balon()).toContain("Получихме 0888 111 111.");
    expect(localStorage.getItem(VISITOR_KEY)).toBeNull();
    prazna();
  });

  it.each(["не сега", "колко струва"])("„%s“ не пипа написаното", async (tekst) => {
    await otvori();
    await kazhi("0888 111 111 maria@firma.bg");
    await popalniForma("Мария", "0888 111 111");
    await kazhi(tekst);
    await kazhi("звъннете ми на 0899 222 333");
    expect(screen.getByLabelText("Име")).toHaveValue("Мария");
    expect(screen.getByLabelText(IMEIL)).toHaveValue("maria@firma.bg");
  });
});

/* „Спрете“ и чак после номерът: казва кого да спрем. */
const NOMERAT_NA_OTKAZA = [
  "0888 111 111", "номерът ми е 0888 111 111", "maria@firma.bg", "телефонът, на който ми звъните, е 0888 111 111", "tel 0888111111",
  "не звънете на 0888 111 111", "не искам чатбот 0888 111 111", "искам да махнете номера 0888 111 111", "Мария Петрова, салон Роза 0888 111 111",
  "не ме интересува, 0888 111 111", "размислих, не ме интересува 0888 111 111",
  "размислих, не искам, 0888 111 111", "размислих, недейте 0888 111 111",
];
/** Иска услуга заедно с номера: формата пази лийда, а екипът получава контакт, не отказ. */
const ISKA_USLUGA = [
  "искам чатбот 0899 222 333", "искам консултация, 0899 222 333", "трябва ми CRM 0899 222 333", "iskam chatbot 0899222333", "интересува ме реклама, 0899 222 333",
];
const POKANI = [
  "звъннете ми на 0899 222 333", "не, звъннете на 0899 222 333", "добре, обадете ми се на 0899 222 333", "искам оферта, 0899 222 333",
  "ne, zvannete na 0899 222 333", "искам човек да ми се обади 0899 222 333",
  "интересува ме, 0899 222 333", "промених си мнението, 0899 222 333", "размислих, 0899 222 333", "готов съм да говорим 0899 222 333",
];

describe("гол контакт след „спрете“", () => {
  it.each(NOMERAT_NA_OTKAZA)("остава отказ, без форма и без обещано обаждане: %s", async (tekst) => {
    await otvori();
    await kazhi("спрете");
    const otgovor = balon();
    await kazhi(tekst);
    expect(telefon()).toBeNull();
    expect(balon()).toBe(otgovor);
    // номерът стига до екипа така, както е написан
    expect(zayavki(DNEVNIK).at(-1)).toMatchObject({ message: tekst });
    expect(zayavki(DNEVNIK).at(-1)).not.toHaveProperty("kam");
  });

  it("„не ме интересува“ с номера също остава отказ", async () => {
    await otvori();
    await kazhi("спрете");
    await kazhi("не ме интересува реклама 0888 111 111");
    expect(telefon()).toBeNull();
  });

  it.each(["ок", "благодаря", "Мария Петрова"])("и ако между тях е казал само „%s“", async (tekst) => {
    await otvori();
    await kazhi("спрете");
    await kazhi(tekst);
    await kazhi("0888 111 111");
    expect(telefon()).toBeNull();
    expect(balon()).toMatch(/да спрем да те търсим/);
  });

  it.each([...POKANI, ...ISKA_USLUGA])("поканата отваря формата: %s", async (tekst) => {
    await otvori();
    await kazhi("спрете");
    await kazhi(tekst);
    expect(telefon()).toHaveValue("0899222333");
  });

  it.each(["колко струва", "искам човек да ми се обади", "имам въпрос"])("след „%s“ голият номер пак е лийд", async (tekst) => {
    await otvori();
    await kazhi("спрете");
    await kazhi(tekst);
    await kazhi("0888 111 111");
    expect(telefon()).toHaveValue("0888111111");
  });

  it("отворил ли е сам формата с бутона, номерът влиза в нея", async () => {
    await otvori();
    await kazhi("спрете");
    await kazhi("абвгд ежз");
    fireEvent.click(screen.getByRole("button", { name: "Остави телефон" }));
    await kazhi("0888 111 111");
    expect(telefon()).toHaveValue("0888111111");
  });

  it("помни се и след презареждане", async () => {
    await otvori();
    await kazhi("спрете");
    cleanup();
    render(<ChatWidget />);
    await screen.findByRole("dialog", { name: /ProMarketing/ });
    await kazhi("0888 111 111");
    expect(telefon()).toBeNull();
    expect(balon()).toMatch(/да спрем да те търсим/);
  });

  it("докато се изпраща: без „Ще ти звъннем“, данните не се запомнят, а отказът се повтаря след „liid“", async () => {
    const otgovori = await prashta();
    await kazhi("спрете");
    await kazhi("0888 111 111");
    const otgovor = balon();
    await act(async () => otgovori(true));
    expect(balon()).toBe(otgovor);
    expect(screen.queryByText(/Ще ти звъннем на/)).toBeNull();
    expect(localStorage.getItem(VISITOR_KEY)).toBeNull();
    const posledni = zayavki(DNEVNIK).slice(-2);
    expect(posledni[0]).toMatchObject({ sabitie: "liid" });
    // самият отказ, а не голият номер: екипът да прочете какво е поискал човекът
    expect(posledni[1]).toMatchObject({ message: "спрете", visitor: { phone: "0888 111 111" } });
  });

  it("докато се изпраща: отказ, а после сам натиска „Остави телефон“ → отказът не се повтаря след „liid“", async () => {
    const otgovori = await prashta();
    await kazhi("спрете");
    await kazhi("абвгд ежз");
    fireEvent.click(screen.getByRole("button", { name: "Остави телефон" }));
    await act(async () => otgovori(true));
    expect(balon()).toContain("Ще ти звъннем на 0888 111 111");
    expect(zayavki(DNEVNIK).at(-1)).toMatchObject({ sabitie: "liid" });
    // изтритото при отказа не се запомня пак в браузъра
    expect(localStorage.getItem(VISITOR_KEY)).toBeNull();
  });

  it("докато се изпраща и лийдът не стигне: формата не се връща", async () => {
    const otgovori = await prashta();
    await kazhi("спрете");
    await kazhi("0888 111 111");
    await act(async () => otgovori(false));
    expect(telefon()).toBeNull();
    expect(chernova()).toBeNull();
  });

  // Прозорецът казва на човека едно, сървърът пише на екипа: двете правила не бива да се разминат.
  it.each([
    ...NOMERAT_NA_OTKAZA.map((t) => [t, true] as const),
    ["не ме интересува реклама 0888 111 111", true] as const,
    ...[...POKANI, ...ISKA_USLUGA].map((t) => [t, false] as const),
  ])("прозорецът и сървърът мислят еднакво: %s", (tekst, otkaz) => {
    const sled = { ...NACHALO, posledno: "iztrii-danni" };
    const r = chat.otgovori({ tekst }, sled);
    expect(eOtkazSledOtkaz(tekst, r)).toBe(otkaz);
    expect(eOtkaz({ sessionId: "s".repeat(12), message: tekst, sourceUrl: undefined, sastoyanie: sled }, r, null)).toBe(otkaz);
  });
});
