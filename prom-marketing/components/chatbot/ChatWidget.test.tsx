import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { chat } from "@/lib/chatbot/gotovi";
import { chatZapisSchema } from "@/lib/chatbot/gotovi/zapis";
import { CHAT_LIID } from "@/lib/leads/zvani-chovek";

const { track, openBookingPopup } = vi.hoisted(() => ({ track: vi.fn(), openBookingPopup: vi.fn() }));
vi.mock("@/lib/analytics/track", () => ({ track }));
vi.mock("@/lib/cal/embed", () => ({ openBookingPopup, skokDoKalendara: () => false }));
// Собствена малка база: истинските текстове се менят и имат свои тестове.
vi.mock("@/lib/chatbot/gotovi/baza", () => ({
  BAZA: {
    pozdrav: { otgovor: "Здравей!\nПитай ме.", butoni: [{ tekst: "Колко струва?", kam: "ceni" }] },
    nerazbran: { otgovor: "Не разбрах.", butoni: [{ tekst: "Остави телефон", deistvie: { vid: "forma" } }] },
    nerazbranPak: { otgovor: "Пак не разбрах.", butoni: [] },
    ostavenKontakt: { otgovor: "Провери номера.", butoni: [] },
    namereniya: [
      {
        kluch: "ceni", etiket: "Колко струва?", tezhest: 2, priznaci: ["цена", "колко струва*"],
        otgovor: "Според обхвата.",
        butoni: [
          { tekst: "Запиши консултация", deistvie: { vid: "zapisvane" }, glaven: true },
          { tekst: "Остави телефон", deistvie: { vid: "forma" } },
          { tekst: "Виж примери", deistvie: { vid: "vrazka", adres: "/portfolio" } },
          { tekst: "Имам салон", kam: "salon" },
        ],
      },
      { kluch: "salon", etiket: "Салон", tezhest: 1, priznaci: ["салон*"], otgovor: "За салони.", butoni: [], bransh: "salon", deistvie: { vid: "zapisvane" } },
      {
        kluch: "polza", etiket: "Полза", tezhest: 2, priznaci: ["полза"], otgovor: "Връща ти време.",
        butoni: [{ tekst: "Сметни сам", deistvie: { vid: "vrazka", adres: "/#roi" } }],
      },
      {
        kluch: "chovek", etiket: "Човек", tezhest: 3, priznaci: ["искам човек"], otgovor: "Ще ти звъннем.",
        butoni: [{ tekst: "Оставям номер", deistvie: { vid: "forma" }, glaven: true }],
      },
      { kluch: "da", etiket: "Да", tezhest: 0, saglasie: true, priznaci: ["=да"], otgovor: "Добре.", butoni: [] },
      { kluch: "otkaz", etiket: "Не", tezhest: 3, bezForma: true, priznaci: ["=не"], otgovor: "Няма проблем.", butoni: [] },
    ],
  },
}));

import { ChatWidget } from "./ChatWidget";

const fetchMock = vi.fn();
const zayavki = (adres: string) =>
  fetchMock.mock.calls.filter(([a]) => a === adres).map(([, o]) => JSON.parse((o as RequestInit).body as string));
const DNEVNIK = "/api/chatbot/message";
const LIID = "/api/leads/submit";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.clearAllMocks();
  // matchMedia от предишния тест не бива да остава
  vi.unstubAllGlobals();
  // Мрежата никога не отговаря: чатът не бива да зависи от нея.
  fetchMock.mockReset().mockImplementation(() => new Promise(() => {}));
  vi.stubGlobal("fetch", fetchMock);
});

async function otvori() {
  render(<ChatWidget />);
  fireEvent.click(screen.getByRole("button", { name: "Отвори чата" }));
  return screen.findByRole("dialog", { name: /ProMarketing/ });
}
function pitai(tekst: string) {
  fireEvent.change(screen.getByLabelText("Напиши въпрос"), { target: { value: tekst } });
  fireEvent.click(screen.getByRole("button", { name: "Изпрати" }));
}
async function popalniForma(ime: string, telefon: string) {
  fireEvent.change(await screen.findByLabelText("Име"), { target: { value: ime } });
  fireEvent.change(screen.getByLabelText("Телефон"), { target: { value: telefon } });
  return screen.getByRole("button", { name: "Обадете ми се" });
}

