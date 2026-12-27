/* Екранът около чата: скрол, видима височина, Escape и повторно отваряне. */
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/analytics/track", () => ({ track: vi.fn() }));
vi.mock("@/lib/cal/embed", () => ({ openBookingPopup: vi.fn(), skokDoKalendara: () => false }));
vi.mock("@/lib/chatbot/gotovi/baza", () => import("./test-baza"));
vi.mock("@/lib/chatbot/gotovi/umen/znaniya", async () => ({ ZNANIYA: (await import("@/lib/chatbot/gotovi/umen/test-znaniya")).prazniZnaniya() }));

import { ChatWidget } from "./ChatWidget";
import { doForma, fetchMock, nachisto, otvori, pitai, popalniForma, visyashtLiid } from "./test-pomosht";
import { skrolZaPole } from "./useSkrol";

beforeEach(nachisto);
afterEach(() => vi.restoreAllMocks());

const spisak = () => screen.getByRole("region", { name: "Съобщения и бързи отговори" });

describe("скролът", () => {
  /** jsdom не смята размери: балон на всеки 100 px, формата на 854, видими са 200 px. */
  function razmeri() {
    const gore = (el: HTMLElement): number => {
      if (el.dataset.ot) return 16 + 100 * [...el.parentElement!.children].indexOf(el);
      if (el.tagName === "FORM") return 854;
      if (el.dataset.neuspeh !== undefined) return 1200;
      const vhod = el.tagName === "INPUT" ? el : el.querySelector("input");
      const red = ["name", "phone", "email"].indexOf((vhod as HTMLInputElement | null)?.name ?? "");
      return red < 0 ? 0 : 868 + red * 90 + (el === vhod ? 25 : 0);
    };
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (this: HTMLElement) { return gore(this); });
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(50);
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(200);
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(1300);
  }
  const vizhdaSe = (gore: number, dolu: number) => {
    const s = spisak().scrollTop;
    return gore >= s && dolu <= s + 200;
  };

  it("„Остави телефон“ при вече отворена форма я показва и влиза в нея", async () => {
    razmeri();
    await doForma();
    await screen.findByLabelText("Име");
    expect(vizhdaSe(868, 943)).toBe(true);
    pitai("цена");
    const b = await screen.findByRole("button", { name: "Остави телефон" });
    // обикновен въпрос при отворена форма не скача към нея: отговорът се чете
    expect(vizhdaSe(868, 943)).toBe(false);
    b.focus();
    fireEvent.click(b);
    expect(vizhdaSe(868, 943)).toBe(true);
    expect(screen.getByLabelText("Име")).toHaveFocus();
  });

  it("нов номер показва полето „Телефон“, в което влиза фокусът", async () => {
    razmeri();
    await doForma();
    await popalniForma("Мария", "0888 111 111");
    pitai("по-добре на 0899 222 333");
    await waitFor(() => expect(screen.getByLabelText("Телефон")).toHaveFocus());
    expect(vizhdaSe(958, 1033)).toBe(true);
    pitai("полза");
    await screen.findByText("Връща ти време.");
    expect(vizhdaSe(958, 1033)).toBe(false);
  });

  it("след изпращане се вижда благодарността, а не дългият въпрос преди нея", async () => {
    razmeri();
    await doForma();
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    fireEvent.click(await popalniForma("Мария", "0888 123 456"));
    await screen.findByText(/Благодаря, Мария/);
    expect(spisak().scrollTop).toBe(1300);
    // следващият въпрос пак отива най-горе (петият балон)
    pitai("полза");
    await screen.findByText("Връща ти време.");
    expect(spisak().scrollTop).toBe(16 + 400 - 12);
  });

  it("„Не се изпрати“ се вижда и когато формата се връща с него, след като е била прибрана", async () => {
    razmeri();
    await doForma();
    const otgovori = visyashtLiid();
    fireEvent.click(await popalniForma("Мария", "0888 123 456"));
    pitai("не");
    // отговорът на сървъра идва, докато чатът още „пише“
    await act(async () => otgovori(false));
    await screen.findByText(/Не се изпрати/);
    expect(vizhdaSe(1200, 1250)).toBe(true);
  });

  it("сметката: видимото не се мести, иначе от началото на формата, а на нисък екран води полето", () => {
    const m = { forma: 854, gore: 958, dolu: 1033 };
    expect(skrolZaPole({ ...m, skrol: 850, visochina: 200 })).toBeNull();
    expect(skrolZaPole({ ...m, skrol: 0, visochina: 437 })).toBe(842);
    expect(skrolZaPole({ ...m, skrol: 1200, visochina: 437 })).toBe(842);
    expect(skrolZaPole({ ...m, skrol: 0, visochina: 120 })).toBe(925);
    // по-ниско от самото поле: поне етикетът да е отгоре
    expect(skrolZaPole({ ...m, skrol: 0, visochina: 50 })).toBe(958);
  });
});

