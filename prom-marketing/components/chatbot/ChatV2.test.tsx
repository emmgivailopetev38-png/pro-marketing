/* Името, удобното време и каналът, казани в чата: какво идва във формата и какво стига до екипа.
   С ИСТИНСКАТА база и истинската обвивка. */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/analytics/track", () => ({ track: vi.fn() }));
vi.mock("@/lib/cal/embed", () => ({ openBookingPopup: vi.fn(), skokDoKalendara: () => false }));

import { CHAT_LIID } from "@/lib/leads/zvani-chovek";
import { FORMA_KEY, RAZGOVOR_KEY, VISITOR_KEY } from "./chat-klyuchove";
import { ChatWidget } from "./ChatWidget";
import { fetchMock, LIID, nachisto, otvori, pitai, visyashtLiid, zayavki } from "./test-pomosht";

beforeEach(nachisto);

const VSICHKO = "Иван съм, звъннете ми утре след 14 на 0888 123 456";
const ime = () => screen.getByLabelText("Име");
const forma = () => screen.findByRole("form", { name: "Остави телефон" });
const red = (koe: "koga" | "kanal") => document.querySelector<HTMLElement>(`[data-kazano="${koe}"]`);
const izprati = () => fireEvent.click(screen.getByRole("button", { name: "Обадете ми се" }));
async function kazhi(tekst: string) {
  pitai(tekst);
  await waitFor(() => expect(screen.queryByTestId("pishe")).toBeNull());
}
async function prezaredi() {
  cleanup();
  render(<ChatWidget />);
  await screen.findByRole("dialog", { name: /ProMarketing/ });
}

describe("името от чата", () => {
  it("идва попълнено заедно с номера, а фокусът отива на телефона", async () => {
    await otvori();
    await kazhi(VSICHKO);
    await forma();
    expect(ime()).toHaveValue("Иван");
    expect(screen.getByLabelText("Телефон")).toHaveValue("0888123456");
    await waitFor(() => expect(screen.getByLabelText("Телефон")).toHaveFocus());
  });

  it("същото и без анимация, когато формата излиза в същия миг", async () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduced-motion") }));
    await otvori();
    pitai(VSICHKO);
    await waitFor(() => expect(screen.getByLabelText("Телефон")).toHaveFocus());
    expect(ime()).toHaveValue("Иван");
  });

  it("казано преди и след формата влиза в празното поле", async () => {
    await otvori();
    await kazhi("казвам се Мария");
    await kazhi("0888 123 456");
    expect(ime()).toHaveValue("Мария");
    fireEvent.change(ime(), { target: { value: "" } });
    await kazhi("Иван съм");
    expect(ime()).toHaveValue("Иван");
  });

  it("не сменя написаното на ръка и запомненото", async () => {
    localStorage.setItem(VISITOR_KEY, JSON.stringify({ name: "Петър" }));
    await otvori();
    await kazhi(VSICHKO);
    expect(ime()).toHaveValue("Петър");
    fireEvent.change(ime(), { target: { value: "Ива" } });
    await kazhi("Иван съм");
    expect(ime()).toHaveValue("Ива");
  });

  it("изтритото остава изтрито: при следващ въпрос, при „Махни“ и след презареждане", async () => {
    await otvori();
    await kazhi(VSICHKO);
    fireEvent.change(ime(), { target: { value: "" } });
    await kazhi("колко струва");
    fireEvent.click(screen.getByRole("button", { name: "Махни удобното време" }));
    expect(ime()).toHaveValue("");
    await prezaredi();
    expect(ime()).toHaveValue("");
  });
});

