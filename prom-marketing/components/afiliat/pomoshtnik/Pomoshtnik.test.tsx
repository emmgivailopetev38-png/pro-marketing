import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GOST, GOST_PROFIL, type Kontekst, type NovOtgovor } from "@/lib/afiliat/pomoshtnik/tipove";
import type { ZaredenoSOtgovori as Zaredeno } from "@/lib/afiliat/pomoshtnik/zapis";

const h = vi.hoisted(() => ({ zaredi: vi.fn(), zapishi: vi.fn(), prati: vi.fn(), vidyani: vi.fn(), novLink: vi.fn(), push: vi.fn(), pat: "/afiliat" }));
vi.mock("next/navigation", () => ({ usePathname: () => h.pat, useRouter: () => ({ push: h.push }) }));
vi.mock("@/app/afiliat/pomoshtnik-deistvia", () => ({ pomoshtnikZaredi: h.zaredi, pomoshtnikZapishi: h.zapishi, pomoshtnikPrati: h.prati, pomoshtnikVidyani: h.vidyani }));
vi.mock("@/app/afiliat/actions", () => ({ novLink: h.novLink }));
vi.mock("@/lib/afiliat/pomoshtnik", async () => ({ ...(await import("@/lib/afiliat/pomoshtnik/tipove")), ...(await import("./test-pomoshtnik")) }));

import { OtvoriPomoshtnika } from "./OtvoriPomoshtnika";
import { Pomoshtnik } from "./Pomoshtnik";
import { bezDelene, zaEkrana } from "./tekst";

const KLYUCH = "pm-afiliat-pomoshtnik-v1";
const MARIA: Kontekst = { ...GOST, vlyazal: true, ime: "Мария", imeCyalo: "Мария Тест", linkPrezentacia: "https://promarketing.pw/r/abc" };
const zaredeno = (kontekst: Kontekst, novi: NovOtgovor[] = [], otgovoreni: NovOtgovor[] = []): Zaredeno => ({ profil: kontekst.vlyazal ? "sevi" : GOST_PROFIL, kontekst, dopalnenia: [], novi, otgovoreni });

const buton = (name: string | RegExp) => screen.findByRole("button", { name });
const prozorec = () => screen.findByRole("dialog", { name: "Помощник на афилиейт програмата" });
const pole = () => screen.getByRole("textbox", { name: "Напиши въпрос" });
const log = () => screen.getByRole("log");
async function otvori() {
  fireEvent.click(await buton("Отвори помощника"));
  await prozorec();
  await act(async () => {});
}
function pitai(tekst: string) {
  fireEvent.change(pole(), { target: { value: tekst } });
  fireEvent.keyDown(pole(), { key: "Enter" });
}
async function otvoriVlyazal() {
  h.zaredi.mockResolvedValue(zaredeno(MARIA));
  render(<Pomoshtnik profil="sevi" />);
  await otvori();
}

