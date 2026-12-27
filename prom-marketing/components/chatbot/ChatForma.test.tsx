/* „Остави телефон“: кой номер стига до екипа, какво остава написано и къде стои фокусът. */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { track } = vi.hoisted(() => ({ track: vi.fn() }));
vi.mock("@/lib/analytics/track", () => ({ track }));
vi.mock("@/lib/cal/embed", () => ({ openBookingPopup: vi.fn(), skokDoKalendara: () => false }));
vi.mock("@/lib/chatbot/gotovi/baza", () => import("./test-baza"));
vi.mock("@/lib/chatbot/gotovi/umen/znaniya", async () => ({ ZNANIYA: (await import("@/lib/chatbot/gotovi/umen/test-znaniya")).prazniZnaniya() }));

import { FORMA_KEY, VISITOR_KEY } from "./chat-klyuchove";
import { ChatWidget } from "./ChatWidget";
import { DNEVNIK, doForma, fetchMock, LIID, nachisto, otvori, pitai, popalniForma, visyashtLiid, zayavki } from "./test-pomosht";

beforeEach(nachisto);

const IMEIL = "Имейл (по желание)";
const pole = (ime: string) => screen.getByLabelText(ime);
const napishi = (ime: string, value: string) => fireEvent.change(pole(ime), { target: { value } });
const izprati = () => fireEvent.click(screen.getByRole("button", { name: "Обадете ми се" }));
const uspeh = () => fetchMock.mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
/** Нов раздел или презареждане: прозорецът тръгва само от паметта на браузъра. */
async function prezaredi() {
  cleanup();
  render(<ChatWidget />);
  await screen.findByRole("dialog", { name: /ProMarketing/ });
}

describe("номер, написан в чата втори път", () => {
  it("влиза във формата и след като полето е сменено на ръка, и точно той се праща", async () => {
    await otvori();
    pitai("0888 111 111");
    await popalniForma("Мария", "0899 222 222");
    pitai("не, звъннете на 0888 111 111");
    await waitFor(() => expect(pole("Телефон")).toHaveFocus());
    expect(pole("Телефон")).toHaveValue("0888111111");
    expect(pole("Име")).toHaveValue("Мария");
    uspeh();
    izprati();
    expect(await screen.findByText(/Благодаря, Мария/)).toBeInTheDocument();
    expect(zayavki(LIID)).toMatchObject([{ phone: "0888111111" }]);
  });

  it("връща изчистените полета след „Не сега“ и същото съобщение", async () => {
    await otvori();
    pitai("0888 111 111 ivan@firma.bg");
    await screen.findByLabelText("Телефон");
    napishi("Телефон", "");
    napishi(IMEIL, "");
    fireEvent.click(screen.getByRole("button", { name: "Не сега" }));
    pitai("0888 111 111 ivan@firma.bg");
    expect(await screen.findByLabelText("Телефон")).toHaveValue("0888111111");
    expect(pole(IMEIL)).toHaveValue("ivan@firma.bg");
  });

  it("само имейл не пипа телефона, писан на ръка", async () => {
    await doForma();
    await popalniForma("Мария", "032 123 456");
    pitai("пишете и на maria@firma.bg");
    expect(await screen.findByLabelText(IMEIL)).toHaveValue("maria@firma.bg");
    expect(pole("Телефон")).toHaveValue("032 123 456");
  });
});

