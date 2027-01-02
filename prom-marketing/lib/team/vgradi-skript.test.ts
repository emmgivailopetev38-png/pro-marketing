/* Скриптът public/vgradi/kalendar.js се ИЗПЪЛНЯВА тук (в jsdom), както на чуждата страница:
   кутия → рамка → съобщения от рамката. Проверката на 02.01.2027 хвана, че тестовете само
   търсеха низове в него. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VGRADI, popalniOtSaobshtenie } from "./vgradi-rules";

const SAIT = "https://promarketing.pw";
const skript = readFileSync(join(process.cwd(), "public/vgradi/kalendar.js"), "utf8");

type PM = { nameri: () => unknown; pokazhi: () => void; popalni: (p: unknown) => void; zareden: true };
const pm = () => (window as unknown as { PMKalendar: PM }).PMKalendar;
const pusni = () => new Function(skript)();
const ramka = () => document.querySelector<HTMLIFrameElement>("#pm-kalendar iframe");

/** Съобщение към страницата, както го праща рамката (или някой друг). */
function otRamkata(data: unknown, origin = SAIT, source: unknown = ramka()?.contentWindow) {
  const e = new MessageEvent("message", { data });
  Object.defineProperty(e, "origin", { value: origin });
  Object.defineProperty(e, "source", { value: source });
  window.dispatchEvent(e);
}

/** Какво е пратила страницата на рамката. */
function shpionin() {
  const spy = vi.fn();
  Object.defineProperty(ramka()!.contentWindow!, "postMessage", { value: spy, configurable: true });
  return spy;
}

beforeEach(() => {
  delete (window as unknown as { PMKalendar?: PM }).PMKalendar;
  document.body.innerHTML = '<div id="pm-kalendar" data-ot="vsl"></div>';
  window.history.replaceState(null, "", "/stranica?utm_source=facebook&utm_campaign=VSL%20Cold&fbclid=IwAR1abcDEF23&ime=Мария&email=maria%40example.com&drugo=1");
  vi.stubGlobal("IntersectionObserver", undefined);
  vi.stubGlobal("scrollTo", vi.fn());
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.innerHTML = "";
  window.history.replaceState(null, "", "/");
});