describe("отговорите", () => {
  it("въпрос от текст: балонът излиза веднага, отговорът и бутоните му без сървър", async () => {
    const red: string[] = [];
    const otgovori = vi.spyOn(chat, "otgovori");
    fetchMock.mockImplementation(() => {
      red.push(`fetch след ${otgovori.mock.results.length} отговор`);
      return new Promise(() => {});
    });
    await otvori();
    expect(fetchMock).not.toHaveBeenCalled();
    pitai("колко струва?");
    const log = screen.getByRole("log");
    expect(within(log).getByText("колко струва?")).toBeInTheDocument();
    expect(screen.getByLabelText("Напиши въпрос")).toBeEnabled();
    expect(await within(log).findByText("Според обхвата.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Запиши консултация" })).toHaveAttribute("href", "/booking");
    expect(screen.getByRole("link", { name: /Виж примери/ })).toHaveAttribute("rel", "noopener");
    expect(red).toEqual(["fetch след 1 отговор"]);
    otgovori.mockRestore();

    const [z] = zayavki(DNEVNIK);
    expect(chatZapisSchema.safeParse(z).success).toBe(true);
    expect(z).toMatchObject({ message: "колко струва?", sastoyanie: { posledno: null, nerazbrani: 0 } });
    expect(track).toHaveBeenCalledWith("chat_message", { namerenie: "ceni", ot: "tekst" });
  });

  it("отговаря и когато мрежата гърми веднага", async () => {
    fetchMock.mockImplementation(() => {
      throw new TypeError("няма мрежа");
    });
    await otvori();
    pitai("цена");
    expect(await screen.findByText("Според обхвата.")).toBeInTheDocument();
  });

  it("бутон с kam отговаря с намерението и праща състоянието ПРЕДИ съобщението", async () => {
    await otvori();
    fireEvent.click(screen.getByRole("button", { name: "Колко струва?" }));
    fireEvent.click(await screen.findByRole("button", { name: "Имам салон" }));
    expect(await screen.findByText("За салони.")).toBeInTheDocument();
    expect(zayavki(DNEVNIK)[1]).toMatchObject({ message: "Имам салон", kam: "salon", sastoyanie: { posledno: "ceni", bransh: null } });
    expect(track).toHaveBeenCalledWith("chat_message", { namerenie: "salon", ot: "buton" });
    // отговорът носи действие: главен бутон с бранша, без пренасочване
    const kam = screen.getByRole("link", { name: "Безплатна консултация" });
    expect(kam).toHaveAttribute("href", "/booking?za=salon");
    expect(openBookingPopup).not.toHaveBeenCalled();
    fireEvent.click(kam);
    expect(openBookingPopup).toHaveBeenCalledExactlyOnceWith("/booking?za=salon");
    expect(track).toHaveBeenCalledWith("cta_clicked", { location: "chat", target: "booking" });
    expect(track).toHaveBeenCalledWith("chat_cta", { vid: "zapisvane", location: "chat" });
    expect(zayavki(DNEVNIK).at(-1)).toMatchObject({ sabitie: "zapisvane" });
  });

  it("две бързи съобщения стъпват едно върху друго", async () => {
    await otvori();
    pitai("ххх ъъъ");
    pitai("ззз ююю");
    expect(await screen.findByText("Пак не разбрах.")).toBeInTheDocument();
    expect(screen.getByText("Не разбрах.")).toBeInTheDocument();
    expect(zayavki(DNEVNIK).map((z) => z.sastoyanie.nerazbrani)).toEqual([0, 1]);
  });
});