describe("нов номер, докато формата се изпраща", () => {
  async function prashta(telefon = "0888 111 111") {
    await doForma();
    const otgovori = visyashtLiid();
    fireEvent.click(await popalniForma("Мария", telefon));
    return otgovori;
  }

  it("формата остава с верния номер, бутоните на междинния въпрос също", async () => {
    const otgovori = await prashta();
    pitai("сгреших, номерът е 0899 222 333");
    pitai("цена");
    await screen.findByRole("button", { name: "Имам салон" });
    pole("Напиши въпрос").focus();
    await act(async () => otgovori(true));
    expect(await screen.findByText(/Благодаря, Мария/)).toBeInTheDocument();
    expect(pole("Телефон")).toHaveValue("0899222333");
    expect(screen.getByRole("button", { name: "Имам салон" })).toBeInTheDocument();
    // формата не се е затворила: фокусът не се мести
    expect(pole("Напиши въпрос")).toHaveFocus();
    // презареждане: верният номер още е там
    expect(JSON.parse(sessionStorage.getItem(FORMA_KEY)!)).toMatchObject({ telefon: "0899222333" });
    uspeh();
    izprati();
    await waitFor(() => expect(screen.queryByLabelText("Телефон")).toBeNull());
    expect(zayavki(LIID).map((l) => l.phone)).toEqual(["0888 111 111", "0899222333"]);
  });

  it("фокусът остава в телефона, ако човекът го поправя там", async () => {
    const otgovori = await prashta();
    pitai("сгреших, 0899 222 333");
    await waitFor(() => expect(pole("Телефон")).toHaveFocus());
    await act(async () => otgovori(true));
    await screen.findByText(/Благодаря, Мария/);
    expect(pole("Телефон")).toHaveFocus();
  });

  it.each(["звъннете на 0888 111 111", "+359 888 111 111"])("същият номер, написан иначе, не я задържа: %s", async (tekst) => {
    const otgovori = await prashta();
    pitai(tekst);
    await act(async () => otgovori(true));
    expect(await screen.findByText(/Благодаря, Мария/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Телефон")).toBeNull();
  });

  it("номерът от чата важи и ако преди това е стоял във формата, а е пратен друг", async () => {
    await otvori();
    pitai("0888 111 111");
    const otgovori = visyashtLiid();
    fireEvent.click(await popalniForma("Мария", "0899 222 333"));
    pitai("все пак на 0888 111 111");
    await act(async () => otgovori(true));
    await screen.findByText(/Благодаря, Мария/);
    expect(pole("Телефон")).toHaveValue("0888111111");
  });

  it("стар имейл, който човекът е махнал, не я задържа", async () => {
    await otvori();
    pitai("0888 111 111 ivan@firma.bg");
    await screen.findByLabelText(IMEIL);
    napishi(IMEIL, "");
    const otgovori = visyashtLiid();
    fireEvent.click(await popalniForma("Иван", "0888 111 111"));
    pitai("0888 111 111");
    await act(async () => otgovori(true));
    await screen.findByText(/Благодаря, Иван/);
    expect(screen.queryByLabelText("Телефон")).toBeNull();
  });

  it("само въпрос: формата се затваря, бутоните му остават", async () => {
    const otgovori = await prashta();
    pitai("полза");
    await screen.findByText("Връща ти време.");
    await act(async () => otgovori(true));
    await screen.findByText(/Благодаря, Мария/);
    expect(screen.queryByLabelText("Телефон")).toBeNull();
    expect(screen.getByRole("link", { name: "Сметни сам" })).toBeInTheDocument();
  });

  it("отказ, докато се изпраща: при неуспех формата се връща с данните и с грешката", async () => {
    const otgovori = await prashta("0888 123 456");
    pitai("не");
    expect(screen.queryByLabelText("Телефон")).toBeNull();
    await screen.findByText("Няма проблем.");
    await act(async () => otgovori(false));
    expect(await screen.findByText(/Не се изпрати/)).toBeInTheDocument();
    expect(pole("Име")).toHaveValue("Мария");
    expect(pole("Телефон")).toHaveValue("0888 123 456");
  });
});

it("неуспех след междинен въпрос: бутоните му остават, телефонът за обаждане е във формата", async () => {
  await doForma();
  const otgovori = visyashtLiid();
  fireEvent.click(await popalniForma("Мария", "0888 123 456"));
  pitai("полза");
  await screen.findByText("Връща ти време.");
  await act(async () => otgovori(false));
  const greshka = await screen.findByText(/Не се изпрати/);
  expect(within(greshka).getByRole("link")).toHaveAttribute("href", expect.stringMatching(/^tel:/));
  expect(screen.getByRole("link", { name: "Сметни сам" })).toBeInTheDocument();
});

describe("„Не се изпрати“ изчезва", () => {
  async function neuspeh() {
    await doForma();
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({ error: "x" }) });
    fireEvent.click(await popalniForma("Мария", "0888 123 456"));
    await screen.findByText(/Не се изпрати/);
  }
  it("при нов въпрос", async () => {
    await neuspeh();
    pitai("полза");
    expect(screen.queryByText(/Не се изпрати/)).toBeNull();
    expect(pole("Телефон")).toHaveValue("0888 123 456");
  });
  it("при „Не сега“ и пак „Остави телефон“, а фокусът остава в чата", async () => {
    await neuspeh();
    screen.getByRole("button", { name: "Не сега" }).focus();
    fireEvent.click(screen.getByRole("button", { name: "Не сега" }));
    expect(screen.getByRole("region", { name: "Съобщения и бързи отговори" })).toHaveFocus();
    pitai("цена");
    fireEvent.click(await screen.findByRole("button", { name: "Остави телефон" }));
    await screen.findByLabelText("Телефон");
    expect(screen.queryByText(/Не се изпрати/)).toBeNull();
  });
});