describe("kalendar.js, изпълнен на чужда страница", () => {
  it("прави една рамка към /kampania/vgradi с ot от кутията, utm и fbclid от адреса и страницата", () => {
    pusni();
    const u = new URL(ramka()!.src);
    expect(u.origin + u.pathname).toBe(`${SAIT}/kampania/vgradi`);
    expect(Object.fromEntries(u.searchParams)).toEqual({
      ot: "vsl",
      utm_source: "facebook",
      utm_campaign: "VSL Cold",
      fbclid: "IwAR1abcDEF23",
      str: "localhost/stranica",
    });
    expect(document.querySelectorAll("iframe")).toHaveLength(1);
  });
  it("?ot= в адреса на страницата печели пред data-ot; чужди параметри и лични данни не се пренасят", () => {
    window.history.replaceState(null, "", "/stranica?ot=imeil-1&phone=0888123456&name=Иван");
    pusni();
    const u = new URL(ramka()!.src);
    expect(u.searchParams.get("ot")).toBe("imeil-1");
    expect(ramka()!.src).not.toMatch(/0888|name=|phone=|%D0%98%D0%B2%D0%B0%D0%BD/);
  });
  it("зареден втори път не прави втора рамка", () => {
    pusni();
    pusni();
    pm().nameri();
    pm().pokazhi();
    expect(document.querySelectorAll("iframe")).toHaveLength(1);
  });
  it("с IntersectionObserver рамката чака кутията да наближи екрана; popalni я прави веднага", () => {
    const nabliudavani: Element[] = [];
    vi.stubGlobal("IntersectionObserver", class { observe(e: Element) { nabliudavani.push(e); } disconnect() {} });
    pusni();
    expect(ramka()).toBeNull();
    expect(nabliudavani).toHaveLength(1);
    pm().popalni({ ime: "Мария Иванова" });
    expect(ramka()).not.toBeNull();
  });
  it("височината от рамката става височина на рамката; глупави стойности се пренебрегват", () => {
    pusni();
    otRamkata({ tip: VGRADI.visochina, visochina: 913.2 });
    expect(ramka()!.style.height).toBe("914px");
    for (const v of [0, -5, 50000, "abc", null]) otRamkata({ tip: VGRADI.visochina, visochina: v });
    expect(ramka()!.style.height).toBe("914px");
  });
  it("съобщения от друг сайт или от друг прозорец не правят нищо", () => {
    pusni();
    const predi = ramka()!.style.height;
    const chuto = vi.fn();
    document.addEventListener("pm-kalendar:zapisan", chuto);
    otRamkata({ tip: VGRADI.visochina, visochina: 900 }, "https://zlo.example");
    otRamkata({ tip: VGRADI.visochina, visochina: 900 }, SAIT, window);
    otRamkata({ tip: VGRADI.zapisan, chas: "2027-01-05T14:00" }, "https://zlo.example");
    expect(ramka()!.style.height).toBe(predi);
    expect(chuto).not.toHaveBeenCalled();
    document.removeEventListener("pm-kalendar:zapisan", chuto);
  });
  it("popalni преди рамката да е готова чака „готов“ и тогава праща полетата само на нашия сайт", () => {
    pusni();
    const spy = shpionin();
    pm().popalni({ ime: "  Мария Иванова ", telefon: "0888123456", imeil: "maria@example.com", firma: "", parola: "x" });
    expect(spy).not.toHaveBeenCalled();
    otRamkata({ tip: VGRADI.gotov });
    expect(spy).toHaveBeenCalledTimes(1);
    const [saobshtenie, kam] = spy.mock.calls[0];
    expect(kam).toBe(SAIT);
    expect(saobshtenie).toEqual({ tip: VGRADI.popalni, poleta: { ime: "Мария Иванова", telefon: "0888123456", imeil: "maria@example.com" } });
    // рамката го разбира: същите имена от двете страни
    expect(popalniOtSaobshtenie(saobshtenie)).toEqual({ name: "Мария Иванова", phone: "0888123456", email: "maria@example.com" });
    // и адресът на рамката остава без лични данни
    expect(ramka()!.src).not.toMatch(/0888123456|maria|%D0%9C%D0%B0%D1%80%D0%B8%D1%8F/);
  });
  it("popalni след „готов“ праща веднага; второ извикване допълва първото", () => {
    pusni();
    const spy = shpionin();
    otRamkata({ tip: VGRADI.gotov });
    pm().popalni({ ime: "Мария Иванова" });
    pm().popalni({ telefon: "0888123456" });
    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy.mock.calls[1][0]).toEqual({ tip: VGRADI.popalni, poleta: { ime: "Мария Иванова", telefon: "0888123456" } });
  });
  it.each([null, undefined, "Мария", 5, {}, { ime: "   " }, { ime: 5 }])("popalni(%j) не праща нищо и не гърми", (p) => {
    pusni();
    const spy = shpionin();
    otRamkata({ tip: VGRADI.gotov });
    expect(() => pm().popalni(p)).not.toThrow();
    expect(spy).not.toHaveBeenCalled();
  });
  it("„покажи“ скролира страницата до мястото в рамката; когато то вече е в горната част на екрана, не мърда", () => {
    pusni();
    vi.spyOn(ramka()!, "getBoundingClientRect").mockReturnValue({ top: 1200 } as DOMRect);
    otRamkata({ tip: VGRADI.pokazhi, otgore: 300 });
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 1200 + 300 - 16, behavior: "smooth" });
    vi.mocked(window.scrollTo).mockClear();
    vi.spyOn(ramka()!, "getBoundingClientRect").mockReturnValue({ top: 40 } as DOMRect);
    otRamkata({ tip: VGRADI.pokazhi, otgore: 100 });
    expect(window.scrollTo).not.toHaveBeenCalled();
  });
  it("височината се слага преди скрола, когато двете съобщения идват едно след друго", () => {
    pusni();
    const red: string[] = [];
    vi.mocked(window.scrollTo).mockImplementation((() => red.push(`skrol при ${ramka()!.style.height}`)) as typeof window.scrollTo);
    vi.spyOn(ramka()!, "getBoundingClientRect").mockReturnValue({ top: 900 } as DOMRect);
    otRamkata({ tip: VGRADI.visochina, visochina: 1100 });
    otRamkata({ tip: VGRADI.pokazhi, otgore: 500 });
    expect(red).toEqual(["skrol при 1100px"]);
  });
  it("записан час: събитие на document с часа и номерата за Meta, без лични данни", () => {
    pusni();
    const chuto = vi.fn();
    const slusha = (e: Event) => chuto((e as CustomEvent).detail);
    document.addEventListener("pm-kalendar:zapisan", slusha);
    otRamkata({ tip: VGRADI.zapisan, chas: "2027-01-05T14:00", sabitia: { schedule: "cal_sched_crm_b1", lead: "cal_lead_crm_b1", registraciya: "cal_crm_b1" }, ime: "не бива" });
    expect(chuto).toHaveBeenCalledWith({ chas: "2027-01-05T14:00", sabitia: { schedule: "cal_sched_crm_b1", lead: "cal_lead_crm_b1", registraciya: "cal_crm_b1" } });
    document.removeEventListener("pm-kalendar:zapisan", slusha);
  });
  it.each([
    ["/blagodarya", true],
    ["https://ivaylo-vsl.vercel.app/blagodarya", true],
    ["javascript:alert(1)", false],
    ["//zlo.example/x", false],
    ["data:text/html,x", false],
    ["", false],
  ])("data-sled=%j → пренасочва след записа: %s", (sled, ochakvano) => {
    document.getElementById("pm-kalendar")!.setAttribute("data-sled", sled);
    pusni();
    vi.useFakeTimers();
    const taimer = vi.spyOn(window, "setTimeout");
    otRamkata({ tip: VGRADI.zapisan, chas: "2027-01-05T14:00" });
    expect(taimer.mock.calls.length > 0).toBe(ochakvano);
    vi.clearAllTimers();
    taimer.mockRestore();
  });
  it("рамката е от promarketing.pw, и когато скриптът е копиран на друг адрес; при разработка сочи към localhost", () => {
    const fn = new Function("document", skript);
    const lazhliv = (src: string) => new Proxy(document, { get: (t, k) => (k === "currentScript" ? { src } : typeof Reflect.get(t, k) === "function" ? Reflect.get(t, k).bind(t) : Reflect.get(t, k)) });
    fn(lazhliv("https://www.promarketing.pw/vgradi/kalendar.js"));
    expect(new URL(ramka()!.src).origin).toBe(SAIT);
    document.body.innerHTML = '<div id="pm-kalendar"></div>';
    delete (window as unknown as { PMKalendar?: PM }).PMKalendar;
    fn(lazhliv("https://ivaylo-vsl.vercel.app/kalendar.js"));
    expect(new URL(ramka()!.src).origin).toBe(SAIT);
    document.body.innerHTML = '<div id="pm-kalendar"></div>';
    delete (window as unknown as { PMKalendar?: PM }).PMKalendar;
    fn(lazhliv("http://localhost:3461/vgradi/kalendar.js"));
    expect(new URL(ramka()!.src).origin).toBe("http://localhost:3461");
  });
});