describe("бутон към секция от същата страница", () => {
  function sekciya() {
    const el = document.createElement("section");
    el.id = "roi";
    const skrol = vi.fn();
    el.scrollIntoView = skrol;
    document.body.append(el);
    return { el, skrol };
  }
  const ekran = (tesen: boolean) =>
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: tesen && q.includes("max-width"), addEventListener() {}, removeEventListener() {} }));

  it("скролва дотам в същия раздел; на телефон прозорецът се маха, за да се види", async () => {
    const { el, skrol } = sekciya();
    ekran(true);
    await otvori();
    pitai("полза");
    const v = await screen.findByRole("link", { name: "Сметни сам" });
    expect(v).toHaveAttribute("href", "/#roi");
    expect(v).not.toHaveAttribute("target");
    // false = връзката е спряна: адресът не се сменя и utm етикетите остават
    expect(fireEvent.click(v)).toBe(false);
    expect(skrol).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(zayavki(DNEVNIK).at(-1)).toMatchObject({ sabitie: "vrazka" });
    el.remove();
  });

  it("на широк екран прозорецът остава; с Ctrl или Cmd връзката си е обикновена връзка", async () => {
    const { el, skrol } = sekciya();
    ekran(false);
    await otvori();
    pitai("полза");
    const v = await screen.findByRole("link", { name: "Сметни сам" });
    expect(fireEvent.click(v, { ctrlKey: true })).toBe(true);
    expect(skrol).not.toHaveBeenCalled();
    fireEvent.click(v);
    expect(skrol).toHaveBeenCalledOnce();
    expect(screen.getByRole("dialog", { name: /ProMarketing/ })).toBeInTheDocument();
    el.remove();
  });

  it("няма ли такава секция на страницата, връзката работи сама", async () => {
    await otvori();
    pitai("полза");
    expect(fireEvent.click(await screen.findByRole("link", { name: "Сметни сам" }))).toBe(true);
  });
});

describe("„да“ след отговор", () => {
  it("след покана за телефон отваря формата, без още един въпрос", async () => {
    await otvori();
    pitai("искам човек");
    expect(await screen.findByText("Ще ти звъннем.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Телефон")).toBeNull();
    pitai("да");
    expect(await screen.findByLabelText("Телефон")).toBeInTheDocument();
    expect(screen.getByText("Провери номера.")).toBeInTheDocument();
    expect(track).toHaveBeenCalledWith("chat_message", { namerenie: "da", ot: "tekst" });
  });

  it("след цената сочи записването и никого не пренасочва", async () => {
    await otvori();
    pitai("цена");
    await screen.findByText("Според обхвата.");
    pitai("да");
    expect(await screen.findByText("За салони.")).toBeInTheDocument();
    expect(openBookingPopup).not.toHaveBeenCalled();
  });
});