describe("започнатата форма оцелява презареждане", () => {
  it("поправеният номер и изтритият имейл остават, както ги е оставил човекът", async () => {
    await otvori();
    pitai("0888 111 111 ivan@firma.bg");
    await popalniForma("Мария", "0899 222 222");
    napishi(IMEIL, "");
    await prezaredi();
    expect(pole("Име")).toHaveValue("Мария");
    expect(pole("Телефон")).toHaveValue("0899 222 222");
    expect(pole(IMEIL)).toHaveValue("");
    expect(document.body).toHaveFocus();
  });

  it("контактът от чата е там, без нищо да е писано във формата", async () => {
    await otvori();
    pitai("0888 111 111 ivan@firma.bg");
    await screen.findByLabelText("Телефон");
    await prezaredi();
    expect(pole("Телефон")).toHaveValue("0888111111");
    expect(pole(IMEIL)).toHaveValue("ivan@firma.bg");
  });

  it("и след неуспешно изпращане; след успешно се чисти", async () => {
    await doForma();
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({}) });
    fireEvent.click(await popalniForma("Мария", "0888 123 456"));
    await screen.findByText(/Не се изпрати/);
    await prezaredi();
    expect(pole("Име")).toHaveValue("Мария");
    expect(pole("Телефон")).toHaveValue("0888 123 456");
    uspeh();
    izprati();
    await screen.findByText(/Благодаря, Мария/);
    expect(sessionStorage.getItem(FORMA_KEY)).toBeNull();
  });
});

describe("запомнен посетител", () => {
  const zapomnen = (v: object) => localStorage.setItem(VISITOR_KEY, JSON.stringify(v));

  it("формата идва попълнена, имейлът се вижда и може да се изтрие", async () => {
    zapomnen({ name: "Мария", phone: "0888123456", email: "m@f.bg" });
    await doForma();
    expect(await screen.findByLabelText("Име")).toHaveValue("Мария");
    expect(pole("Телефон")).toHaveValue("0888123456");
    expect(pole(IMEIL)).toHaveValue("m@f.bg");
    napishi(IMEIL, "");
    expect(pole(IMEIL)).toBeInTheDocument();
    uspeh();
    izprati();
    await screen.findByText(/Благодаря, Мария/);
    expect(zayavki(LIID)[0]).not.toHaveProperty("email");
    expect(JSON.parse(localStorage.getItem(VISITOR_KEY)!)).toEqual({ name: "Мария", phone: "0888123456" });
  });

  it("нов номер от чата замества запомнения", async () => {
    zapomnen({ name: "Мария", phone: "0888123456" });
    await otvori();
    pitai("вече съм на 0899 222 333");
    expect(await screen.findByLabelText("Телефон")).toHaveValue("0899222333");
    expect(screen.queryByLabelText(IMEIL)).toBeNull();
  });

  it("съобщенията и бутоните не носят данните му; носи ги само изпратената форма", async () => {
    zapomnen({ name: "Мария", phone: "0888123456", email: "m@f.bg" });
    await doForma();
    await screen.findByLabelText("Телефон");
    pitai("полза");
    uspeh();
    izprati();
    await screen.findByText(/Благодаря, Мария/);
    const z = zayavki(DNEVNIK);
    expect(z.map((x) => x.sabitie)).toEqual([undefined, "forma", undefined, "liid"]);
    expect(z.slice(0, 3).some((x) => "visitor" in x)).toBe(false);
    expect(z[3].visitor).toEqual({ name: "Мария", phone: "0888123456", email: "m@f.bg" });
  });
});