beforeEach(() => {
  vi.resetAllMocks();
  sessionStorage.clear();
  h.pat = "/afiliat";
  h.zaredi.mockResolvedValue(zaredeno(GOST));
  h.zapishi.mockResolvedValue(undefined);
  h.vidyani.mockResolvedValue(undefined);
  // без паузата „пише…“ и без „телефон“
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduced-motion"), addEventListener: vi.fn(), removeEventListener: vi.fn() }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("отваряне и затваряне", () => {
  it("гостът вижда поздрава, фокусът е в полето, Esc затваря и го връща на бутона", async () => {
    render(<Pomoshtnik profil={GOST_PROFIL} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    await otvori();
    expect(log()).toHaveTextContent("Здравей! Аз съм помощникът");
    expect(pole()).toHaveFocus();
    fireEvent.keyDown(pole(), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Отвори помощника" })).toHaveFocus();
    await otvori();
    fireEvent.click(await buton("Затвори помощника"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("Esc в друга форма на страницата не го затваря", async () => {
    render(<><input aria-label="друго" /><Pomoshtnik profil={GOST_PROFIL} /></>);
    await otvori();
    screen.getByLabelText("друго").focus();
    fireEvent.keyDown(screen.getByLabelText("друго"), { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("падне ли зареждането, влезлият не го карат да си прави профил и чатът работи", async () => {
    h.zaredi.mockRejectedValue(new Error("мрежа"));
    render(<Pomoshtnik profil="sevi" />);
    await otvori();
    expect(log()).toHaveTextContent("Здравей!");
    expect(screen.queryByRole("button", { name: "Направи си профил" })).toBeNull();
    pitai("как работи");
    await waitFor(() => expect(log()).toHaveTextContent("Записваш клиент"));
  });

  it("новите отговори са в поздрава, отбелязват се и значката изчезва", async () => {
    h.zaredi.mockResolvedValue(zaredeno(MARIA, [{ id: "n1", vapros: "Може ли в Румъния?", otgovor: "Да, може." }]));
    render(<Pomoshtnik profil="sevi" novi={["n1"]} />);
    const b = await buton("Отвори помощника");
    expect(b).toHaveAccessibleDescription("1 нов отговор от Ивайло");
    await otvori();
    expect(log()).toHaveTextContent("Да, може.");
    expect(log()).toHaveTextContent("Здравей, Мария!");
    await waitFor(() => expect(h.vidyani).toHaveBeenCalledWith(["n1"]));
    expect(h.vidyani).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(pole(), { key: "Escape" });
    expect(screen.getByRole("button", { name: "Отвори помощника" })).not.toHaveAccessibleDescription();
  });

  it("значката брои само невидените: нов отговор след видян пак се показва", async () => {
    h.zaredi.mockResolvedValue(zaredeno(MARIA, [{ id: "n1", vapros: "Едно?", otgovor: "Да." }]));
    const r = render(<Pomoshtnik profil="sevi" novi={["n1"]} />);
    await otvori();
    await waitFor(() => expect(h.vidyani).toHaveBeenCalledWith(["n1"]));
    fireEvent.click(await buton("Затвори помощника"));
    r.rerender(<Pomoshtnik profil="sevi" novi={["n1"]} />);
    expect(await buton("Отвори помощника")).not.toHaveAccessibleDescription();
    r.rerender(<Pomoshtnik profil="sevi" novi={["n2"]} />);
    expect(await buton("Отвори помощника")).toHaveAccessibleDescription("1 нов отговор от Ивайло");
  });

  it("показаният отговор остава след ново зареждане и след „Нов разговор“, макар вече да е отбелязан", async () => {
    h.zaredi.mockResolvedValue(zaredeno(MARIA, [{ id: "n1", vapros: "Може ли в Румъния?", otgovor: "Да, може." }]));
    render(<Pomoshtnik profil="sevi" />);
    await otvori();
    expect(log()).toHaveTextContent("Да, може.");
    cleanup();
    h.zaredi.mockResolvedValue(zaredeno(MARIA));
    render(<Pomoshtnik profil="sevi" />);
    await otvori();
    expect(log()).toHaveTextContent("Да, може.");
    pitai("как работи");
    await waitFor(() => expect(log()).toHaveTextContent("Записваш клиент"));
    fireEvent.click(await buton("Нов разговор"));
    expect(log()).toHaveTextContent("Да, може.");
    expect(log()).not.toHaveTextContent("Записваш клиент");
    h.zaredi.mockResolvedValue(zaredeno(MARIA, [{ id: "n2", vapros: "А в Гърция?", otgovor: "И там." }]));
    fireEvent.click(await buton("Затвори помощника"));
    await otvori();
    expect(log()).toHaveTextContent("И там.");
    expect(log().textContent!.match(/Да, може\./g)).toHaveLength(1);
  });
});

describe("„Отговорите на Ивайло“", () => {
  const STAR = [{ id: "n1", vapros: "Може ли в Румъния?", otgovor: "Да, може." }];
  const vhod = () => screen.queryByRole("button", { name: "Отговорите на Ивайло" });

  it("видян отговор се чете пак в нов раздел, без значка и без ново отбелязване", async () => {
    h.zaredi.mockResolvedValue(zaredeno(MARIA, [], STAR));
    render(<Pomoshtnik profil="sevi" />);
    expect(await buton("Отвори помощника")).not.toHaveAccessibleDescription();
    await otvori();
    expect(log()).not.toHaveTextContent("Да, може.");
    fireEvent.click(await buton("Отговорите на Ивайло"));
    expect(log()).toHaveTextContent("Може ли в Румъния?");
    expect(log()).toHaveTextContent("Да, може.");
    expect(h.vidyani).not.toHaveBeenCalled();
    expect(h.zapishi).not.toHaveBeenCalled();
    expect(vhod()).toBeNull();
    fireEvent.click(await buton("Нов разговор"));
    expect(vhod()).toBeInTheDocument();
  });

  it("няма ли отговори, няма и вход; гост също няма", async () => {
    await otvoriVlyazal();
    expect(vhod()).toBeNull();
    cleanup();
    h.zaredi.mockResolvedValue(zaredeno(GOST));
    render(<Pomoshtnik profil={GOST_PROFIL} />);
    await otvori();
    expect(vhod()).toBeNull();
  });

  it("смени ли се профилът, отговорите на предишния ги няма", async () => {
    h.zaredi.mockResolvedValue(zaredeno(MARIA, [], STAR));
    render(<Pomoshtnik profil="sevi" />);
    await otvori();
    expect(vhod()).toBeInTheDocument();
    fireEvent.click(await buton("Затвори помощника"));
    h.zaredi.mockResolvedValue({ ...zaredeno({ ...MARIA, ime: "Борис" }), profil: "boris" });
    await otvori();
    expect(vhod()).toBeNull();
  });
});

describe("разговорът", () => {
  it("въпрос, отговор, запис в дневника и бутон към тема (без запис)", async () => {
    render(<Pomoshtnik profil={GOST_PROFIL} />);
    await otvori();
    pitai("как работи");
    await waitFor(() => expect(log()).toHaveTextContent("Записваш клиент и ние му звъним."));
    expect(h.zapishi).toHaveBeenCalledWith(expect.objectContaining({ tekst: "как работи", tema: "kak-raboti", razbran: true }));
    fireEvent.click(await buton("Покажи съобщение"));
    await waitFor(() => expect(log()).toHaveTextContent("След разговор"));
    expect(h.zapishi).toHaveBeenCalledTimes(1);
  });

  it("Shift+Enter не праща", async () => {
    render(<Pomoshtnik profil={GOST_PROFIL} />);
    await otvori();
    fireEvent.change(pole(), { target: { value: "как работи" } });
    fireEvent.keyDown(pole(), { key: "Enter", shiftKey: true });
    expect(pole()).toHaveValue("как работи");
  });

  it("предложенията излизат, докато човек пише", async () => {
    render(<Pomoshtnik profil={GOST_PROFIL} />);
    await otvori();
    fireEvent.change(pole(), { target: { value: "готови съоб" } });
    const p = await screen.findByRole("group", { name: "Предложения" });
    fireEvent.click(within(p).getByRole("button", { name: "Готови съобщения" }));
    await waitFor(() => expect(log()).toHaveTextContent("След разговор"));
    expect(pole()).toHaveValue("");
  });

  it("бутон към страница сменя страницата, „Всички теми“ връща в чата с отговора", async () => {
    render(<Pomoshtnik profil={GOST_PROFIL} />);
    await otvori();
    pitai("как работи");
    fireEvent.click(await buton("Към цените"));
    expect(h.push).toHaveBeenCalledWith("/afiliat/ceni");
    fireEvent.click(await buton("Всички теми"));
    fireEvent.click(within(screen.getByRole("region", { name: "Всички теми" })).getByText("Готови съобщения"));
    await waitFor(() => expect(log()).toHaveTextContent("След разговор"));
  });

  it("страницата добавя своите теми и може да отвори помощника направо на тема, вече с линка", async () => {
    h.pat = "/afiliat/klienti";
    let gotovo: (z: Zaredeno) => void = () => {};
    h.zaredi.mockReturnValue(new Promise<Zaredeno>((r) => (gotovo = r)));
    render(<><OtvoriPomoshtnika kam="saobshtenia">Питай помощника</OtvoriPomoshtnika><Pomoshtnik profil="sevi" /></>);
    fireEvent.click(await buton("Питай помощника"));
    await prozorec();
    expect(await screen.findByTestId("pishe")).toBeInTheDocument();
    await act(async () => gotovo(zaredeno(MARIA)));
    await waitFor(() => expect(log()).toHaveTextContent("https://promarketing.pw/r/abc"));
    fireEvent.click(await buton("Нов разговор"));
    expect(log()).not.toHaveTextContent("След разговор");
    expect(await buton("Какво значат статусите")).toBeInTheDocument();
  });
});

describe("„Питай Ивайло“", () => {
  it("влязъл: „Пратих“ чак след потвърждение, с последния въпрос", async () => {
    await otvoriVlyazal();
    pitai("как работи");
    fireEvent.click(await buton("Питай Ивайло"));
    const f = await screen.findByRole("textbox", { name: "Въпросът ти към Ивайло" });
    expect(f).toHaveValue("как работи");
    let otgovor: (r: { ok: true }) => void = () => {};
    h.prati.mockReturnValue(new Promise((r) => (otgovor = r)));
    fireEvent.click(await buton("Прати"));
    expect(log()).not.toHaveTextContent("Пратих");
    await act(async () => otgovor({ ok: true }));
    expect(h.prati).toHaveBeenCalledWith({ tekst: "как работи" });
    expect(log()).toHaveTextContent("Пратих го на Ивайло. Отговорът му ще се появи тук, в помощника.");
  });

  it("„искам да говоря с Ивайло“ не е въпросът: във формата влиза предишният", async () => {
    await otvoriVlyazal();
    pitai("как работи");
    await waitFor(() => expect(log()).toHaveTextContent("Записваш клиент"));
    pitai("искам да говоря с Ивайло");
    await waitFor(() => expect(log()).toHaveTextContent("Натисни „Питай Ивайло“."));
    fireEvent.click(await buton("Питай Ивайло"));
    expect(await screen.findByRole("textbox", { name: "Въпросът ти към Ивайло" })).toHaveValue("как работи");
  });

  it.each([
    ["отказ", () => h.prati.mockResolvedValue({ ok: false, greshka: "Днес вече прати 5 въпроса." }), "Днес вече прати 5 въпроса."],
    ["паднала мрежа", () => h.prati.mockRejectedValue(new Error("мрежа")), "Не получих потвърждение"],
  ])("влязъл, %s: грешката и Viber, без „Пратих“", async (_, nastroi, tekst) => {
    nastroi();
    await otvoriVlyazal();
    pitai("как работи");
    fireEvent.click(await buton("Питай Ивайло"));
    fireEvent.click(await buton("Прати"));
    expect(await screen.findByRole("alert")).toHaveTextContent(tekst);
    expect(screen.getByRole("link", { name: "Пиши във Viber" })).toHaveAttribute("href", expect.stringContaining("viber://"));
    expect(log()).not.toHaveTextContent("Пратих");
  });

  it("нов въпрос, докато първият пътува: формата стои и отказът се вижда", async () => {
    await otvoriVlyazal();
    pitai("как работи");
    fireEvent.click(await buton("Питай Ивайло"));
    let otgovor: (r: { ok: false; greshka: string }) => void = () => {};
    h.prati.mockReturnValue(new Promise((r) => (otgovor = r)));
    fireEvent.click(await buton("Прати"));
    pitai("какво значат статусите");
    await waitFor(() => expect(log()).toHaveTextContent("Клиенти"));
    fireEvent.click(await buton("Нов разговор"));
    await act(async () => otgovor({ ok: false, greshka: "Днес вече прати 5 въпроса." }));
    expect(screen.getByRole("alert")).toHaveTextContent("Днес вече прати 5 въпроса.");
    expect(screen.getByRole("textbox", { name: "Въпросът ти към Ивайло" })).toHaveValue("как работи");
  });

  it("поправеното във формата се пази, а „Отказ“ го маха", async () => {
    const forma = () => screen.findByRole("textbox", { name: "Въпросът ти към Ивайло" });
    await otvoriVlyazal();
    pitai("как работи");
    fireEvent.click(await buton("Питай Ивайло"));
    fireEvent.change(await forma(), { target: { value: "как работи в Гърция" } });
    pitai("как работи");
    expect(screen.queryByRole("textbox", { name: "Въпросът ти към Ивайло" })).toBeNull();
    fireEvent.click(await buton("Питай Ивайло"));
    expect(await forma()).toHaveValue("как работи в Гърция");
    fireEvent.click(await buton("Отказ"));
    fireEvent.click(await buton("Питай Ивайло"));
    expect(await forma()).toHaveValue("как работи");
  });

  it("пратеният въпрос не се предлага втори път", async () => {
    await otvoriVlyazal();
    pitai("как работи");
    fireEvent.click(await buton("Питай Ивайло"));
    h.prati.mockResolvedValue({ ok: true });
    fireEvent.click(await buton("Прати"));
    await waitFor(() => expect(log()).toHaveTextContent("Пратих го на Ивайло"));
    pitai("говоря с ивайло");
    fireEvent.click(await buton("Питай Ивайло"));
    expect(await screen.findByRole("textbox", { name: "Въпросът ти към Ивайло" })).toHaveValue("");
  });

  it("написана сметка не влиза във формата", async () => {
    await otvoriVlyazal();
    pitai("сметката ми е BG80 BNBG 9661 1020 3456 78");
    fireEvent.click(await buton("Питай Ивайло"));
    expect(await screen.findByRole("textbox", { name: "Въпросът ти към Ивайло" })).toHaveValue("");
  });

  it("гост: направо линк към Viber", async () => {
    render(<Pomoshtnik profil={GOST_PROFIL} />);
    await otvori();
    pitai("как работи");
    expect(await screen.findByRole("link", { name: "Питай Ивайло" })).toHaveAttribute("href", expect.stringContaining("viber://chat"));
  });
});

describe("готовите текстове и линковете", () => {
  it("без линк няма бутони за пращане, а път към профила", async () => {
    render(<Pomoshtnik profil={GOST_PROFIL} />);
    await otvori();
    pitai("готови съобщения");
    const k = await screen.findByRole("region", { name: "След разговор" });
    expect(within(k).queryByRole("button")).toBeNull();
    expect(within(k).queryByRole("link", { name: "Viber" })).toBeNull();
    expect(k).toHaveTextContent("С профил тук влиза твоят личен линк.");
    expect(within(k).getByRole("link")).toHaveAttribute("href", "/afiliat/registracia");
  });

  it("с линк: копира и праща във Viber и WhatsApp", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { clipboard: { writeText } }));
    await otvoriVlyazal();
    pitai("готови съобщения");
    const k = await screen.findByRole("region", { name: "След разговор" });
    fireEvent.click(within(k).getByRole("button", { name: "Копирай" }));
    expect(await within(k).findByRole("button", { name: "Копирано" })).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith("Здравей!\nhttps://promarketing.pw/r/abc");
    expect(within(k).getByRole("link", { name: "Viber" })).toHaveAttribute("href", expect.stringMatching(/^viber:\/\/forward\?text=/));
    expect(within(k).getByRole("link", { name: "WhatsApp" })).toHaveAttribute("href", expect.stringMatching(/^https:\/\/wa\.me\/\?text=/));
  });

  it("личен линк към демо: показва се на място, и когато вече го има; откаже ли сървърът, се вижда защо", async () => {
    await otvoriVlyazal();
    pitai("линк демо");
    h.novLink.mockResolvedValueOnce({ greshka: "Имаш 30 линка. Ползвай някой от тях." });
    fireEvent.click(await buton("Вземи личен линк"));
    expect(await screen.findByText("Имаш 30 линка. Ползвай някой от тях.")).toBeInTheDocument();
    h.novLink.mockResolvedValueOnce({ ok: true, saobshtenie: "вече го имаш", poleta: { kod: "xyz" } });
    fireEvent.click(await buton("Вземи личен линк"));
    expect(await screen.findByLabelText("Демо за сервиз")).toHaveValue("https://promarketing.pw/r/xyz");
    expect((h.novLink.mock.lastCall![1] as FormData).get("cel")).toBe("/demo/avtoservizi");
  });
});

describe("„Всички теми“", () => {
  const vsichki = () => screen.getByRole("region", { name: "Всички теми" });
  const tarsene = () => within(vsichki()).getByRole("searchbox", { name: "Търси в темите" });

  it("търси по начало на дума, Esc чисти само търсенето, непознатото отива в чата", async () => {
    render(<Pomoshtnik profil={GOST_PROFIL} />);
    await otvori();
    fireEvent.change(pole(), { target: { value: "недописано" } });
    fireEvent.click(await buton("Всички теми"));
    expect(screen.queryByRole("textbox", { name: "Напиши въпрос" })).toBeNull();
    fireEvent.change(tarsene(), { target: { value: "готов съоб" } });
    expect(within(vsichki()).getByRole("status")).toHaveTextContent("1 тема");
    fireEvent.keyDown(tarsene(), { key: "Escape" });
    expect(tarsene()).toHaveValue("");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.change(tarsene(), { target: { value: "ххъъ" } });
    expect(within(vsichki()).getByRole("status")).toHaveTextContent("Няма тема с тези думи.");
    fireEvent.click(await buton("Попитай го в чата"));
    expect(within(log()).getByText("ххъъ")).toBeInTheDocument();
    expect(pole()).toHaveValue("недописано");
  });

  it("раздел от поздрава го показва отворен; щом има разговор, разделите ги няма", async () => {
    render(<Pomoshtnik profil={GOST_PROFIL} />);
    await otvori();
    fireEvent.click(await buton("🚀 Как работи"));
    expect(vsichki().querySelector("details")).toHaveAttribute("open");
    fireEvent.click(within(vsichki()).getByRole("button", { name: "Готови съобщения" }));
    await waitFor(() => expect(log()).toHaveTextContent("След разговор"));
    expect(screen.queryByRole("button", { name: "🚀 Как работи" })).toBeNull();
  });
});

describe("показването", () => {
  it("сумите и процентите не се делят на два реда", () => {
    expect(bezDelene("1 170 € и 10 % от 12 345 678 €")).toBe("1\u00a0170\u00a0€ и 10\u00a0% от 12\u00a0345\u00a0678\u00a0€");
    expect(bezDelene("за 5 клиента")).toBe("за 5 клиента");
    expect(zaEkrana("от 5-ата 300 €")).toBe("от 5-\u2060ата 300\u00a0€");
  });

  it("главният бутон е пръв", async () => {
    render(<Pomoshtnik profil={GOST_PROFIL} />);
    await otvori();
    pitai("как работи");
    await buton("Покажи съобщение");
    expect(within(screen.getByRole("group", { name: "Бързи отговори" })).getAllByRole("button")[0]).toHaveTextContent("Покажи съобщение");
  });

  it.each([
    ["на телефон връзка към страница затваря прозореца", true],
    ["на широк екран той остава", false],
  ])("%s", async (_, telefon) => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduced-motion") || (telefon && q.includes("max-width")), addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    render(<Pomoshtnik profil={GOST_PROFIL} />);
    await otvori();
    pitai("готови съобщения");
    fireEvent.click(await screen.findByRole("link", { name: "Направи си профил" }));
    expect(screen.queryByRole("dialog") === null).toBe(telefon);
  });
});

describe("паметта на раздела", () => {
  it("разговорът се връща след ново зареждане", async () => {
    render(<Pomoshtnik profil={GOST_PROFIL} />);
    await otvori();
    pitai("как работи");
    await waitFor(() => expect(log()).toHaveTextContent("Записваш клиент"));
    cleanup();
    render(<Pomoshtnik profil={GOST_PROFIL} />);
    await otvori();
    expect(log()).toHaveTextContent("Записваш клиент");
  });

  it("профилът е сменен от друг раздел: при отваряне имената, линкът и започнатото на първия ги няма", async () => {
    await otvoriVlyazal();
    pitai("готови съобщения");
    await waitFor(() => expect(log()).toHaveTextContent("/r/abc"));
    fireEvent.change(pole(), { target: { value: "Иван П. иска" } });
    fireEvent.click(await buton("Затвори помощника"));
    h.zaredi.mockResolvedValue({ ...zaredeno({ ...MARIA, ime: "Борис", linkPrezentacia: "https://promarketing.pw/r/bbb" }, [{ id: "n2", vapros: "Може ли?", otgovor: "Да, за Борис." }]), profil: "boris" });
    await otvori();
    expect(log()).not.toHaveTextContent("/r/abc");
    expect(log()).toHaveTextContent("Здравей, Борис!");
    expect(log()).toHaveTextContent("Да, за Борис.");
    expect(pole()).toHaveValue("");
    expect(JSON.parse(sessionStorage.getItem(KLYUCH)!)).toMatchObject({ profil: "boris" });
    expect(sessionStorage.getItem(KLYUCH)).not.toContain("/r/abc");
    pitai("готови съобщения");
    await waitFor(() => expect(log()).toHaveTextContent("/r/bbb"));
  });

  it("смяна на профила, докато данните пътуват: нищо не се записва под стария", async () => {
    let gotovo: (z: Zaredeno) => void = () => {};
    h.zaredi.mockReturnValueOnce(new Promise<Zaredeno>((r) => (gotovo = r)));
    const r = render(<Pomoshtnik profil="sevi" />);
    await otvori();
    r.rerender(<Pomoshtnik profil={GOST_PROFIL} />);
    await act(async () => gotovo(zaredeno(MARIA, [{ id: "n1", vapros: "Едно?", otgovor: "Тайна." }])));
    expect(sessionStorage.getItem(KLYUCH) ?? "").not.toMatch(/sevi|Тайна/);
  });

  it("разговорът на влезлия не остава за госта", async () => {
    await otvoriVlyazal();
    pitai("готови съобщения");
    await waitFor(() => expect(log()).toHaveTextContent("/r/abc"));
    cleanup();
    render(<Pomoshtnik profil={GOST_PROFIL} />);
    expect(sessionStorage.getItem(KLYUCH)).toBeNull();
  });

  const s = { posledno: null, nerazbrani: 0, bransh: null };
  const bot = (x: object) => JSON.stringify({ profil: GOST_PROFIL, sastoyanie: s, saobshtenia: [{ id: 1, ot: "bot", tema: "x", blokove: [], butoni: [], ...x }] });
  it.each([
    ["не е JSON", "{счупено"],
    ["друг вид", '{"profil":"gost","saobshtenia":"не"}'],
    ["непознат блок", bot({ blokove: [{ vid: "друго" }] })],
    ["чужда сметка в състоянието", JSON.stringify({ profil: GOST_PROFIL, sastoyanie: { ...s, smetka: { broi: "3", suma: null } }, saobshtenia: [] })],
    ["опасен адрес", bot({ butoni: [{ tekst: "Лош", deistvie: { vid: "vrazka", adres: "javascript:alert(1)" } }] })],
  ])("повреденото се игнорира: %s", async (_, zapisano) => {
    sessionStorage.setItem(KLYUCH, zapisano);
    render(<Pomoshtnik profil={GOST_PROFIL} />);
    await otvori();
    expect(log()).toHaveTextContent("Здравей! Аз съм помощникът");
    expect(screen.queryByText("Лош")).toBeNull();
  });
});