describe("видимата височина", () => {
  function ekran(height: number, scale = 1) {
    const vv = Object.assign(new EventTarget(), { height, scale, offsetTop: 0 });
    vi.stubGlobal("visualViewport", vv);
    vi.stubGlobal("innerHeight", 700);
    return (h: number, s = 1) =>
      act(() => {
        Object.assign(vv, { height: h, scale: s });
        vv.dispatchEvent(new Event("resize"));
      });
  }

  it("клавиатурата вдига прозореца; на нисък екран „Затвори“ остава, а заглавието го няма", async () => {
    const smeni = ekran(700);
    const p = await otvori();
    expect(p.style.getPropertyValue("--chat-vis")).toBe("700px");
    expect(p.style.getPropertyValue("--chat-dolu")).toBe("0px");
    smeni(400);
    expect(p.style.getPropertyValue("--chat-dolu")).toBe("300px");
    expect(screen.getByText(/бързи отговори/)).toBeInTheDocument();
    expect(screen.getByText(/Разговорът се записва/)).toBeInTheDocument();

    screen.getByLabelText("Напиши въпрос").focus();
    fireEvent.change(screen.getByLabelText("Напиши въпрос"), { target: { value: "недописано" } });
    smeni(180);
    expect(p).toHaveAttribute("data-nisko");
    expect(screen.queryByText(/бързи отговори/)).toBeNull();
    expect(screen.queryByText(/Разговорът се записва/)).toBeNull();
    // смяната не пипа полето, в което човекът пише
    expect(screen.getByLabelText("Напиши въпрос")).toHaveFocus();
    expect(screen.getByLabelText("Напиши въпрос")).toHaveValue("недописано");
    // уголемяване с два пръста не сменя нищо
    smeni(100, 2);
    expect(p.style.getPropertyValue("--chat-vis")).toBe("180px");

    // точно един бутон с това име, и той затваря, без да изпраща
    fireEvent.click(screen.getByRole("button", { name: "Затвори" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("върне ли се височината, заглавието също", async () => {
    const smeni = ekran(180);
    const p = await otvori();
    await waitFor(() => expect(p).toHaveAttribute("data-nisko"));
    smeni(600);
    expect(p).not.toHaveAttribute("data-nisko");
    expect(screen.getAllByRole("button", { name: "Затвори" })).toHaveLength(1);
  });
});

describe("Escape", () => {
  const esc = () => fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  const dobavi = (html: string) => {
    const el = document.createElement("div");
    el.innerHTML = html;
    document.body.append(el);
    return el;
  };

  it("при отворен друг модал не затваря чата", async () => {
    await otvori();
    const el = dobavi('<div role="dialog" aria-modal="true"></div>');
    esc();
    expect(screen.getByRole("dialog", { name: /ProMarketing/ })).toBeInTheDocument();
    el.remove();
    esc();
    // затварянето минава през състоянието на React: под натоварване идва след кадър
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("докато човек пише в друга форма на страницата, не затваря чата", async () => {
    await otvori();
    const el = dobavi('<input aria-label="чуждо">');
    screen.getByLabelText("чуждо").focus();
    esc();
    expect(screen.getByRole("dialog", { name: /ProMarketing/ })).toBeInTheDocument();
    el.remove();
  });
});

describe("отваря се сам след презареждане", () => {
  const ekran = (tesen: boolean) =>
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: tesen && q.includes("max-width"), addEventListener() {}, removeEventListener() {} }));
  const prezaredi = () => {
    cleanup();
    render(<ChatWidget />);
  };
  const pochakai = () => act(() => new Promise((r) => setTimeout(r, 50)));

  it("на телефон само с започнат разговор", async () => {
    ekran(true);
    await otvori();
    prezaredi();
    await pochakai();
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Отвори чата" }));
    await screen.findByRole("dialog", { name: /ProMarketing/ });
    pitai("цена");
    prezaredi();
    expect(await screen.findByRole("dialog", { name: /ProMarketing/ })).toBeInTheDocument();
  });

  it("на широк екран и без разговор; затворен от човека остава затворен", async () => {
    ekran(false);
    await otvori();
    prezaredi();
    await screen.findByRole("dialog", { name: /ProMarketing/ });
    fireEvent.click(screen.getByRole("button", { name: "Затвори" }));
    prezaredi();
    await pochakai();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