describe("„остави телефон“", () => {
  async function doForma() {
    await otvori();
    pitai("цена");
    fireEvent.click(await screen.findByRole("button", { name: "Остави телефон" }));
  }

  it("не тръгва без име или с телефон под 8 цифри, грешките са вързани за полетата", async () => {
    await doForma();
    fireEvent.click(await popalniForma(" ", "0888"));
    expect(screen.getAllByRole("alert")).toHaveLength(2);
    expect(screen.getByLabelText("Име")).toHaveAccessibleDescription("Напиши името си.");
    expect(screen.getByLabelText("Име")).toHaveFocus();
    fireEvent.click(await popalniForma("Мария", "088 812 3"));
    expect(screen.getByLabelText("Телефон")).toHaveAccessibleDescription(/8 цифри/);
    expect(zayavki(LIID)).toHaveLength(0);
  });

  it("двоен клик праща веднъж; съобщението започва с CHAT_LIID; благодарим след потвърждение", async () => {
    await doForma();
    let potvardi!: (r: unknown) => void;
    fetchMock.mockImplementation((a: string) => new Promise((r) => { if (a === LIID) potvardi = r; }));
    const b = await popalniForma("Мария", "0888 123 456");
    act(() => { b.click(); b.click(); });
    fireEvent.click(b);
    expect(zayavki(LIID)).toHaveLength(1);
    const [l] = zayavki(LIID);
    expect(l).toEqual({ full_name: "Мария", phone: "0888 123 456", message: `${CHAT_LIID} · остави телефон · / · Попита: "цена"` });
    expect(screen.queryByText(/Благодаря/)).toBeNull();
    await act(async () => potvardi({ ok: true, json: async () => ({ ok: true }) }));
    expect(await screen.findByText("Благодаря, Мария! Ще ти звъннем на 0888 123 456 в работен ден.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Име")).toBeNull();
    expect(track).toHaveBeenCalledWith("chat_lead");
    const z = zayavki(DNEVNIK).at(-1);
    expect(chatZapisSchema.safeParse(z).success).toBe(true);
    expect(z).toMatchObject({ sabitie: "liid", visitor: { name: "Мария", phone: "0888 123 456" } });
  });

  it("при отказ на сървъра казва честно и дава телефона, формата остава", async () => {
    await doForma();
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({ error: "x" }) });
    fireEvent.click(await popalniForma("Мария", "0888123456"));
    expect(await screen.findByText(/Не се изпрати/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Звънни на/ })).toHaveAttribute("href", expect.stringMatching(/^tel:/));
    expect(screen.getByLabelText("Телефон")).toHaveValue("0888123456");
    expect(track).not.toHaveBeenCalledWith("chat_lead");
  });

  it("телефон в текста отваря попълнена форма с фокус върху името", async () => {
    await otvori();
    pitai("звъннете ми на 0888 123 456");
    expect(await screen.findByLabelText("Телефон")).toHaveValue("0888123456");
    expect(screen.getByLabelText("Име")).toHaveFocus();
    // имейл не е писан: поле за него няма
    expect(screen.queryByLabelText(/Имейл/)).toBeNull();
  });

  it("въпрос при отворена форма не я затваря и не трие написаното", async () => {
    await doForma();
    await popalniForma("Мария", "0888 123 456");
    pitai("полза");
    // формата стои и докато отговорът „се пише“
    expect(screen.getByLabelText("Телефон")).toHaveValue("0888 123 456");
    expect(await screen.findByText("Връща ти време.")).toBeInTheDocument();
    expect(screen.getByLabelText("Име")).toHaveValue("Мария");
    expect(screen.getByLabelText("Телефон")).toHaveValue("0888 123 456");
    // човекът пише долу: фокусът не му се взима
    expect(screen.getByLabelText("Напиши въпрос")).toHaveFocus();
  });

  it("„Не сега“ пази написаното за следващия път, а отказът в чата прибира формата", async () => {
    await doForma();
    await popalniForma("Мария", "0888 123 456");
    fireEvent.click(screen.getByRole("button", { name: "Не сега" }));
    expect(screen.queryByLabelText("Телефон")).toBeNull();
    pitai("цена");
    fireEvent.click(await screen.findByRole("button", { name: "Остави телефон" }));
    expect(await screen.findByLabelText("Телефон")).toHaveValue("0888 123 456");
    expect(screen.getByLabelText("Име")).toHaveValue("Мария");
    pitai("не");
    expect(screen.queryByLabelText("Телефон")).toBeNull();
    expect(await screen.findByText("Няма проблем.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Телефон")).toBeNull();
  });

  it("нов номер в чата влиза в отворената форма, името остава", async () => {
    await doForma();
    await popalniForma("Мария", "0888 111 111");
    pitai("по-добре на 0899 222 333");
    await waitFor(() => expect(screen.getByLabelText("Телефон")).toHaveValue("0899222333"));
    expect(screen.getByLabelText("Име")).toHaveValue("Мария");
    // името вече го има: фокусът отива на телефона, за да го провери
    expect(screen.getByLabelText("Телефон")).toHaveFocus();
  });

  it("имейл от чата се вижда във формата; изтрие ли го човекът, не се праща", async () => {
    await otvori();
    pitai("пишете ми на Ivan@Firma.bg");
    const imeil = await screen.findByLabelText("Имейл (по желание)");
    expect(imeil).toHaveValue("ivan@firma.bg");
    expect(imeil).toHaveAccessibleDescription(/ще ти пишем и на него/);
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    fireEvent.change(imeil, { target: { value: "ivan@" } });
    fireEvent.click(await popalniForma("Иван", "0888 123 456"));
    expect(imeil).toHaveAccessibleDescription(/Провери имейла/);
    expect(zayavki(LIID)).toHaveLength(0);
    fireEvent.change(imeil, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Обадете ми се" }));
    expect(await screen.findByText(/Благодаря, Иван/)).toBeInTheDocument();
    expect(zayavki(LIID)).toHaveLength(1);
    expect(zayavki(LIID)[0]).not.toHaveProperty("email");
  });

  it("оставен имейл тръгва с лийда", async () => {
    await otvori();
    pitai("ivan@firma.bg");
    await screen.findByLabelText("Имейл (по желание)");
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    fireEvent.click(await popalniForma("Иван", "0888 123 456"));
    expect(await screen.findByText(/Благодаря, Иван/)).toBeInTheDocument();
    expect(zayavki(LIID)[0]).toMatchObject({ full_name: "Иван", phone: "0888 123 456", email: "ivan@firma.bg" });
  });

  it("неуспехът се казва във формата, под бутона, и изчезва при нов опит", async () => {
    await doForma();
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({ error: "x" }) });
    const b = await popalniForma("Мария", "0888123456");
    fireEvent.click(b);
    const greshka = await screen.findByText(/Не се изпрати/);
    expect(greshka).toHaveAttribute("role", "alert");
    expect(greshka.closest("form")).toHaveAccessibleName("Остави телефон");
    expect(within(greshka).getByRole("link")).toHaveAttribute("href", expect.stringMatching(/^tel:/));
    // балон в разговора няма: той оставаше над формата, извън видимото
    expect(within(screen.getByRole("log")).queryByText(/Не се изпрати/)).toBeNull();
    let potvardi!: (r: unknown) => void;
    fetchMock.mockImplementation((a: string) => new Promise((r) => { if (a === LIID) potvardi = r; }));
    fireEvent.click(b);
    expect(screen.queryByText(/Не се изпрати/)).toBeNull();
    await act(async () => potvardi({ ok: true, json: async () => ({ ok: true }) }));
    expect(await screen.findByText(/Благодаря, Мария/)).toBeInTheDocument();
  });

  it("след изпратен телефон фокусът остава в чата", async () => {
    await doForma();
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    const b = await popalniForma("Мария", "0888123456");
    b.focus();
    fireEvent.click(b);
    expect(await screen.findByText(/Благодаря, Мария/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("region", { name: "Съобщения и бързи отговори" })).toHaveFocus());
  });
});