describe("kalendar.js · PMKalendar.liid: заявката от въпросника към CRM-а", () => {
  type SLiid = PM & { liid: (d: unknown) => Promise<boolean> | null };
  const liid = (d: unknown) => (pm() as SLiid).liid(d);
  const fetchMock = vi.fn();
  const telo = (n = 0) => JSON.parse(String((fetchMock.mock.calls[n][1] as RequestInit).body)) as Record<string, unknown>;
  /** Обектът на въпросника, както го праща страницата на маркетинга. */
  const VAPROSNIK = { name: " Иван Петров ", phone: "+359 88 123 4567", email: "ivan@firma.bg", company: "firma.bg", task: "Оферти", team: "4–10 души", website: "", session_id: "s-123", utm_content: "Видео 1" };

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal("fetch", fetchMock);
  });

  it("праща веднъж към promarketing.pw с нашите имена; отговорите са останалите къси полета", async () => {
    pusni();
    await expect(liid(VAPROSNIK)).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [adres, opcii] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(adres).toBe(`${SAIT}/api/kampania/liid`);
    expect(opcii).toMatchObject({ method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true, credentials: "omit" });
    expect(telo()).toEqual({
      ime: "Иван Петров",
      telefon: "+359 88 123 4567",
      imeil: "ivan@firma.bg",
      firma: "firma.bg",
      ot: "vsl",
      utm_source: "facebook",
      utm_campaign: "VSL Cold",
      utm_content: "Видео 1",
      fbclid: "IwAR1abcDEF23",
      stranica: "localhost/stranica",
      otgovori: { task: "Оферти", team: "4–10 души" },
    });
  });
  it("нашите имена и готов обект с отговори; ot от заявката печели пред кутията; пробата и скритото поле минават", async () => {
    pusni();
    await liid({ ime: "Мария", telefon: "0888123456", ot: "banner-2", otgovori: { budget: "до 500" }, task: "не влиза", is_test: true, website: "spam" });
    expect(telo()).toMatchObject({ ime: "Мария", telefon: "0888123456", ot: "banner-2", otgovori: { budget: "до 500" }, test: true, website: "spam" });
    expect(telo()).not.toHaveProperty("imeil");
    await liid({ name: "Петър", phone: "0888123456", test: true });
    expect(telo(1)).toMatchObject({ ime: "Петър", test: true, otgovori: {} });
  });
  it("без име или телефон, или с глупост вместо обект, не праща нищо", async () => {
    pusni();
    for (const d of [null, "текст", {}, { name: "Иван" }, { phone: "0888123456" }, { name: "  ", phone: "0888123456" }]) {
      await expect(liid(d)).resolves.toBe(false);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("двоен клик: второто извикване със същите данни връща същото обещание, без втора заявка", async () => {
    pusni();
    const parvo = liid(VAPROSNIK);
    const vtoro = liid({ ...VAPROSNIK });
    expect(vtoro).toBe(parvo);
    await expect(parvo).resolves.toBe(true);
    expect(liid(VAPROSNIK)).toBe(parvo);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("неуспешната заявка не се помни: следващото извикване опитва пак", async () => {
    pusni();
    fetchMock.mockResolvedValueOnce({ ok: false, status: 400 });
    await expect(liid(VAPROSNIK)).resolves.toBe(false);
    await expect(liid(VAPROSNIK)).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it("числата и изборът от няколко стават текст; обектите, празните списъци и да/не не са отговори", async () => {
    pusni();
    await liid({ name: "Иван", phone: 359888123456, team: 5, task: ["Оферти", " Имейли ", 3, null, { a: 1 }], prazno: [], vlozhen: { a: 1 }, da: true });
    const t = telo();
    expect(t).toMatchObject({ ime: "Иван", telefon: "359888123456" });
    expect(t.otgovori).toEqual({ team: "5", task: "Оферти, Имейли, 3" });
  });
  it("дългите полета се режат, обектите не са отговори, отговорите са до 12", async () => {
    pusni();
    const mnogo = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`v${i}`, `о${i}`]));
    await liid({ ...mnogo, name: "И".repeat(300), phone: "0888123456", broi: 5, vlozhen: { a: 1 }, dalgo: "д".repeat(900) });
    const t = telo();
    expect(String(t.ime)).toHaveLength(120);
    expect(Object.keys(t.otgovori as object)).toHaveLength(12);
    expect(t.otgovori).not.toHaveProperty("broi");
    expect(t.otgovori).not.toHaveProperty("vlozhen");
  });
  it("грешка на сървъра или в мрежата: още два опита с пауза; отказана заявка не се повтаря", async () => {
    vi.useFakeTimers();
    pusni();
    fetchMock.mockReset();
    fetchMock.mockResolvedValueOnce({ ok: false, status: 503 }).mockRejectedValueOnce(new Error("мрежа")).mockResolvedValueOnce({ ok: true, status: 200 });
    const uspeh = liid(VAPROSNIK);
    await vi.advanceTimersByTimeAsync(6000);
    await expect(uspeh).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(telo(2)).toEqual(telo(0));

    // Успешната заявка се помни, затова следващите проби са с други отговори.
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({ ok: false, status: 500 });
    const neuspeh = liid({ ...VAPROSNIK, task: "Имейли" });
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(neuspeh).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(3);

    fetchMock.mockReset();
    fetchMock.mockResolvedValue({ ok: false, status: 400 });
    const otkazana = liid({ ...VAPROSNIK, task: "Отчети" });
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(otkazana).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("без fetch в браузъра не хвърля", () => {
    vi.stubGlobal("fetch", undefined);
    pusni();
    expect(liid(VAPROSNIK)).toBeNull();
  });
  it("не пипа календара: рамка не се прави заради заявката", async () => {
    vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} });
    pusni();
    await liid(VAPROSNIK);
    expect(ramka()).toBeNull();
  });
});