describe("удобното време и каналът", () => {
  it("са редове над бутона и тръгват с бележката, CHAT_LIID е пръв", async () => {
    await otvori();
    await kazhi(VSICHKO);
    await kazhi("пишете ми във вайбър");
    const f = await forma();
    expect(red("koga")).toHaveTextContent("Удобно време: утре след 14:00");
    expect(red("kanal")).toHaveTextContent("Канал за връзка: Viber");
    const buton = within(f).getByRole("button", { name: "Обадете ми се" });
    for (const r of [red("koga")!, red("kanal")!]) {
      expect(r.compareDocumentPosition(buton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(within(r).getByText("Махни")).toBeInTheDocument();
      expect(r.querySelector("p")).toHaveClass("ph-no-capture");
    }
    izprati();
    const [l] = zayavki(LIID);
    expect(l).toMatchObject({ full_name: "Иван", phone: "0888123456" });
    expect(l.message.startsWith(CHAT_LIID)).toBe(true);
    expect(l.message).toContain("· Удобно време: утре след 14:00 · Канал: Viber ·");
  });

  it("„Махни“ маха само своя ред, и от бележката, а фокусът остава в чата", async () => {
    await otvori();
    await kazhi(VSICHKO);
    await kazhi("пишете ми във вайбър");
    fireEvent.click(screen.getByRole("button", { name: "Махни удобното време" }));
    expect(red("koga")).toBeNull();
    expect(red("kanal")).not.toBeNull();
    expect(screen.getByRole("dialog", { name: /ProMarketing/ })).toContainElement(document.activeElement as HTMLElement);
    expect(zayavki(LIID)).toHaveLength(0);
    izprati();
    expect(zayavki(LIID)[0].message).not.toContain("Удобно време");
    expect(zayavki(LIID)[0].message).toContain("Канал: Viber");
  });

  it("махнатият канал го няма и след презареждане", async () => {
    await otvori();
    await kazhi(VSICHKO);
    await kazhi("пишете ми във вайбър");
    fireEvent.click(screen.getByRole("button", { name: "Махни канала за връзка" }));
    await prezaredi();
    expect(red("kanal")).toBeNull();
    expect(red("koga")).toHaveTextContent("утре след 14:00");
    expect(ime()).toHaveValue("Иван");
  });

  it("докато се изпраща, не се махат; след успеха ги няма", async () => {
    await otvori();
    await kazhi(VSICHKO);
    const otgovori = visyashtLiid();
    izprati();
    expect(screen.getByRole("button", { name: "Махни удобното време" })).toBeDisabled();
    await act(async () => otgovori(true));
    expect(await screen.findByText(/Благодаря, Иван/)).toBeInTheDocument();
    await kazhi("0888 123 456");
    expect(red("koga")).toBeNull();
  });

  it("при неуспех остават за следващия опит", async () => {
    await otvori();
    await kazhi(VSICHKO);
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({ ok: false }) });
    izprati();
    expect(await screen.findByText(/Не се изпрати/)).toBeInTheDocument();
    expect(red("koga")).toHaveTextContent("утре след 14:00");
  });

  it("без казано време и канал няма празни редове", async () => {
    await otvori();
    await kazhi("0888 123 456");
    await forma();
    expect(red("koga")).toBeNull();
    expect(red("kanal")).toBeNull();
  });
});

describe("„спрете“", () => {
  it("маха редовете и името, и след нова покана ги няма", async () => {
    await otvori();
    await kazhi(VSICHKO);
    await kazhi("спрете да ми пишете");
    expect(screen.queryByRole("form", { name: "Остави телефон" })).toBeNull();
    expect(red("koga")).toBeNull();
    expect(sessionStorage.getItem(FORMA_KEY)).toBeNull();
    expect(JSON.parse(sessionStorage.getItem(RAZGOVOR_KEY)!)).not.toHaveProperty("zaFormata");
    await kazhi("звъннете ми на 0899 222 333");
    await forma();
    expect(ime()).toHaveValue("");
    expect(red("koga")).toBeNull();
    expect(red("kanal")).toBeNull();
  });

  it("име, казано след отказа, не се запомня", async () => {
    await otvori();
    await kazhi("спрете");
    await kazhi("Иван съм");
    expect(sessionStorage.getItem(FORMA_KEY)).toBeNull();
  });
});