describe("фокусът и грешките", () => {
  it("след бърз бутон фокусът остава в чата, а не в началото на страницата", async () => {
    await otvori();
    const b = screen.getByRole("button", { name: "Колко струва?" });
    b.focus();
    fireEvent.click(b);
    await screen.findByText("Според обхвата.");
    expect(screen.getByRole("region", { name: "Съобщения и бързи отговори" })).toHaveFocus();
  });

  it("докато човекът пише следващото съобщение, формата не му взима фокуса", async () => {
    await otvori();
    pitai("0888 123 456");
    fireEvent.change(pole("Напиши въпрос"), { target: { value: "след 17" } });
    expect(await screen.findByLabelText("Име")).toBeInTheDocument();
    expect(pole("Напиши въпрос")).toHaveFocus();
    expect(pole("Напиши въпрос")).toHaveValue("след 17");
  });

  it("същото и при вече отворена форма", async () => {
    await doForma();
    await popalniForma("Мария", "0888 111 111");
    pitai("по-добре на 0899 222 333");
    expect(pole("Напиши въпрос")).toHaveFocus();
    fireEvent.change(pole("Напиши въпрос"), { target: { value: "след" } });
    expect(await screen.findByText("Провери номера.")).toBeInTheDocument();
    expect(pole("Напиши въпрос")).toHaveFocus();
  });

  it("натиснат „Остави телефон“ отваря формата с фокус и при недописан въпрос", async () => {
    await otvori();
    pitai("цена");
    const b = await screen.findByRole("button", { name: "Остави телефон" });
    fireEvent.change(pole("Напиши въпрос"), { target: { value: "а как" } });
    b.focus();
    fireEvent.click(b);
    expect(pole("Име")).toHaveFocus();
  });

  it("грешката изчезва, щом стойността стане вярна: от чата или на ръка", async () => {
    await doForma();
    fireEvent.click(await popalniForma("", "0888"));
    expect(pole("Телефон")).toHaveAttribute("aria-invalid", "true");
    pitai("0888 123 456");
    expect(pole("Телефон")).toHaveValue("0888123456");
    expect(pole("Телефон")).toHaveAttribute("aria-invalid", "false");
    expect(screen.queryByText(/Провери номера: /)).toBeNull();
    expect(pole("Име")).toHaveAttribute("aria-invalid", "true");
    napishi("Име", "М");
    expect(screen.queryByText("Напиши името си.")).toBeNull();
  });

  it("мобилен с изпусната цифра не тръгва и казва какво липсва", async () => {
    await otvori();
    pitai("0888 123 45");
    await popalniForma("Мария", "0888 123 45");
    izprati();
    expect(pole("Телефон")).toHaveAccessibleDescription("Провери номера: мобилният е с 10 цифри.");
    expect(pole("Телефон")).toHaveFocus();
    expect(zayavki(LIID)).toHaveLength(0);
    napishi("Телефон", "0888");
    expect(pole("Телефон")).toHaveAccessibleDescription("Провери номера: трябват поне 8 цифри.");
  });
});

it("под полето пише, че разговорът се записва, с връзка към политиката в нов раздел", async () => {
  const prozorec = await otvori();
  const red = within(prozorec).getByText(/Разговорът се записва/);
  const v = within(red).getByRole("link", { name: "Политика за поверителност" });
  expect(v).toHaveAttribute("href", "/privacy");
  expect(v).toHaveAttribute("target", "_blank");
  expect(v).toHaveAttribute("rel", "noopener");
});