describe("отваряне и памет", () => {
  it("фокусът влиза в полето, Escape затваря и го връща на бутона", async () => {
    await otvori();
    await waitFor(() => expect(screen.getByLabelText("Напиши въпрос")).toHaveFocus());
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Отвори чата" })).toHaveFocus();
    expect(track.mock.calls.filter(([e]) => e === "chat_opened")).toHaveLength(1);
  });

  it("с пръст фокусът отива в списъка, а не в полето: клавиатурата не закрива въпросите", async () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("pointer: coarse"), addEventListener() {}, removeEventListener() {} }));
    await otvori();
    await waitFor(() => expect(screen.getByRole("region", { name: "Съобщения и бързи отговори" })).toHaveFocus());
    expect(screen.getByLabelText("Напиши въпрос")).not.toHaveFocus();
  });

  it("сървърният изглед е затворен, дори браузърът да помни отворен чат", () => {
    localStorage.setItem("pm_chat_open_v1", "open");
    expect(renderToString(<ChatWidget />)).toContain('aria-label="Отвори чата"');
  });

  it("разговорът оцелява презареждане, без да дърпа фокуса", async () => {
    await otvori();
    pitai("цена");
    await screen.findByText("Според обхвата.");
    document.body.innerHTML = "";
    render(<ChatWidget />);
    expect(await screen.findByText("Според обхвата.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Запиши консултация" })).toBeInTheDocument();
    expect(document.body).toHaveFocus();
  });

  it.each(["{", "null", "[]", '{"saobshteniya":[{}],"butoni":[],"sastoyanie":{}}', '{"saobshteniya":7,"butoni":[null],"sastoyanie":null}'])(
    "повредена памет не чупи рисуването: %s",
    async (boklyk) => {
      sessionStorage.setItem("pm_chat_razgovor_v1", boklyk);
      localStorage.setItem("pm_chat_visitor_v1", boklyk);
      localStorage.setItem("pm_chat_session_v1", "x");
      await otvori();
      expect(screen.getByText(/Питай ме/)).toBeInTheDocument();
      pitai("цена");
      expect(chatZapisSchema.safeParse(zayavki(DNEVNIK)[0]).success).toBe(true);
    },
  );
});
